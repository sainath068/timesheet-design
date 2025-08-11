import React, { useState, useRef, useContext, useEffect, useCallback } from "react";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { ContextMenu } from "primereact/contextmenu";
import { Toast } from "primereact/toast";
import { saveAs } from "file-saver";
import { FilterMatchMode } from "primereact/api";
import { Toolbar } from "primereact/toolbar";
import { MultiSelect } from "primereact/multiselect";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import { LayoutContext } from "../../../../context/LayoutContext";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import ProjectMemberModal from "../../../../Components/modal/ProjectOverview/ProjectMemberModal";
import "./ProjectMembers.css";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import {
  fetchUsersInProject,
  deleteProjectMember,
} from "../../../../Services/Api_Services";

const exportColumns = [
  { title: "Username", dataKey: "username" },
  { title: "Email", dataKey: "email" },
  { title: "Role", dataKey: "role" },
  { title: "designation", dataKey: "designation" },
  { title: "Assigned At", dataKey: "assignedAt" },
  { title: "Status", dataKey: "status" },
  { title: "Assigned By", dataKey: "assignedBy" },
];

const allColumns = [
  { field: "username", header: "Username", width: "150px" },
  { field: "email", header: "Email", width: "130px" },
  { field: "designation", header: "Designation", width: "130px" },
  { field: "role", header: "Role", width: "120px" },
  { field: "assignedAt", header: "Assigned At", width: "150px" },
  { field: "status", header: "Status", width: "100px" },
  { field: "assignedBy", header: "Assigned By", width: "150px" },
];

const statusOptions = [
  { label: "All", value: null },
  { label: "Active", value: "Active" },
  { label: "Inactive", value: "Inactive" },
  { label: "Pending", value: "pending" },
  { label: "On Hold", value: "On Hold" },
];

const roleOptions = [
  { label: "Admin", value: "Admin" },
  { label: "Manager", value: "Manager" },
  { label: "User", value: "User" },
  { label: "Contact", value: "Contact" },
];

const PRIVILEGES = {
  FULL_ACCESS: "036",
  ADD_MEMBERS: "021",
  VIEW_MEMBERS: "023",
  EDIT_MEMBERS: "022",
  DELETE_MEMBERS: "024",
};

