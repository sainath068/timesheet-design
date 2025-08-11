  import React, { useState, useRef, useEffect, useContext, useMemo } from "react";
  import { Button } from "primereact/button";
  import { InputText } from "primereact/inputtext";
  import { DataTable } from "primereact/datatable";
  import { Column } from "primereact/column";
  import { ContextMenu } from "primereact/contextmenu";
  import { Toast } from "primereact/toast";
  import { saveAs } from "file-saver";
  import { FilterMatchMode } from "primereact/api";
  import "./users.css";
  import jsPDF from "jspdf";
  import { Toolbar } from "primereact/toolbar";
  import { MultiSelect } from "primereact/multiselect";
  import autoTable from "jspdf-autotable";
  import { useSelector } from "react-redux";
  import { Dropdown } from "primereact/dropdown";
  import { Calendar } from "primereact/calendar";
  import { LayoutContext } from "../../context/LayoutContext";
  import UserFormModal from "../../Components/modal/user/addUserModal";
  import DeleteConfirmationModal from "../../Components/modal/deleteModal";
  import { Tooltip } from "primereact/tooltip";
  import DOMPurify from 'dompurify';
  import { debounce } from 'lodash';
  import {
    getUnassignedEmployees,
    getUsers,
    promoteEmployee,
    updateUserOrEmployee,
    deleteUserOrEmployee,
  } from "../../Services/Api_Services";
  import ActionButton from "../../Components/button";
  import Loading from "../../Components/Loading";

  const PRIVILEGE_HANDLERS = {
    1: {
      label: "Employee",
      "001": "Create",
      "002": "View",
      "003": "Delete",
      "004": "Edit",
    },
    2: {
      label: "User",
      "005": "View",
      "006": "Delete",
      "007": "Edit",
      "008": "Promote",
    },
    3: {
      label: "Client",
      "009": "Add",
      "010": "View",
      "011": "Edit",
      "012": "Delete",
    },
    4: {
      label: "Client Contacts",
      "013": "Add",
      "014": "View",
      "015": "Delete",
      "016": "Edit",
    },
    5: {
      label: "Projects",
      "017": "Add",
      "018": "View",
      "019": "Edit",
      "020": "Delete",
    },
    6: {
      label: "Project Assignments",
      "021": "Assign Users",
      "022": "Update Assignments",
      "023": "View Assignments",
      "024": "Delete Assignment",
    },
    7: {
      label: "Time Entries",
      "025": "Create or Update Entries",
      "026": "Delete Entries",
      "027": "View Summary",
      "028": "View Filters",
      "032": "Submit for Approval",
    },
    8: {
      label: "Tasks",
      "029": "Create",
      "030": "Update",
      "031": "Delete",
      "033": "View",
    },
    9: {
      label: "Approvals",
      "032": "Submit Time Entry",
      "034": "Approve Time Logs",
      "035": "View Approvals",
      "037": "Edit Logs of Others",
    },
    10: {
      label: "Full Access",
      "036": "Full Access",
    },
  };

  const getAllPermissionIds = () => {
    const allIds = [];
    Object.values(PRIVILEGE_HANDLERS).forEach((group) => {
      Object.keys(group).forEach((id) => {
        if (!allIds.includes(id)) {
          allIds.push(id);
        }
      });
    });
    return allIds;
  };

  const rolePermissions = {
    Admin: getAllPermissionIds(),
    Manager: [
      "002",
      "004",
      "005",
      "007",
      "008",
      "009",
      "010",
      "011",
      "013",
      "014",
      "016",
      "017",
      "018",
      "019",
      "021",
      "022",
      "023",
      "025",
      "026",
      "027",
      "028",
      "032",
      "029",
      "030",
      "033",
      "034",
      "035",
    ],
    User: [
      "004",
      "007",
      "018",
      "023",
      "025",
      "026",
      "027",
      "032",
      "029",
      "030",
      "033",
    ],
  };

  const exportColumns = [
    { title: "User ID", dataKey: "userId" },
    { title: "Username", dataKey: "username" },
    { title: "Linked Employee", dataKey: "linkedEmployeeName" },
    { title: "Role", dataKey: "role" },
    { title: "Created By", dataKey: "createdBy" },
    { title: "Created On", dataKey: "createdAt" },
    { title: "Updated By", dataKey: "updatedBy" },
    { title: "Updated On", dataKey: "updatedAt" },
    { title: "Status", dataKey: "status" },
  ];

  const User = () => {
    const [globalFilter, setGlobalFilter] = useState("");
    const [modalVisible, setModalVisible] = useState(false);
    const [modalMode, setModalMode] = useState("add");
    const [formData, setFormData] = useState({
      username: "",
      linkedEmployee: null,
      linkedEmployeeName: "",
      role: "",
      permissions: [],
      status: "Active",
      createdBy: "Admin",
      updatedBy: "",
      createdAt: new Date().toISOString(),
      updatedAt: "",
      isLoggedIn: false,
    });
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);
    const [rowsToDelete, setRowsToDelete] = useState([]);
    const [multiSortMeta, setMultiSortMeta] = useState([]);
    const [first, setFirst] = useState(0);
    const [rows, setRows] = useState(10);
    const [selectedRows, setSelectedRows] = useState(null);
    const [loading, setLoading] = useState(false);
    const [users, setUsers] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const [isSelfSelected, setIsSelfSelected] = useState(false);
    const toast = useRef(null);
    const cm = useRef(null);
    const dt = useRef(null);
    const [selectedUser, setSelectedUser] = useState(null);
    const { navbarHeight } = useContext(LayoutContext);
    const [activeEmployees, setActiveEmployees] = useState([]);
    const accessToken = useSelector((state) => state.auth.accessToken);
    const privileges = useSelector((state) => state.auth.privileges || []);
    const currentUserId = useSelector((state) => state.auth.userId); // Add this 
  const isSelf = (user) => user?.uId === currentUserId || user?.userId === currentUserId;
    // Privilege checks
    const hasFullAccess = privileges.includes("036");
    const hasViewUsers = hasFullAccess || privileges.includes("005");
    const hasAddUser = hasFullAccess || privileges.includes("008");
    const hasDeleteUsers = hasFullAccess || privileges.includes("006");
    const hasEditOrView = hasFullAccess || privileges.includes("007");

    const fetchEmployees = async () => {
      if (!accessToken) {
        toast.current.show({
          severity: "error",
          summary: "Authentication Error",
          detail: "Authentication token is missing. Please log in again.",
          life: 3000,
        });
        return;
      }
      try {
        const response = await getUnassignedEmployees(accessToken);
        const employees = response.nonLoginUsers || [];
        const filtered = employees
          .filter((emp) => emp.role !== "Contact")
          .map((emp) => ({
            employeeID: emp.employeeID || emp.contactID || emp.userID || "",
            firstName: emp.firstName || "",
            lastName: emp.lastName || "",
            category: emp.category || "",
            status: emp.status || "Active",
          }));
        setActiveEmployees(filtered);
      } catch (err) {
        console.error("Failed to fetch employees:", err.message);
        toast.current.show({
          severity: "error",
          summary: "Error",
          detail: "Failed to fetch employees.",
          life: 3000,
        });
      }
    };

    const fetchUsers = async () => {
      if (!accessToken) {
        toast.current.show({
          severity: "error",
          summary: "Authentication Error",
          detail: "Authentication token is missing. Please log in again.",
          life: 3000,
        });
        return;
      }
      setLoading(true);
      try {
        const response = await getUsers(accessToken);
        if (!response?.users || !Array.isArray(response.users)) {
          throw new Error("Invalid response format from users API.");
        }
        const normalizedUsers = response.users.map((u) => {
          const emp = activeEmployees.find((e) => e.employeeID === u.userID);
          const status = u.status
            ? u.status === "Pending" && !u.loginEnabled
              ? "Pending"
              : u.status.charAt(0).toUpperCase() + u.status.toLowerCase().slice(1)
            : u.loginEnabled
            ? "Active"
            : "Inactive";
          const normalized = {
            userId: u.displayID || u.userID || "",
            uId: u.userID || "",
            username: u.username || "",
            linkedEmployee: u.userID || "",
            linkedEmployeeName: emp
              ? `${emp.firstName} ${emp.lastName || ""}`
              : `${u.firstName || ""} ${u.lastName || ""}`.trim() || "-",
            role: u.role || "",
            permissions: u.privileges || [],
            status,
            createdAt: u.createdAt?.split("T")[0] || "",
            createdBy: u.createdByName || "System",
            updatedAt: u.updatedAt?.split("T")[0] || "",
            updatedBy: u.updatedByName || "",
            email: u.email || "",
            phoneNumber: u.phoneNumber || "",
            firstName: u.firstName || "",
            lastName: u.lastName || "",
            employeeID: u.userID || "",
          };
          return normalized;
        });
        setUsers(normalizedUsers);
      } catch (err) {
        console.error("Failed to fetch users:", err.message);
        toast.current.show({
          severity: "error",
          summary: "Error",
          detail: err.message || "Failed to fetch users.",
          life: 3000,
        });
      } finally {
        setLoading(false);
      }
    };

    useEffect(() => {
      const loadData = async () => {
        if (hasViewUsers) {
          setLoading(true);
          try {
            if (hasAddUser || hasEditOrView) {
              await fetchEmployees();
            }
            await fetchUsers();
          } catch (err) {
            console.error("Failed to load data:", err.message);
            toast.current.show({
              severity: "error",
              summary: "Error",
              detail: "Failed to load data.",
              life: 3000,
            });
          } finally {
            setLoading(false);
          }
        }
      };
      loadData();
    }, [accessToken, hasAddUser, hasEditOrView, hasViewUsers]);

    const roleOptions = [
      { label: "Admin", value: "Admin" },
      { label: "Manager", value: "Manager" },
      { label: "Employee", value: "User" },
    ];

    const roleFilterOptions = [...roleOptions];

    const scrollHeight = `calc(96vh - ${navbarHeight + (270 - navbarHeight)}px)`;

    const [filters, setFilters] = useState({
      global: { value: null, matchMode: FilterMatchMode.CONTAINS },
      userId: { value: null, matchMode: FilterMatchMode.CONTAINS },
      username: { value: null, matchMode: FilterMatchMode.CONTAINS },
      linkedEmployeeName: { value: null, matchMode: FilterMatchMode.CONTAINS },
      role: { value: null, matchMode: FilterMatchMode.EQUALS },
      createdAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
      updatedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
      status: { value: null, matchMode: FilterMatchMode.EQUALS },
      createdBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
      updatedBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
    });

    const allColumns = [
      { field: "userId", header: "User ID", width: "120px" },
      { field: "username", header: "Username", width: "120px" },
      { field: "linkedEmployeeName", header: "Linked Employee", width: "190px" },
      { field: "status", header: "Status" },
      { field: "role", header: "Role" },
      { field: "createdBy", header: "Created By", width: "150px" },
      { field: "createdAt", header: "Created On", width: "150px" },
      { field: "updatedBy", header: "Updated By", width: "150px" },
      { field: "updatedAt", header: "Updated On", width: "150px" },
    ];
    const [visibleColumns, setVisibleColumns] = useState(allColumns);

    const statusOptions = [
      { label: "Active", value: "Active" },
      { label: "Inactive", value: "Inactive" },
    ];

    const contextMenuItems = [
      ...(hasEditOrView
        ? [
            {
              label: "Edit",
              icon: "pi pi-pencil",
              command: () => {
                setModalMode("edit");
                setFormData(selectedUser);
                setModalVisible(true);
                setIsDirty(false);
              },
            },
          ]
        : []),
      ...(hasDeleteUsers
        ? [
            {
              label: "Delete",
              icon: "pi pi-trash",
              command: () => {
                setRowsToDelete([selectedUser]);
                setDeleteModalVisible(true);
              },
            },
          ]
        : []),
    ];

    const handlePageChange = (e) => {
      setFirst(e.first);
      setRows(e.rows);
    };

    const getExportFilename = (extension) => {
      const today = new Date();
      const day = String(today.getDate()).padStart(2, '0');
      const month = today.toLocaleString('en-US', { month: 'short' });
      const year = today.getFullYear();
      return `users_${month}-${day}-${year}.${extension}`;
    };

    const exportCSV = (selectionOnly) => {
      const data = selectionOnly ? selectedRows : users;
      if (!data || data.length === 0) {
        toast.current.show({
          severity: "warn",
          summary: "No Data",
          detail: "No data to export",
          life: 3000,
        });
        return;
      }

      const headers = exportColumns.map(col => `"${col.title}"`).join(",");
      const rows = data.map(user =>
        exportColumns.map(col => {
          let value = user[col.dataKey] || "";
          if (col.dataKey === "permissions" && Array.isArray(value)) {
            const allPermissions = Object.values(PRIVILEGE_HANDLERS).flatMap(
              (group) =>
                Object.entries(group).map(([id, name]) => ({ id, name }))
            );
            value = value
              .map((pid) => {
                const perm = allPermissions.find((p) => p.id === pid);
                return perm ? perm.name : "";
              })
              .filter(Boolean)
              .join(", ");
          }
          return `"${String(value).replace(/"/g, '""')}"`;
        }).join(",")
      );
      const csvContent = [headers, ...rows].join("\n");

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      saveAs(blob, getExportFilename('csv'));
      toast.current.show({
        severity: "success",
        summary: "Export Successful",
        detail: "Data exported as CSV",
        life: 3000,
      });
    };

    const exportExcel = () => {
      if (!users.length) {
        toast.current.show({
          severity: "warn",
          summary: "No Data",
          detail: "No users available to export.",
          life: 3000,
        });
        return;
      }
      import("xlsx").then((xlsx) => {
        const worksheet = xlsx.utils.json_to_sheet(
          users.map((user) => {
            let flatUser = {};
            exportColumns.forEach(
              (col) => (flatUser[col.title] = user[col.dataKey] || "")
            );
            return flatUser;
          })
        );
        const workbook = { Sheets: { data: worksheet }, SheetNames: ["data"] };
        const excelBuffer = xlsx.write(workbook, {
          bookType: "xlsx",
          type: "array",
        });
        saveAs(
          new Blob([excelBuffer], { type: "application/octet-stream" }),
          getExportFilename('xlsx')
        );
        toast.current.show({
          severity: "success",
          summary: "Export Successful",
          detail: "Data exported as Excel",
          life: 3000,
        });
      });
    };

    const exportPdf = () => {
      if (!users.length) {
        toast.current.show({
          severity: "warn",
          summary: "No Data",
          detail: "No users available to export.",
          life: 3000,
        });
        return;
      }
      const doc = new jsPDF();
      autoTable(doc, {
        head: [exportColumns.map((col) => col.title)],
        body: users.map((row) =>
          exportColumns.map((col) => {
            if (col.dataKey === "permissions") {
              const allPermissions = Object.values(PRIVILEGE_HANDLERS).flatMap(
                (group) =>
                  Object.entries(group).map(([id, name]) => ({ id, name }))
              );
              return (
                row[col.dataKey]
                  ?.map((pid) => {
                    const perm = allPermissions.find((p) => p.id === pid);
                    return perm ? perm.name : "";
                  })
                  .filter(Boolean)
                  .join(", ") || ""
              );
            }
            return row[col.dataKey] || "";
          })
        ),
      });
      doc.save(getExportFilename('pdf'));
      toast.current.show({
        severity: "success",
        summary: "Export Successful",
        detail: "Data exported as PDF",
        life: 3000,
      });
    };

    const isFilterActive = Object.values(filters).some((filter) => {
      if (!filter?.value) return false;
      if (Array.isArray(filter.value)) return filter.value.length > 0;
      return filter.value !== null && filter.value !== "";
    });

    const clearFilters = () => {
      setFilters({
        global: { value: null, matchMode: FilterMatchMode.CONTAINS },
        userId: { value: null, matchMode: FilterMatchMode.CONTAINS },
        username: { value: null, matchMode: FilterMatchMode.CONTAINS },
        linkedEmployeeName: { value: null, matchMode: FilterMatchMode.CONTAINS },
        role: { value: null, matchMode: FilterMatchMode.EQUALS },
        createdAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
        updatedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
        status: { value: null, matchMode: FilterMatchMode.EQUALS },
        createdBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
        updatedBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
      });
      setGlobalFilter("");
    };

    const debouncedSetGlobalFilter = debounce((value) => {
      setGlobalFilter(DOMPurify.sanitize(value));
    }, 300);
    useEffect(() => {
    if (!selectedRows || selectedRows.length === 0) {
      setIsSelfSelected(false);
    } else {
      const anySelfSelected = selectedRows.some(
        (user) => user?.uId === currentUserId || user?.userId === currentUserId
      );
      setIsSelfSelected(anySelfSelected);
    }
  }, [selectedRows, currentUserId]);
        const hasSuperAdmin = selectedRows?.some(row => row.role === "SuperAdmin");

    const leftToolbarTemplate = () => (
      <div className="flex align-items-center gap-2">
        {!selectedRows?.length ? (
          hasAddUser && (
            <ActionButton
              label="Add User"
              icon="pi pi-plus"
              tooltip="Add User"
              tooltipOptions={{ position: "bottom" }}
              onClick={() => {
                if (modalMode === "add" && !activeEmployees.length) {
                  toast.current.show({
                    severity: "warn",
                    summary: "No Employees",
                    detail: "No unassigned employees available to link.",
                    life: 3000,
                  });
                  return;
                }
                setModalMode("add");
                setFormData({
                  username: "",
                  linkedEmployee: null,
                  linkedEmployeeName: "",
                  role: "",
                  permissions: [],
                  status: "Active",
                  createdBy: "Admin",
                  updatedBy: "",
                  createdAt: new Date().toISOString(),
                  updatedAt: "",
                  isLoggedIn: false,
                });
                setModalVisible(true);
                setIsDirty(false);
              }}
              style={{ padding: "0.5rem" }}
              aria-label="Add a new user"
            />
          )
        ) : (
          <Button
            label={`${selectedRows.length} Selected`}
            tooltipOptions={{ position: "bottom" }}
            style={{ padding: "0.5rem" }}
            aria-label={`${selectedRows.length} users selected`}
          />
        )}
        {selectedRows?.length > 0 && (
    <div className="flex align-items-center gap-2">
      {hasEditOrView && (
        <Button
          icon="pi pi-pencil"
          severity="info"
          style={{
            background:
              selectedRows.length > 1
                ? "#adb5bd"
                : "#2196f3",
            border: "none",
            padding: "0.5rem",
            cursor:
              selectedRows.length > 1
                ? "not-allowed"
                : "pointer",
          }}
          disabled={selectedRows.length > 1 }
          onClick={() => {
            const selected = selectedRows[0];
            setModalMode("edit");
            setFormData(selected);
            setModalVisible(true);
            setIsDirty(false);
          }}
          tooltip="Edit selected user"
          tooltipOptions={{ position: "bottom" }}
        />
      )}

      {/* {hasViewUsers && (
        <Button
          icon="pi pi-eye"
          severity="help"
          style={{
            background:
              selectedRows.length > 1 ? "#adb5bd" : "#2196f3",
            border: "none",
            padding: "0.5rem",
            cursor:
              selectedRows.length > 1
                ? "not-allowed"
                : "pointer",
          }}
          disabled={selectedRows.length > 1}
          onClick={() => {
            const selected = selectedRows[0];
            setModalMode("view");
            setFormData(selected);
            setModalVisible(true);
            setIsDirty(false);
                      setIsSelfSelected(isSelf(selectedRows[0]));

          }}
          tooltip="View selected user details"
          tooltipOptions={{ position: "bottom" }}
        />
      )} */}


{hasDeleteUsers && (
  <Button
    icon="pi pi-trash"
    severity="danger"
    style={{
      background: hasSuperAdmin ? "#adb5bd" : "red",
      border: "none",
      padding: "0.5rem",
      cursor: hasSuperAdmin ? "not-allowed" : "pointer",
    }}
    onClick={() => {
      if (hasSuperAdmin) {
        toast.current.show({
          severity: "warn",
          summary: "Delete Blocked",
          detail: "You cannot delete SuperAdmin(s).",
          life: 4000,
        });
        return;
      }
      setRowsToDelete(selectedRows);
      setDeleteModalVisible(true);
    }}
    disabled={hasSuperAdmin}
    tooltip="Delete selected user(s)"
    tooltipOptions={{ position: "bottom" }}
  />
)}

    </div>
  )}

        <MultiSelect
          value={visibleColumns.map((col) => col.field)}
          options={allColumns.map((col) => ({
            label: col.header,
            value: col.field,
          }))}
          optionLabel="label"
          optionValue="value"
          onChange={(e) => {
            const selectedFields = e.value;
            const updatedColumns = allColumns.filter((col) =>
              selectedFields.includes(col.field)
            );
            setVisibleColumns(updatedColumns);
          }}
          placeholder="Show/Hide Columns"
          display="chip"
          tooltip="Customize Visible Columns"
          style={{ width: "100%", maxWidth: "20rem" }}
          className="w-full sm:w-auto"
          aria-label="Customize visible columns"
        />
      </div>
    );

    const rightToolbarTemplate = () => (
      <div className="flex align-items-center gap-2">
        {isFilterActive && (
          <Button
            icon="pi pi-filter-slash"
            label="Clear Filters"
            className="p-button"
            onClick={clearFilters}
            style={{ padding: "0.5rem", border: "none" }}
            tooltip="Clear all applied filters"
            tooltipOptions={{ position: "bottom" }}
            aria-label="Clear all filters"
          />
        )}
        <Button
          type="button"
          icon="pi pi-file"
          tooltip="Export CSV"
          tooltipOptions={{ position: "top" }}
          onClick={() => exportCSV(false)}
          aria-label="Export data as CSV"
        />
        <Button
          type="button"
          icon="pi pi-file-excel"
          severity="success"
          tooltip="Export Excel"
          tooltipOptions={{ position: "top" }}
          onClick={exportExcel}
          aria-label="Export data as Excel"
        />
        <Button
          type="button"
          icon="pi pi-file-pdf"
          severity="warning"
          tooltip="Export PDF"
          tooltipOptions={{ position: "top" }}
          onClick={exportPdf}
          aria-label="Export data as PDF"
        />
      </div>
    );

    const statusFilterTemplate = (options) => (
      <Dropdown
        value={options.value}
        options={statusOptions}
        onChange={(e) => {
          const value = statusOptions.some(opt => opt.value === e.value) ? e.value : null;
          options.filterApplyCallback(value);
        }}
        className="p-column-filter status-filter"
        showFilterMatchModes={false}
        aria-label="Filter by status"
      />
    );

    const roleFilterTemplate = (options) => (
      <Dropdown
        value={options.value}
        options={roleFilterOptions}
        onChange={(e) => {
          const value = roleFilterOptions.some(opt => opt.value === e.value) ? e.value : null;
          options.filterApplyCallback(value);
        }}
        className="p-column-filter role-filter"
        showFilterMatchModes={false}
        aria-label="Filter by role"
      />
    );

    const formatDateToString = (date) => {
      if (!date) return null;
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    const parseStringToDate = (dateString) => {
      if (!dateString) return null;
      const [year, month, day] = dateString.split("-").map(Number);
      return new Date(year, month - 1, day);
    };

    const dateFilterTemplate = (options) => {
      const calendarValue = options.value
        ? options.value.map(parseStringToDate).filter(Boolean)
        : null;

      return (
        <Calendar
          value={calendarValue}
          onChange={(e) => {
            const filterValue = e.value
              ? e.value.map(formatDateToString).filter(Boolean)
              : null;
            if (filterValue && filterValue.length === 2 && new Date(filterValue[0]) > new Date(filterValue[1])) {
              toast.current.show({
                severity: "error",
                summary: "Invalid Date Range",
                detail: "Start date must be before end date.",
                life: 3000,
              });
              return;
            }
            options.filterApplyCallback(filterValue);
          }}
          selectionMode="range"
          readOnlyInput
          className="p-column-filter"
          showIcon
          showButtonBar
          hideOnRangeSelection
          showFilterMatchModes={false}
          aria-label="Filter by date range"
        />
      );
    };

    const nameFilterTemplate = (options) => (
      <InputText
        value={options.value || ""}
        onChange={(e) => options.filterApplyCallback(DOMPurify.sanitize(e.target.value))}
        className="p-column-filter"
        placeholder=""
        style={{ width: "60px" }}
        aria-label="Filter by name"
      />
    );

    const textEditor = (options) => (
      <InputText
        type="text"
        value={options.value}
        onChange={(e) => options.editorCallback(DOMPurify.sanitize(e.target.value))}
        className="p-inputtext-sm"
        autoFocus
        aria-label={`Edit ${options.field}`}
      />
    );

    const dateBodyTemplate = (rowData, options) => {
      if (!rowData[options.field]) return "";
      const date = new Date(rowData[options.field]);
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    };

    const statusColorMap = {
      Active: "success",
      Inactive: "danger",
      Pending: "warning",
      Archived: "secondary",
      "In Progress": "info",
      Completed: "primary",
    };

    const statusBodyTemplate = (rowData) => {
      const severity = statusColorMap[rowData.status] || "default";
      return (
        <span
          className={`p-tag p-tag-${severity}`}
          style={{ textTransform: "capitalize" }}
        >
          {rowData.status}
        </span>
      );
    };

    const linkedEmployeeBodyTemplate = (rowData) => {
      return rowData.linkedEmployeeName || "-";
    };

    const validateFormData = (data) => {
      console.log(data)
      const errors = {};
      const usernameRegex = /^[a-zA-Z0-9_-]{3,10}$/;
      if (modalMode==="add" && !data.username) {
        errors.username = "Username is required.";
      } else if (!usernameRegex.test(data.username)) {
        errors.username = "Username must be 3-10 characters and contain only letters, numbers, underscores, or hyphens.";
      } else if (modalMode === "add" && users.some(user => user.username.toLowerCase() === data.username.toLowerCase())) {
        errors.username = "Username is already taken.";
      }

      if (modalMode==="add"&&!data.role) {
        errors.role = "Role is required.";
      } else if (modalMode==="add"&&!roleOptions.some(opt => opt.value === data.role)) {
        errors.role = "Invalid role selected.";
      }

      if (modalMode === "add" && !data.employeeID) {
        errors.linkedEmployee = "Please select an employee.";
      } 
      // else if (data.linkedEmployee && !activeEmployees.some(emp => emp.employeeID === data.linkedEmployee)) {
      //   errors.linkedEmployee = "Invalid employee selected.";
      // }

      // const validPermissionIds = getAllPermissionIds();
      // const invalidPermissions = data.permissions.filter(id => !validPermissionIds.includes(id));
      // if (invalidPermissions.length > 0) {
      //   errors.permissions = "Invalid permissions selected.";
      // } else if (!hasFullAccess && data.permissions.some(p => !privileges.includes(p))) {
      //   errors.permissions = "You cannot assign permissions you do not have.";
      // }

      // if (!statusOptions.some(opt => opt.value === data.status)) {
      //   errors.status = "Invalid status selected.";
      // }

      // if (data.status === "Active" && !data.isLoggedIn) {
      //   errors.status = "Active status requires login to be enabled.";
      // }

      return errors;
    };

    const normalizedUsers = useMemo(() => users, [users]);

    if (!hasViewUsers) {
      return (
        <div className="user-content">
          <h3>User Management</h3>
          <p>You do not have permission to view users.</p>
        </div>
      );
    }

    return (
      <div className="user-content">
        <h3 style={{ margin: "0 0 1rem 0" }}>Users</h3>
        <Toast ref={toast} />
        {/* <ContextMenu
          model={contextMenuItems}
          ref={cm}
          onHide={() => setSelectedUser(null)}
        /> */}
        <Toolbar
          className="mb-0"
          left={leftToolbarTemplate}
          right={rightToolbarTemplate}
          style={{ fontSize: "12px" }}
        />
        <Tooltip position="top" target=".sortable-header" />
        {loading ? (
          <Loading />
        ) : (
          <DataTable
            ref={dt}
            value={normalizedUsers}
            rowsPerPageOptions={[5, 10, 25, 50]}
            paginator
            rows={rows}
            totalRecords={users.length}
            first={first}
            onPage={handlePageChange}
            scrollable
            scrollHeight={scrollHeight}
            responsiveLayout="scroll"
            size="small"
            tableStyle={{ minWidth: "max-content" }}
            stripedRows
            filterDisplay="row"
            tableLayout="fixed"
            reorderableColumns
            removableSort
            sortMode="multiple"
            multiSortMeta={multiSortMeta}
            onSort={(e) => {
              const validSortFields = visibleColumns.map(col => col.field);
              const validSortMeta = e.multiSortMeta.filter(meta => validSortFields.includes(meta.field));
              setMultiSortMeta(validSortMeta);
            }}
            selectionMode="checkbox"
            selection={selectedRows}
            onSelectionChange={(e) => setSelectedRows(e.value)}
            dataKey="userId"
            filters={filters}
            onFilter={(e) => setFilters(e.filters)}
            globalFilterFields={[
              "userId",
              "username",
              "linkedEmployeeName",
              "role",
              "createdBy",
              "updatedBy",
              "createdAt",
              "updatedAt",
              "status",
            ]}
            emptyMessage="No users found."
            contextMenuSelection={selectedUser}
            onContextMenuSelectionChange={(e) => setSelectedUser(e.value)}
            onContextMenu={(e) => cm.current.show(e.originalEvent)}
            globalFilter={globalFilter}
            onGlobalFilterChange={(e) => debouncedSetGlobalFilter(e.target.value)}
          >
            <Column selectionMode="multiple" headerStyle={{ width: "3rem" }} />
            {visibleColumns.map((col) => (
              <Column
                key={col.field}
                field={col.field}
                header={
                  <span
                    className="sortable-header"
                    data-pr-tooltip="Press Ctrl/Cmd to perform multiple sort"
                  >
                    {col.header}
                  </span>
                }
                sortable
                filter
                editor={
                  col.field !== "linkedEmployeeName" ? textEditor : undefined
                }
                filterElement={
                  col.field === "status"
                    ? statusFilterTemplate
                    : col.field === "role"
                    ? roleFilterTemplate
                    : col.field === "createdAt" || col.field === "updatedAt"
                    ? dateFilterTemplate
                    // : col.field === "createdBy" || col.field === "updatedBy"
                    // ? nameFilterTemplate
                      : undefined
                }
                body={
                  col.field === "status"
                    ? statusBodyTemplate
                    : ["createdAt", "updatedAt"].includes(col.field)
                    ? dateBodyTemplate
                    : col.field === "linkedEmployeeName"
                    ? linkedEmployeeBodyTemplate
                    : undefined
                }
                style={{ width: col.width }}
              />
            ))}
          </DataTable>
        )}
        <UserFormModal
          visible={modalVisible}
          fetchUnassigned={fetchEmployees}
          mode={modalMode}
          setModalMode={setModalMode}
          isSelfSelected={isSelfSelected}
          formData={formData}
          setSelectedRows={setSelectedRows}
          onToggleEdit={() => setModalMode("edit")}
          onHide={() => {
            if (isDirty && !window.confirm("You have unsaved changes. Are you sure you want to close?")) {
              return;
            }
            setModalVisible(false);
            setIsDirty(false);
          }}
          onSubmit={async (data) => {
  if (isSubmitting) return;

  // Validate form data
  const errors = validateFormData(data);
  if (Object.keys(errors).length > 0) {
    toast.current.show({
      severity: "error",
      summary: "Validation Error",
      detail: Object.values(errors).join(", "),
      life: 4000,
    });
    return;
  }

  // Check permissions
  if (
    (modalMode === "add" && !hasAddUser) ||
    (modalMode === "edit" && !hasEditOrView)
  ) {
    toast.current.show({
      severity: "error",
      summary: "Permission Denied",
      detail: `You do not have permission to ${
        modalMode === "add" ? "add" : "edit"
      } users.`,
      life: 4000,
    });
    return;
  }

  setIsSubmitting(true);
  try {
    const currentDate = new Date().toISOString().split("T")[0];
    const currentUser = "Admin";

    if (modalMode === "edit") {
      // Use only the fields provided by UserFormModal, add updatedAt/updatedBy
      const payload = {
        userID: data.userID || data.userId,
        updatedBy: currentUser,
        updatedAt: currentDate,
      };

      // Include only fields that were provided in the data payload
      if (data.username) {
        payload.username = DOMPurify.sanitize(data.username);
      }
      if (data.role) {
        payload.role = data.role;
      }
      if (data.privileges) {
        payload.privileges = data.privileges;
      }
      if (data.status) {
        payload.status = data.status;
      }
      if (data.employeeID) {
        payload.employeeID = data.employeeID;
      }

      console.log("API Payload (Edit):", payload); // Debug log

      await updateUserOrEmployee(accessToken, payload);

      await fetchUsers();

      toast.current.show({
        severity: "success",
        summary: "Success",
        detail: `Updated user`,
        life: 4000,
      });
    } else if (modalMode === "add") {
      // For add mode, use the full payload
      const selectedEmployee = activeEmployees.find(
        (emp) => emp.employeeID === data.employeeID
      ) || {
        firstName: formData.firstName || "",
        lastName: formData.lastName || "",
      };
      const payload = {
        username: DOMPurify.sanitize(data.username),
        role: data.role,
        selectedPrivileges: data.privileges || data.permissions,
        employeeID: data.employeeID || data.linkedEmployee,
        linkedEmployeeName: selectedEmployee
          ? `${selectedEmployee.firstName} ${selectedEmployee.lastName || ""}`.trim()
          : "",
      };

      console.log("API Payload (Add):", payload); // Debug log

      await promoteEmployee(accessToken, payload);
      await fetchUsers();
      const newUser = users.find((user) => user.userId === data.userID || user.userId === data.userId);
      toast.current.show({
        severity: "success",
        summary: `Added ${payload.username}`,
        detail: `An email has been sent to ${newUser?.email || 'the user'}`,
        life: 4000,
      });
    }

    setModalVisible(false);
    setIsDirty(false);
  } catch (err) {
    let message = "";
    if (err instanceof Error) {
      message = err.message;
    } else if (typeof err === "object") {
      message = Object.values(err).join(", ");
    } else {
      message = "Unexpected error occurred";
    }
    if (err.status === 401) {
      message = "Your session has expired. Please log in again.";
    } else if (err.status === 403) {
      message = "You do not have permission to perform this action.";
    }
    toast.current.show({
      severity: "error",
      summary: "Submit Error",
      detail: message,
      life: 4000,
    });
  } finally {
    setIsSubmitting(false);
  }
}}
          employeeOptions={[
            ...(modalMode === "edit" && formData?.userId
              ? [
                  {
                    label:
                      `${formData.firstName || ""} ${formData.lastName || ""}`.trim() ||
                      "Unknown",
                    value: formData.userId,
                  },
                ]
              : []),
            ...activeEmployees.map((emp) => ({
              label: `${emp.firstName} ${emp.lastName || ""}`.trim(),
              value: emp.employeeID,
            })),
          ]}
          roleOptions={roleOptions}
          statusOptions={statusOptions}
          hasAddUser={hasAddUser}
          hasEditOrView={hasEditOrView}
          setIsDirty={setIsDirty}
        />
        {hasDeleteUsers && (
          <DeleteConfirmationModal
            visible={deleteModalVisible}
            onHide={() => {
              setDeleteModalVisible(false);
              setSelectedRows(null);
            }}
            onConfirm={async () => {
  if (!accessToken) {
    toast.current.show({
      severity: "error",
      summary: "Authentication Error",
      detail: "Authentication token is missing. Please log in again.",
      life: 3000,
    });
    return;
  }

  if (rowsToDelete.some((u) => u.role === "SuperAdmin")) {
    toast.current.show({
      severity: "warn",
      summary: "Delete Not Allowed",
      detail: "You cannot delete SuperAdmin users.",
      life: 4000,
    });
    return;
  }

  if (rowsToDelete.some((u) => isSelf(u))) {
    toast.current.show({
      severity: "error",
      summary: "Delete Error",
      detail: "You cannot delete your own account.",
      life: 4000,
    });
    return;
  }

  try {
    const userIdsToDelete = rowsToDelete.map((user) => user.uId);
    await deleteUserOrEmployee(accessToken, userIdsToDelete, "user");
    await fetchUsers();
    setSelectedRows(null);
    setDeleteModalVisible(false);
    toast.current.show({
      severity: "success",
      summary: "Success",
      detail: `Successfully deleted ${userIdsToDelete.length} user(s)`,
      life: 4000,
    });
  } catch (error) {
    console.error("Delete Error:", error);
    let message = error.message || "Failed to delete user(s)";
    if (error.status === 401) {
      message = "Your session has expired. Please log in again.";
    } else if (error.status === 403) {
      message = "You do not have permission to delete users.";
    }
    toast.current.show({
      severity: "error",
      summary: "Delete Failed",
      detail: message,
      life: 6000,
    });
  }
}}

            message={`Are you sure you want to delete ${rowsToDelete.length} user(s)?`}
          />
        )}
      </div>
    );
  };

  export default User;