const ProjectMembers = () => {
  const { projectId } = useParams();
  const { accessToken } = useSelector((state) => state.auth);
  const { navbarHeight = 60 } = useContext(LayoutContext);
  const toast = useRef(null);
  const dt = useRef(null);
  const cm = useRef(null);
  const toastShownRef = useRef(false);
  const currentUserId = useSelector((state) => state.auth.userId);
  console.log("Current User ID:", currentUserId);

  const [members, setMembers] = useState([]);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(10);
  const [selectedRows, setSelectedRows] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [formData, setFormData] = useState({
    username: "",
    userId: "",
    status: "pending",
    assignmentId: "",
    role: "",
  });
  const [selectedMember, setSelectedMember] = useState(null);
  const [visibleColumns, setVisibleColumns] = useState(allColumns);
  const [filters, setFilters] = useState({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
    username: { value: null, matchMode: FilterMatchMode.CONTAINS },
    email: { value: null, matchMode: FilterMatchMode.CONTAINS },
    designation: { value: null, matchMode: FilterMatchMode.CONTAINS },
    role: { value: null, matchMode: FilterMatchMode.EQUALS },
    assignedAt: {
      value: null,
      matchMode: FilterMatchMode.BETWEEN,
      filterFunction: (value, filter) => {
        if (!filter || !filter[0]) return true;
        const dataDate = new Date(value);
        const startDate = new Date(filter[0]);
        startDate.setHours(0, 0, 0, 0);
        let endDate = filter[1] ? new Date(filter[1]) : new Date(startDate);
        endDate.setHours(23, 59, 59, 999);
        return dataDate >= startDate && dataDate <= endDate;
      },
    },
    status: { value: null, matchMode: FilterMatchMode.EQUALS },
    assignedBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
  });
  const [emptyMessage, setEmptyMessage] = useState("No members found.");

  const scrollHeight = `calc(86vh - ${
    navbarHeight + 205 - (90 / 100) * navbarHeight
  }px)`;
  const privileges = useSelector((state) => state.auth.privileges || []);

  const hasFullAccess = privileges.includes(PRIVILEGES.FULL_ACCESS);
  const hasAddMembers = hasFullAccess || privileges.includes(PRIVILEGES.ADD_MEMBERS);
  const hasViewMembers = hasFullAccess || privileges.includes(PRIVILEGES.VIEW_MEMBERS);
  const hasEditMembers = hasFullAccess || privileges.includes(PRIVILEGES.EDIT_MEMBERS);
  const hasDeleteMembers = hasFullAccess || privileges.includes(PRIVILEGES.DELETE_MEMBERS);

  const fetchMembers = useCallback(async () => {
    console.log("fetch members called");
    if (!accessToken || !projectId) {
      if (!toastShownRef.current) {
        toast.current.show({
          severity: "error",
          summary: "Error",
          detail: "Missing access token or project ID",
          life: 6000,
        });
        toastShownRef.current = true;
      }
      return;
    }

    try {
      const response = await fetchUsersInProject(accessToken, projectId);
      const validRoles = roleOptions.map((option) => option.value);
      const fetchedMembers = response.users.map((user) => {
        const userRole = user.role || "";
        if (userRole && !validRoles.includes(userRole)) {
          console.warn(
            `Invalid role "${userRole}" for user ${user.username}. Defaulting to empty string.`
          );
          return {
            userId: user.assignmentDisplayID || user.userID,
            actualUserId : user.userID,
            designation: user.designation || "",
            username: user.username,
            email: user.email || `${user.username.toLowerCase()}@example.com`,
            role: "",
            assignedAt: user.assignedAt || new Date().toISOString(),
            status: user.status || "pending",
            assignedBy: user.assignedByName || "Admin",
            assignmentId: user.assignmentID || `ASGN${Date.now()}`,
          };
        }
        return {
          userId: user.assignmentDisplayID || user.userID,
          actualUserId: user.userID,
          designation: user.designation || "",
          username: user.username,
          email: user.email || `${user.username.toLowerCase()}@example.com`,
          role: userRole,
          assignedAt: user.assignedAt || new Date().toISOString(),
          status: user.status || "pending",
          assignedBy: user.assignedByName || "Admin",
          assignmentId: user.assignmentID || `ASGN${Date.now()}`,
        };
      });
      fetchedMembers.sort((a, b) => {
        if (a.role === "Manager" && b.role !== "Manager") return -1;
        if (a.role !== "Manager" && b.role === "Manager") return 1;
        return 0;
      });
      setMembers(fetchedMembers);
      setSelectedRows([]);
      setFilters({
        global: { value: null, matchMode: FilterMatchMode.CONTAINS },
        username: { value: null, matchMode: FilterMatchMode.CONTAINS },
        email: { value: null, matchMode: FilterMatchMode.CONTAINS },
        designation: { value: null, matchMode: FilterMatchMode.CONTAINS },
        role: { value: null, matchMode: FilterMatchMode.EQUALS },
        assignedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
        status: { value: null, matchMode: FilterMatchMode.EQUALS },
        assignedBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
      });
      setEmptyMessage("No members found.");

      if (!fetchedMembers.length && !toastShownRef.current) {
        toast.current.show({
          severity: "info",
          summary: "No Members",
          detail: "No members found for this project.",
          life: 6000,
        });
        toastShownRef.current = true;
      }
    } catch (error) {
      console.error("Fetch Members Error:", error);

      const backendErrorMessage =
        error.response?.data?.error || "Failed to fetch members";
      const isNoMembersError =
        backendErrorMessage === "No members found for this project.";

      setEmptyMessage(
        isNoMembersError
          ? "No members found for this project."
          : "Error loading members."
      );
      setMembers([]);

      if (!toastShownRef.current) {
        toast.current.show({
          severity: isNoMembersError ? "info" : "error",
          summary: isNoMembersError ? "No Members" : "Error",
          detail: backendErrorMessage,
          life: 6000,
        });
        toastShownRef.current = true;
      }
    }
  }, [accessToken, projectId]);

  useEffect(() => {
    toastShownRef.current = false;
    fetchMembers();
    return () => {
      toastShownRef.current = true;
    };
  }, [fetchMembers]);

  console.log("selectedrows:", selectedRows);

  function confirmDelete(assignmentIds, usernames = [], event = null) {
    if (!assignmentIds || !Array.isArray(assignmentIds) || assignmentIds.length === 0) {
      toast.current.show({
        severity: "warn",
        summary: "Invalid Selection",
        detail: "No members selected for deletion",
        life: 6000,
      });
      return;
    }

    const memberText =
      usernames.length === 1
        ? `"${usernames[0]}"`
        : usernames.length > 1
        ? `${usernames.length} members`
        : `${assignmentIds.length} member${assignmentIds.length > 1 ? "s" : ""}`;

    confirmDialog({
      message: `Are you sure you want to delete ${memberText}? This action cannot be undone.`,
      icon: "pi pi-exclamation-triangle",
      acceptLabel: "Yes, Delete",
      rejectLabel: "Cancel",
      acceptClassName: "p-button-danger",
      rejectClassName: "p-button-secondary",
      accept: async () => {
        try {
          await deleteProjectMember(accessToken, assignmentIds);
          await fetchMembers();
          setSelectedRows([]);
          setSelectedMember(null);
          toast.current.show({
            severity: "success",
            summary: "Deletion Successful",
            detail: `${memberText} deleted`,
            life: 6000,
          });
        } catch (error) {
          console.error("Delete Member Error:", error.message);
          toast.current.show({
            severity: "error",
            summary: "Deletion Failed",
            detail: `Failed to delete ${assignmentIds.length > 1 ? "members" : "member"}: ${error.message}`,
            life: 6000,
          });
        }
      },
      reject: () => {
        setSelectedRows([]);
        toast.current.show({
          severity: "info",
          summary: "Deletion Cancelled",
          detail: "No members were deleted",
          life: 3000,
        });
      },
    });
  }

  const contextMenuItems = [
    ...(hasViewMembers
      ? [
          {
            label: "View",
            icon: "pi pi-eye",
            command: () => {
              setModalMode("view");
              setFormData({
                ...selectedMember,
                username: selectedMember.username,
                userId: selectedMember.userId,
                status: selectedMember.status,
                role: selectedMember.role,
                assignmentId: selectedMember.assignmentId,
              });
              setModalVisible(true);
            },
          },
        ]
      : []),
    ...(hasEditMembers
      ? [
          {
            label: "Edit",
            icon: "pi pi-pencil",
            command: () => {
              setModalMode("edit");
              setFormData({
                ...selectedMember,
                username: selectedMember.username,
                userId: selectedMember.userId,
                status: selectedMember.status,
                role: selectedMember.role,
                assignmentId: selectedMember.assignmentId,
              });
              setModalVisible(true);
            },
          },
        ]
      : []),
    ...(hasDeleteMembers
      ? [
          {
            label: "Delete",
            icon: "pi pi-trash",
            command: (event) =>
              confirmDelete(
                [selectedMember.assignmentId],
                [selectedMember.username],
                event.originalEvent
              ),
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
    return `members_${month}-${day}-${year}.${extension}`;
  };

  const exportCSV = (selectionOnly) => {
    const data = selectionOnly ? selectedRows : members;
    if (!data || data.length === 0) {
      toast.current.show({
        severity: "warn",
        summary: "No Data",
        detail: "No data to export",
        life: 6000,
      });
      return;
    }

    const headers = exportColumns.map(col => `"${col.title}"`).join(",");
    const rows = data.map(member =>
      exportColumns.map(col => {
        let value = member[col.dataKey] || "";
        if (col.dataKey === "assignedAt" && value) {
          const date = new Date(value);
          value = date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          });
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
      life: 6000,
    });
  };

  const exportExcel = () => {
    import("xlsx").then((xlsx) => {
      const data = members;
      if (!data || data.length === 0) {
        toast.current.show({
          severity: "warn",
          summary: "No Data",
          detail: "No data to export",
          life: 6000,
        });
        return;
      }

      const worksheetData = data.map((member) => {
        const rowData = {};
        exportColumns.forEach((col) => {
          let value = member[col.dataKey] || "";
          if (col.dataKey === "assignedAt" && value) {
            const date = new Date(value);
            value = date.toLocaleDateString("en-US", {
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
            });
          }
          rowData[col.title] = value;
        });
        return rowData;
      });

      const worksheet = xlsx.utils.json_to_sheet(worksheetData);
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
        life: 6000,
      });
    });
  };

  const exportPdf = () => {
    const data = members;
    if (!data || data.length === 0) {
      toast.current.show({
        severity: "warn",
        summary: "No Data",
        detail: "No data to export",
        life: 6000,
      });
      return;
    }

    const doc = new jsPDF();
    autoTable(doc, {
      head: [exportColumns.map((col) => col.title)],
      body: data.map((row) =>
        exportColumns.map((col) => {
          let value = row[col.dataKey] || "";
          if (col.dataKey === "assignedAt" && value) {
            const date = new Date(value);
            value = date.toLocaleDateString("en-US", {
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
            });
          }
          return value;
        })
      ),
    });
    doc.save(getExportFilename('pdf'));
    toast.current.show({
      severity: "success",
      summary: "Export Successful",
      detail: "Data exported as PDF",
      life: 6000,
    });
  };


  const statusBodyTemplate = (rowData) => {
    const statusColorMap = {
      Active: "success",
      Inactive: "secondary",
      pending: "warning",
      "On Hold": "danger",
    };
    return (
      <span
        className={`p-tag p-tag-${statusColorMap[rowData.status] || "default"}`}
      >
        {rowData.status}
      </span>
    );
  };

  const dateBodyTemplate = (rowData, options) => {
    if (!rowData[options.field]) return "";
    const date = new Date(rowData[options.field]);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const statusFilterTemplate = (options) => (
    <Dropdown
      value={options.value}
      options={statusOptions}
      onChange={(e) =>
        options.filterApplyCallback(e.value, FilterMatchMode.EQUALS)
      }
      className="p-column-filter"
      showClear
    />
  );

  const roleFilterTemplate = (options) => (
    <Dropdown
      value={options.value}
      options={roleOptions}
      onChange={(e) =>
        options.filterApplyCallback(e.value, FilterMatchMode.EQUALS)
      }
      className="p-column-filter"
      showClear
    />
  );

  const dateFilterTemplate = (options) => (
    <Calendar
      value={options.value}
      onChange={(e) =>
        options.filterApplyCallback(e.value, FilterMatchMode.BETWEEN)
      }
      selectionMode="range"
      readOnlyInput
      className="p-column-filter"
      showIcon
      showButtonBar
    />
  );

  const textEditor = (options) => (
    <InputText
      type="text"
      value={options.value}
      onChange={(e) => options.editorCallback(e.target.value)}
      className="p-inputtext-sm"
      autoFocus
    />
  );

  const isFilterActive = Object.values(filters).some((filter) => {
    if (!filter?.value) return false;
    if (Array.isArray(filter.value)) return filter.value.length > 0;
    return filter.value !== null && filter.value !== "";
  });

  const clearFilters = () => {
    setFilters({
      global: { value: null, matchMode: FilterMatchMode.CONTAINS },
      username: { value: null, matchMode: FilterMatchMode.CONTAINS },
      email: { value: null, matchMode: FilterMatchMode.CONTAINS },
      designation: { value: null, matchMode: FilterMatchMode.CONTAINS },
      role: { value: null, matchMode: FilterMatchMode.EQUALS },
      assignedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
      status: { value: null, matchMode: FilterMatchMode.EQUALS },
      assignedBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
    });
  };

  const leftToolbarTemplate = () => (
    <div className="flex align-items-center gap-2">
      {!selectedRows?.length ? (
        hasAddMembers && (
          <Button
            label="Add Member"
            icon="pi pi-plus"
            tooltip="Add Member"
            tooltipOptions={{ position: "bottom" }}
            onClick={() => {
              setModalMode("add");
              setFormData({
                username: "",
                userId: "",
                status: "pending",
                assignmentId: "",
                role: "",
              });
              setModalVisible(true);
            }}
            style={{ padding: "0.5rem" }}
          />
        )
      ) : (
        <Button
          label={`${selectedRows.length} Selected`}
          tooltipOptions={{ position: "bottom" }}
          style={{ padding: "0.5rem" }}
        />
      )}
      {selectedRows?.length > 0 && (
        <div className="flex align-items-center gap-2">
          {hasEditMembers && (
            <Button
              icon="pi pi-pencil"
              severity="info"
              style={{
                background: selectedRows.length > 1 ? "#adb5bd" : "#2196F3",
                border: "none",
                padding: "0.5rem",
                cursor: selectedRows.length > 1 ? "not-allowed" : "pointer",
              }}
              disabled={selectedRows.length > 1}
              onClick={() => {
                const selected = selectedRows[0];
                setModalMode("edit");
                setFormData(selected);
                setModalVisible(true);
              }}
              tooltip="Edit"
              tooltipOptions={{ position: "bottom" }}
            />
          )}
          {hasViewMembers && (
            <Button
              icon="pi pi-eye"
              severity="help"
              style={{
                background: selectedRows.length > 1 ? "#adb5bd" : "#2196F3",
                border: "none",
                padding: "0.5rem",
                cursor: selectedRows.length > 1 ? "not-allowed" : "pointer",
              }}
              disabled={selectedRows.length > 1}
              onClick={() => {
                const selected = selectedRows[0];
                setModalMode("view");
                setFormData(selected);
                setModalVisible(true);
              }}
              tooltip="View"
              tooltipOptions={{ position: "bottom" }}
            />
          )}
          {hasDeleteMembers && (
            // <Button
            //   icon="pi pi-trash"
            //   severity="danger"
            //   style={{
            //     background: "#ef4444",
            //     border: "none",
            //     padding: "0.5rem",
            //   }}
             
            //   onClick={(event) => {
            //     const assignmentIds = selectedRows.map(
            //       (member) => member.assignmentId
            //     );
            //     const usernames = selectedRows.map((member) => member.username);
            //     confirmDelete(assignmentIds, usernames, event);
            //   }}
            //   tooltip="Delete"
            //   tooltipOptions={{ position: "bottom" }}
            // />

            <Button
                icon="pi pi-trash"
                severity="danger"
                disabled={ selectedRows.some(m => m.actualUserId === currentUserId) }
                style={{
                  background: "#ef4444",
                  border: "none",
                  padding: "0.5rem",
                  cursor:
                  //  selectedRows.some(m => m.actualUserId === currentUserId)
                  //   ? "not-allowed"
                     "pointer"
                }}
                onClick={(event) => {
                  const assignmentIds = selectedRows.map(m => m.assignmentId);
                  const usernames    = selectedRows.map(m => m.username);
                  confirmDelete(assignmentIds, usernames, event);
                }}
                tooltip={
                  selectedRows.some(m => m.actualUserId === currentUserId)
                    ? "Cannot delete yourself"
                    : "Delete"
                }
                tooltipOptions={{ position: "bottom" }}
              />
            )}
            </div>
      )}
      <MultiSelect
        value={visibleColumns}
        options={allColumns}
        optionLabel="header"
        onChange={(e) => setVisibleColumns(e.value)}
        placeholder="Show/Hide Columns"
        display="chip"
        tooltip="Show/Hide Columns"
        style={{ maxWidth: "15rem", whiteSpace: "nowrap" }}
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
        />
      )}
      <Button
        type="button"
        icon="pi pi-file"
        tooltip="Export CSV"
        tooltipOptions={{ position: "top" }}
        onClick={() => exportCSV(false)}
      />
      <Button
        type="button"
        icon="pi pi-file-excel"
        severity="success"
        tooltip="Export Excel"
        tooltipOptions={{ position: "top" }}
        onClick={exportExcel}
      />
      <Button
        type="button"
        icon="pi pi-file-pdf"
        severity="warning"
        tooltip="Export PDF"
        tooltipOptions={{ position: "top" }}
        onClick={exportPdf}
      />
    </div>
  );

  return (
    <div className="member-content">
      <Toast ref={toast} />
      <ConfirmDialog />
      <ContextMenu
        model={contextMenuItems}
        ref={cm}
        onHide={() => {
          setSelectedMember(null);
          setSelectedRows([]);
        }}
      />
      <Toolbar
        left={leftToolbarTemplate}
        right={rightToolbarTemplate}
        className="mb-2"
        style={{ fontSize: "12px" }}
      />
      <DataTable
        ref={dt}
        value={members}
        paginator
        rows={rows}
        first={first}
        onPage={handlePageChange}
        scrollable
        scrollHeight={scrollHeight}
        responsiveLayout="scroll"
        size="small"
        filterDisplay="row"
        removableSort
        sortMode="multiple"
        selectionMode="checkbox"
        selection={selectedRows}
        onSelectionChange={(e) => setSelectedRows(e.value)}
        dataKey="userId"
        filters={filters}
        onFilter={(e) => setFilters(e.filters)}
        rowClassName={(rowData) => (rowData.role === "Manager" ? "manager-row" : "")}
        globalFilterFields={[
          "designation",
          "username",
          "email",
          "assignedAt",
          "assignedBy",
        ]}
        emptyMessage={emptyMessage}
        rowHover
        stripedRows
        reorderableColumns
        resizableColumns
        rowsPerPageOptions={[5, 10, 25, 50]}
        totalRecords={members.length}
        tableStyle={{ minWidth: "max-content" }}
        contextMenuSelection={selectedMember}
        onContextMenuSelectionChange={(e) => setSelectedMember(e.value)}
        onContextMenu={(e) => cm.current.show(e.originalEvent)}
      >
        <Column selectionMode="multiple" headerStyle={{ width: "3rem" }} />
        {visibleColumns.map((col) => (
          <Column
            key={col.field}
            field={col.field}
            header={col.header}
            sortFunction={
              col.field === "assignedAt"
                ? (e) => {
                    const { data, order, field } = e;
                    return data.sort((a, b) => {
                      const valueA = a[field] || new Date(0);
                      const valueB = b[field] || new Date(0);
                      return order * (valueA.getTime() - valueB.getTime());
                    });
                  }
                : col.field === "role" || col.field === "status"
                ? (e) => {
                    const { data, order, field } = e;
                    return data.sort((a, b) => {
                      const valueA = a[field] || "";
                      const valueB = b[field] || "";
                      return order * valueA.localeCompare(valueB);
                    });
                  }
                : null
            }
            filter
            editor={textEditor}
            reorderable
            body={
              col.field === "assignedAt"
                ? (rowData) => dateBodyTemplate(rowData, { field: col.field })
                : col.field === "status"
                ? statusBodyTemplate
                : null
            }
            filterElement={
              col.field === "assignedAt"
                ? dateFilterTemplate
                : col.field === "status"
                ? statusFilterTemplate
                : col.field === "role"
                ? roleFilterTemplate
                : undefined
            }
            style={{ width: col.width, whiteSpace: "nowrap" }}
          />
        ))}
      </DataTable>
      <ProjectMemberModal
        visible={modalVisible}
        mode={modalMode}
        setModalMode={setModalMode}
        privileges={privileges}
        formData={formData}
        setFormData={setFormData}
        accessToken={accessToken}
        projectid={projectId}
        fetchMembers={fetchMembers} // Pass fetchMembers to refresh the member list
        onHide={() => {
          setModalVisible(false);
          setSelectedRows([]);
        }}
      />
    </div>
  );
};

export default ProjectMembers;