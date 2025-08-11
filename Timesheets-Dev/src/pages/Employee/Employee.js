import React, { useState, useRef, useContext, useEffect } from "react";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { ContextMenu } from "primereact/contextmenu";
import { Toast } from "primereact/toast";
import { saveAs } from "file-saver";
import { FilterMatchMode } from "primereact/api";
import EmployeeFormModal from "../../Components/modal/Employee/employeeModal";
import "./Employee.css";
import jsPDF from "jspdf";
import { Toolbar } from "primereact/toolbar";
import { MultiSelect } from "primereact/multiselect";
import autoTable from "jspdf-autotable";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { LayoutContext } from "../../context/LayoutContext";
import DeleteConfirmationModal from "../../Components/modal/deleteModal";
import { getEmployees } from "../../Services/Api_Services";
import {
  createEmployee,
  updateUserOrEmployee,
  deleteUserOrEmployee,
} from "../../Services/Api_Services";
import { useSelector } from "react-redux";
import { Tooltip } from "primereact/tooltip";
import ActionButton from "../../Components/button";
import Loading from "../../Components/Loading";

const PRIVILEGE_HANDLERS = {
  1: {
    label: "Employee",
    "001": "CREATE_EMPLOYEE",
    "002": "VIEW_EMPLOYEES",
    "003": "DELETE_EMPLOYEE",
    "004": "EDIT_OWN_PROFILE",
  },
  2: {
    label: "User",
    "005": "VIEW_USERS",
    "006": "DELETE_USERS",
    "007": "EDIT_OWN_PROFILE",
    "008": "PROMOTE_EMPLOYEE",
  },
  3: {
    label: "Client",
    "009": "ADD_CLIENTS",
    "010": "VIEW_CLIENTS",
    "011": "EDIT_CLIENTS",
    "012": "DELETE_CLIENTS",
  },
  4: {
    label: "Client Contacts",
    "013": "ADD_CLIENT_CONTACTS",
    "014": "VIEW_CLIENT_CONTACTS",
    "015": "DELETE_CLIENT_CONTACTS",
    "016": "EDIT_CLIENT_CONTACTS",
  },
  5: {
    label: "Projects",
    "017": "ADD_PROJECTS",
    "018": "VIEW_PROJECTS",
    "019": "EDIT_PROJECTS",
    "020": "DELETE_PROJECTS",
  },
  6: {
    label: "Project Assignments",
    "021": "ASSIGN_USERS_TO_PROJECT",
    "022": "UPDATE_PROJECT_ASSIGNMENTS",
    "023": "VIEW_PROJECT_ASSIGNMENTS",
    "024": "DELETE_PROJECT_ASSIGNMENTS",
  },
  7: {
    label: "Time Entries",
    "025": "CREATE_OR_UPDATE_ENTRIES",
    "026": "DELETE_ENTRIES",
    "027": "VIEW_TIME_SUMMARY",
    "028": "VIEW_FILTER_DATA",
    "032": "RAISE_APPROVAL",
  },
  8: {
    label: "Tasks",
    "029": "CREATE_TASK",
    "030": "UPDATE_TASK",
    "031": "DELETE_TASK",
    "033": "VIEW_TASK",
  },
  9: {
    label: "Approvals",
    "032": "RAISE_APPROVAL",
    "034": "APPROVE_TIME_LOGS",
    "035": "VIEW_APPROVALS",
  },
  10: {
    label: "Full Access",
    "036": "FULL_ACCESS",
  },
};

const getAllPermissionIds = () => {
  const allIds = [];
  Object.values(PRIVILEGE_HANDLERS).forEach((group) => {
    Object.keys(group).forEach((id) => {
      if (id !== "label" && !allIds.includes(id)) {
        allIds.push(id);
      }
    });
  });
  return allIds;
};

const exportColumns = [
  { title: "Employee ID", dataKey: "employeeID" },
  { title: "First Name", dataKey: "firstName" },
  { title: "Last Name", dataKey: "lastName" },
  { title: "Designation", dataKey: "designation" },
  { title: "Official Email", dataKey: "email1" },
  { title: "Personal Email", dataKey: "email2" },
  { title: "Mobile", dataKey: "mobileNumber" },
  { title: "Phone", dataKey: "phoneNumber" },
  { title: "Address", dataKey: "address" },
  { title: "Department", dataKey: "department" },
  { title: "Company", dataKey: "company" },
  { title: "Status", dataKey: "empStatus" },
  { title: "Category", dataKey: "category" },
  { title: "Archive", dataKey: "archive" },
  { title: "Created At", dataKey: "createdAt" },
  { title: "Created By", dataKey: "createdBy" },
  { title: "Updated By", dataKey: "updatedBy" },
  { title: "Updated On", dataKey: "updatedAt" },
  { title: "Login Enabled", dataKey: "loginEnabled" },
];

const Employee = () => {
  const [employees, setEmployees] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [formData, setFormData] = useState({});
  const [selectedRows, setSelectedRows] = useState([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [multiSortMeta, setMultiSortMeta] = useState([]);
  const [display] = useState(true);
  const toast = useRef(null);
  const cm = useRef(null);
  const dt = useRef(null);
  const { navbarHeight } = useContext(LayoutContext);

  const scrollHeight = `calc(96vh - ${navbarHeight + (270 - navbarHeight)}px)`;

  const accessToken = useSelector((state) => state.auth.accessToken);
  const privileges = useSelector((state) => state.auth.privileges || []);

  const hasFullAccess = privileges.includes("036");
  const hasCreateEmployee = hasFullAccess || privileges.includes("001");
  const hasViewEmployees = hasFullAccess || privileges.includes("002");
  const hasDeleteEmployee = hasFullAccess || privileges.includes("003");
  const hasEditEmployee =
    hasFullAccess || (privileges.includes("001") && privileges.includes("004"));

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [rowsToDelete, setRowsToDelete] = useState([]);

  const allColumns = [
    { field: "employeeID", header: "Employee ID", width: "120px" },
    { field: "firstName", header: "First Name", width: "120px" },
    { field: "lastName", header: "Last Name", width: "120px" },
    { field: "designation", header: "Designation", width: "120px" },
    { field: "empStatus", header: "Status" },
    { field: "email1", header: "Official Email", width: "10px" },
    { field: "email2", header: "Personal Email", width: "140px" },
    { field: "mobileNumber", header: "Mobile", width: "120px" },
    { field: "phoneNumber", header: "Phone", width: "120px" },
    { field: "address", header: "Address", width: "150px" },
    { field: "department", header: "Department", width: "120px" },
    { field: "company", header: "Company", width: "120px" },
    { field: "category", header: "Category", width: "120px" },
    { field: "archive", header: "Archive", width: "120px" },
    { field: "createdAt", header: "Created Date", width: "120px" },
    { field: "createdBy", header: "Created By", width: "120px" },
    { field: "updatedBy", header: "Updated By", width: "120px" },
    { field: "updatedAt", header: "Updated On", width: "120px" },
    { field: "loginEnabled", header: "Login Enabled", width: "120px" },
  ];

  const [visibleColumns, setVisibleColumns] = useState(allColumns);

  const [filters, setFilters] = useState({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
    employeeID: { value: null, matchMode: FilterMatchMode.CONTAINS },
    firstName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    lastName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    designation: { value: null, matchMode: FilterMatchMode.CONTAINS },
    department: { value: null, matchMode: FilterMatchMode.CONTAINS },
    empStatus: { value: null, matchMode: FilterMatchMode.EQUALS },
    email1: { value: null, matchMode: FilterMatchMode.CONTAINS },
    email2: { value: null, matchMode: FilterMatchMode.CONTAINS },
    mobileNumber: { value: null, matchMode: FilterMatchMode.CONTAINS },
    phoneNumber: { value: null, matchMode: FilterMatchMode.CONTAINS },
    address: { value: null, matchMode: FilterMatchMode.CONTAINS },
    company: { value: null, matchMode: FilterMatchMode.CONTAINS },
    category: { value: null, matchMode: FilterMatchMode.CONTAINS },
    archive: { value: null, matchMode: FilterMatchMode.EQUALS },
    createdAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
    createdBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
    updatedBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
    updatedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
    loginEnabled: { value: null, matchMode: FilterMatchMode.EQUALS },
  });

  const empStatusOptions = [
    { label: "Active", value: "Active" },
    { label: "Inactive", value: "Inactive" },
    { label: "Terminated", value: "Terminated" },
  ];

  useEffect(() => {
    const fetchEmployees = async () => {
      if (!hasViewEmployees) {
        console.warn("Permission denied: Not allowed to view employees.");
        return;
      }
      setLoading(true);
      try {
        const data = await getEmployees(accessToken);

        const normalized = data.employees.map((emp) => ({
          employeeID: emp.displayID || "",
          empId: emp.employeeID || "",
          firstName: emp.firstName || "",
          middleName: emp.middleName || "",
          lastName: emp.lastName || "",
          designation: emp.designation || "",
          department: emp.department || "",
          empStatus: emp.status || emp.empStatus || "Active",
          email1: emp.officialEmail || "",
          email2: emp.secondaryEmail || emp.personalEmail || "",
          mobileNumber: emp.mobileNumber || "",
          phoneNumber: emp.phoneNumber || "",
          company: emp.company || "",
          category: emp.category || emp.role || "",
          archive: emp.archive || false,
          createdAt: emp.createdAt?.split("T")[0] || "",
          createdBy: emp.createdByName || "System",
          updatedAt: emp.updatedAt?.split("T")[0] || "",
          updatedBy: emp.updatedByName || "",
          address: [
            emp.doorNo,
            emp.street,
            emp.city,
            emp.state,
            emp.country,
            emp.zipCode,
          ]
            .filter(Boolean)
            .join(", "),
          doorNo: emp.doorNo || "",
          street1: emp.street || "",
          street2: "",
          city: emp.city || "",
          state: emp.state || "",
          country: emp.country || "",
          zip: emp.zipCode || "",
          labourCategory: emp.labourCategory || "",
          group: emp.group || "",
          loginEnabled: emp.loginEnabled || false,
        }));
        setEmployees(normalized);
      } catch (error) {
        console.error("Failed to load employees:", error.message);
        toast.current.show({
          severity: "error",
          summary: "Error",
          detail: "Failed to fetch employees. " + error.message,
          life: 3000,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchEmployees();
  }, [accessToken, hasViewEmployees]);

  const contextMenuItems = [
    ...(hasViewEmployees
      ? [
          {
            label: "View",
            icon: "pi pi-eye",
            command: () => handleViewEmployee(selectedRows?.[0]),
          },
        ]
      : []),
    ...(hasEditEmployee
      ? [
          {
            label: "Edit",
            icon: "pi pi-pencil",
            command: () => handleEditEmployee(selectedRows?.[0]),
          },
        ]
      : []),
    ...(hasDeleteEmployee
      ? [
          {
            label: "Delete",
            icon: "pi pi-trash",
            command: () => {
              if (selectedRows?.length) {
                setRowsToDelete(selectedRows);
                setDeleteModalVisible(true);
              }
            },
          },
        ]
      : []),
  ];

  const handleAddEmployee = () => {
    if (!hasCreateEmployee) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: "You do not have permission to add employees.",
        life: 4000,
      });
      return;
    }
    setModalMode("add");
    setFormData({
      empStatus: "Active",
      category: "Permanent",
      firstName: "",
      middleName: "",
      lastName: "",
      officialEmail: "",
      secondaryEmail: "",
      mobileNumber: "",
      phoneNumber: "",
      designation: "",
      department: "",
      company: "",
      labourCategory: "",
      street1: "",
      street2: "",
      city: "",
      state: "",
      aptName:"",
      country: "",
      zip: "",
    });
    setModalVisible(true);
  };

  const confirmAdd = async (data) => {
    if (!hasCreateEmployee) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: "You do not have permission to add employees.",
        life: 4000,
      });
      return;
    }
    try {
      setModalLoading(true);
      const response = await createEmployee(accessToken, {
        ...data,
        userID: data.employeeID || undefined,
        doorNo: data.doorNo || "",
        street: data.street1 || "",
        city: data.city || "",
        state: data.state || "",
        country: data.country || "",
        zipCode: data.zip || "",
        aptName:data.street2||""
      });

      toast.current.show({
        severity: "success",
        summary: "Success",
        detail: "Employee created successfully",
        life: 3000,
      });

      setModalVisible(false);
      setSelectedRows([]);

      const updated = await getEmployees(accessToken);
      const normalized = updated.employees.map((emp) => ({
        employeeID: emp.displayID || "",
        empId: emp.employeeID || "",
        firstName: emp.firstName || "",
        middleName: emp.middleName || "",
        lastName: emp.lastName || "",
        designation: emp.designation || "",
        department: emp.department || "",
        empStatus: emp.status || emp.empStatus || "Active",
        email1: emp.officialEmail || "",
        email2: emp.secondaryEmail || emp.personalEmail || "",
        mobileNumber: emp.mobileNumber || "",
        phoneNumber: emp.phoneNumber || "",
        company: emp.company || "",
        category: emp.category || emp.role || "",
        archive: emp.archive || false,
        createdAt: emp.createdAt?.split("T")[0] || "",
        createdBy: emp.createdByName || "System",
        updatedAt: emp.updatedAt?.split("T")[0] || "",
        updatedBy: emp.updatedByName || "",
        address: [
          emp.doorNo,
          emp.street,
          emp.city,
          emp.state,
          emp.country,
          emp.zipCode,
        ]
          .filter(Boolean)
          .join(", "),
        doorNo: emp.doorNo || "",
        street1: emp.street || "",
        street2: "",
        city: emp.city || "",
        state: emp.state || "",
        country: emp.country || "",
        zip: emp.zipCode || "",
        labourCategory: emp.labourCategory || "",
        group: emp.group || "",
        loginEnabled: emp.loginEnabled || false,
      }));
      setEmployees(normalized);
    } catch (error) {
  console.log(error);

  if (error?.fields && typeof error.fields === 'object') {
    // Loop through each field error and show a separate toast
    Object.entries(error.fields).forEach(([field, message]) => {
      toast.current.show({
        severity: "error",
        summary: "Validation Error",
        detail: `${field}: ${message}`,
        life: 3000,
      });
    });
  } else {
    // Fallback toast
    toast.current.show({
      severity: "error",
      summary: "Error",
      detail: error.error || "Failed to create employee.",
      life: 3000,
    });
  }
}
finally {
      setModalLoading(false);
    }
  };

  const handleViewEmployee = (employee) => {
    if (!hasViewEmployees) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: "You do not have permission to view employees.",
        life: 4000,
      });
      return;
    }
    if (employee) {
      setModalMode("view");
      setFormData({
        ...employee,
        officialEmail: employee.email1,
        secondaryEmail: employee.email2,
      });
      setModalVisible(true);
    }
  };

  const handleEditEmployee = (employee) => {
    if (!hasEditEmployee) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: "You do not have permission to edit employees.",
        life: 4000,
      });
      return;
    }
    if (employee) {
      setModalMode("edit");
      setFormData({
        ...employee,
        officialEmail: employee.email1,
        secondaryEmail: employee.email2,
      });
      setModalVisible(true);
    }
  };

  const handleDeleteEmployees = (employees) => {
    if (!hasDeleteEmployee) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: "You do not have permission to delete employees.",
        life: 4000,
      });
      return;
    }
    setRowsToDelete(employees);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!hasDeleteEmployee) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: "You do not have permission to delete employees.",
        life: 4000,
      });
      return;
    }
    try {
      setModalLoading(true);
      const employeeIDsToDelete = rowsToDelete.map((emp) => emp.empId);
      await deleteUserOrEmployee(accessToken, employeeIDsToDelete, "employee");

      toast.current.show({
        severity: "success",
        summary: "Deleted",
        detail: `${rowsToDelete.length} employee(s) deleted.`,
        life: 3000,
      });

      setDeleteModalVisible(false);
      setSelectedRows([]);

      const updated = await getEmployees(accessToken);
      const normalized = updated.employees.map((emp) => ({
        employeeID: emp.displayID || "",
        empId: emp.employeeID || "",
        firstName: emp.firstName || "",
        middleName: emp.middleName || "",
        lastName: emp.lastName || "",
        designation: emp.designation || "",
        department: emp.department || "",
        empStatus: emp.status || emp.empStatus || "Active",
        email1: emp.officialEmail || "",
        email2: emp.secondaryEmail || emp.personalEmail || "",
        mobileNumber: emp.mobileNumber || "",
        phoneNumber: emp.phoneNumber || "",
        company: emp.company || "",
        category: emp.category || emp.role || "",
        archive: emp.archive || false,
        createdAt: emp.createdAt?.split("T")[0] || "",
        createdBy: emp.createdByName || "System",
        updatedAt: emp.updatedAt?.split("T")[0] || "",
        updatedBy: emp.updatedByName || "",
        address: [
          emp.doorNo,
          emp.street,
          emp.city,
          emp.state,
          emp.country,
          emp.zipCode,
        ]
          .filter(Boolean)
          .join(", "),
        doorNo: emp.doorNo || "",
        street1: emp.street || "",
        street2: "",
        city: emp.city || "",
        state: emp.state || "",
        country: emp.country || "",
        zip: emp.zipCode || "",
        labourCategory: emp.labourCategory || "",
        group: emp.group || "",
        loginEnabled: emp.loginEnabled || false,
      }));
      setEmployees(normalized);
    } catch (err) {
      toast.current.show({
        severity: "error",
        summary: "Deletion Failed",
        detail: err.message || "Failed to delete employees.",
        life: 3000,
      });
      setDeleteModalVisible(false);
      setSelectedRows([]);
    } finally {
      setModalLoading(false);
    }
  };

  const handleSubmitEmployee = async (data) => {
    if (!hasEditEmployee) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: "You do not have permission to edit employees.",
        life: 4000,
      });
      return;
    }
    try {
      setModalLoading(true);
      await updateUserOrEmployee(accessToken, {
        userID: data.empId,
        firstName: data.firstName,
        middleName: data.middleName,
        lastName: data.lastName,
        officialEmail: data.officialEmail,
        secondaryEmail: data.secondaryEmail,
        mobileNumber: data.mobileNumber,
        phoneNumber: data.phoneNumber,
        designation: data.designation,
        department: data.department,
        status: data.empStatus,
        company: data.company,
        category: data.category,
        labourCategory: data.labourCategory,
        group: data.group,
        doorNo: data.doorNo || "",
        street: data.street1 || "",
        city: data.city || "",
        state: data.state || "",
        country: data.country || "",
        zipCode: data.zip || "",
        updatedBy: "Admin",
        updatedAt: new Date().toISOString().split("T")[0],
      });

      toast.current.show({
        severity: "success",
        summary: "Updated",
        detail: "Employee updated successfully.",
        life: 3000,
      });

      setModalVisible(false);
      const updated = await getEmployees(accessToken);
      const normalized = updated.employees.map((emp) => ({
        employeeID: emp.displayID || "",
        empId: emp.employeeID || "",
        firstName: emp.firstName || "",
        middleName: emp.middleName || "",
        lastName: emp.lastName || "",
        designation: emp.designation || "",
        department: emp.department || "",
        empStatus: emp.status || emp.empStatus || "Active",
        email1: emp.officialEmail || "",
        email2: emp.secondaryEmail || emp.personalEmail || "",
        mobileNumber: emp.mobileNumber || "",
        phoneNumber: emp.phoneNumber || "",
        company: emp.company || "",
        category: emp.category || emp.role || "",
        archive: emp.archive || false,
        createdAt: emp.createdAt?.split("T")[0] || "",
        createdBy: emp.createdByName || "System",
        updatedAt: emp.updatedAt?.split("T")[0] || "",
        updatedBy: emp.updatedByName || "",
        address: [
          emp.doorNo,
          emp.street,
          emp.city,
          emp.state,
          emp.country,
          emp.zipCode,
        ]
          .filter(Boolean)
          .join(", "),
        doorNo: emp.doorNo || "",
        street1: emp.street || "",
        street2: "",
        city: emp.city || "",
        state: emp.state || "",
        country: emp.country || "",
        zip: emp.zipCode || "",
        labourCategory: emp.labourCategory || "",
        group: emp.group || "",
        loginEnabled: emp.loginEnabled || false,
      }));
      setEmployees(normalized);
    } catch (err) {
      toast.current.show({
        severity:
        "error",
        summary: "Update Failed",
        detail: err.message || "Failed to update employee.",
        life: 3000,
      });
    } finally {
      setModalLoading(false);
    }
  };

  const getExportFilename = (extension) => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, "0");
    const month = today.toLocaleString('en-US', { month: 'short' });
    const year = today.getFullYear();
    return `employees_${month}-${day}-${year}.${extension}`;
  };

  const exportCSV = (selectionOnly) => {
    const data = selectionOnly ? selectedRows : employees;
    if (!data || data.length === 0) {
      toast.current.show({
        severity: "warn",
        summary: "No Data",
        detail: "No data to export",
        life: 3000,
      });
      return;
    }

    const headers = exportColumns.map((col) => `"${col.title}"`).join(",");
    const rows = data.map((employee) =>
      exportColumns
        .map((col) => {
          const value = employee[col.dataKey] || "";
          return `"${String(value).replace(/"/g, '""')}"`;
        })
        .join(",")
    );
    const csvContent = [headers, ...rows].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    saveAs(blob, getExportFilename("csv"));
    toast.current.show({
      severity: "success",
      summary: "Export Successful",
      detail: "Data exported as CSV",
      life: 3000,
    });
  };

  const exportExcel = () => {
    import("xlsx").then((xlsx) => {
      const worksheet = xlsx.utils.json_to_sheet(
        employees.map((employee) => {
          let flatEmployee = {};
          exportColumns.forEach(
            (col) => (flatEmployee[col.title] = employee[col.dataKey] || "")
          );
          return flatEmployee;
        })
      );
      const workbook = { Sheets: { data: worksheet }, SheetNames: ["data"] };
      const excelBuffer = xlsx.write(workbook, {
        bookType: "xlsx",
        type: "array",
      });
      saveAs(
        new Blob([excelBuffer], { type: "application/octet-stream" }),
        getExportFilename("xlsx")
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
  const doc = new jsPDF();
   const EXPORT_COLUMNS = [
      { title: "Employee ID", dataKey: "employeeID" },
  { title: "First Name", dataKey: "firstName" },
  { title: "Last Name", dataKey: "lastName" },
  { title: "Designation", dataKey: "designation" },
  { title: "Official Email", dataKey: "email1" },
  { title: "Company", dataKey: "company" },
 { title: "Status", dataKey: "empStatus" },
   ] 
     
    autoTable(doc, {
      head: [EXPORT_COLUMNS.map((col) => col.title)],
      body: employees.map((row) =>
        EXPORT_COLUMNS.map((col) => row[col.dataKey] || "")
      ),
    });
    doc.save(getExportFilename("pdf"));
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
      employeeID: { value: null, matchMode: FilterMatchMode.CONTAINS },
      firstName: { value: null, matchMode: FilterMatchMode.CONTAINS },
      lastName: { value: null, matchMode: FilterMatchMode.CONTAINS },
      designation: { value: null, matchMode: FilterMatchMode.CONTAINS },
      department: { value: null, matchMode: FilterMatchMode.CONTAINS },
      empStatus: { value: null, matchMode: FilterMatchMode.EQUALS },
      email1: { value: null, matchMode: FilterMatchMode.CONTAINS },
      email2: { value: null, matchMode: FilterMatchMode.CONTAINS },
      mobileNumber: { value: null, matchMode: FilterMatchMode.CONTAINS },
      phoneNumber: { value: null, matchMode: FilterMatchMode.CONTAINS },
      address: { value: null, matchMode: FilterMatchMode.CONTAINS },
      company: { value: null, matchMode: FilterMatchMode.CONTAINS },
      category: { value: null, matchMode: FilterMatchMode.CONTAINS },
      archive: { value: null, matchMode: FilterMatchMode.EQUALS },
      createdAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
      createdBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
      updatedBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
      updatedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
      loginEnabled: { value: null, matchMode: FilterMatchMode.EQUALS },
    });
    setGlobalFilter("");
  };

  const loginEnabledBodyTemplate = (rowData) => (
    <span
      className={`p-tag p-tag-${rowData.loginEnabled ? "success" : "danger"}`}
    >
      {rowData.loginEnabled ? "Yes" : "No"}
    </span>
  );

  const leftToolbarTemplate = () => {
    const isDeleteDisabled =
      selectedRows?.some((row) => row.loginEnabled) || !selectedRows?.length;

    return (
      <div className="flex align-items-center gap-2">
        {!selectedRows?.length ? (
          hasCreateEmployee && (
            <ActionButton
              label="Add Employee"
              icon="pi pi-plus"
              onClick={handleAddEmployee}
              className="p-button-primary"
              style={{ padding: "0.5rem", border: "none" }}
              tooltip="Add a new employee"
              tooltipOptions={{ position: "bottom" }}
            />
          )
        ) : (
          <Button
            label={`${selectedRows.length} Selected`}
            className="p-button-info"
            style={{ padding: "0.5rem", backgroundColor: "#2196F3" }}
            tooltip={`${selectedRows.length} employees selected`}
            tooltipOptions={{ position: "bottom" }}
          />
        )}

        {selectedRows?.length > 0 && (
          <div className="flex align-items-center gap-2">
            {hasEditEmployee && (
              <Button
                icon="pi pi-pencil"
                severity="info"
                style={{
                  background: selectedRows.length > 1 ? "#adb5bd" : "#2196f3",
                  border: "none",
                  padding: "0.5rem",
                  cursor: selectedRows.length > 1 ? "not-allowed" : "pointer",
                }}
                disabled={selectedRows.length > 1}
                onClick={() => handleEditEmployee(selectedRows[0])}
                tooltip="Edit selected employee"
                tooltipOptions={{ position: "bottom" }}
              />
            )}
            {hasViewEmployees && (
              <Button
                icon="pi pi-eye"
                severity="help"
                style={{
                  background: selectedRows.length > 1 ? "#adb5bd" : "#2196f3",
                  border: "none",
                  padding: "0.5rem",
                  cursor: selectedRows.length > 1 ? "not-allowed" : "pointer",
                }}
                disabled={selectedRows.length > 1}
                onClick={() => handleViewEmployee(selectedRows[0])}
                tooltip="View selected employee details"
                tooltipOptions={{ position: "bottom" }}
              />
            )}
            {hasDeleteEmployee && (
              <Button
                icon="pi pi-trash"
                severity="danger"
                style={{
                  background: isDeleteDisabled ? "#adb5bd" : "#ef4444",
                  border: "none",
                  padding: "0.5rem",
                  cursor: isDeleteDisabled ? "not-allowed" : "pointer",
                }}
                disabled={isDeleteDisabled}
                onClick={() => handleDeleteEmployees(selectedRows)}
                tooltip={
                  isDeleteDisabled
                    ? "Cannot delete user with login access"
                    : "Delete selected employee(s)"
                }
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
                  console.log("Updated visibleColumns:", updatedColumns);
                  setVisibleColumns(updatedColumns);
                }}
                placeholder="Show/Hide Columns"
                display="chip"
                tooltip="Customize Visible Columns"
                style={{ width: "100%", maxWidth: "20rem" }}
                className="w-full sm:w-auto"
              />
      </div>
    );
  };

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
        icon="pi pi-file"
        tooltip="Export CSV"
        tooltipOptions={{ position: "bottom" }}
        onClick={() => exportCSV(false)}
      />
      <Button
        icon="pi pi-file-excel"
        tooltip="Export Excel"
        tooltipOptions={{ position: "bottom" }}
        severity="success"
        onClick={exportExcel}
      />
      <Button
        icon="pi pi-file-pdf"
        tooltip="Export PDF"
        tooltipOptions={{ position: "bottom" }}
        severity="warning"
        onClick={exportPdf}
      />
    </div>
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

  const statusBodyTemplate = (rowData) => {
    const statusColorMap = {
      Active: "success",
      Inactive: "secondary",
      Terminated: "danger",
    };

    return (
      <span
        className={`p-tag p-tag-${statusColorMap[rowData.empStatus] || "info"}`}
      >
        {rowData.empStatus}
      </span>
    );
  };

  const statusFilterTemplate = (options) => (
    <Dropdown
      value={options.value}
      options={empStatusOptions}
      onChange={(e) => options.filterApplyCallback(e.value)}
      className="p-column-filter"
      showFilterMatchModes={false}
      style={{ width: "60px" }}
      //showClear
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
          options.filterApplyCallback(filterValue);
        }}
        selectionMode="range"
        readOnlyInput
        className="p-column-filter"
        showIcon
        showButtonBar
        hideOnRangeSelection
        showFilterMatchModes={false}
      />
    );
  };

  if (!hasViewEmployees) {
    return (
      <div className="employee-content">
        <h3>Employee Management</h3>
        <p>You do not have permission to view employees.</p>
      </div>
    );
  }

  return (
    <div className="employee-content">
      <h3 style={{ margin: "0 0 1rem 0" }}>Employee Management</h3>
      <Toast ref={toast} />
      {(hasViewEmployees || hasEditEmployee || hasDeleteEmployee) && (
        <ContextMenu
          model={contextMenuItems}
          ref={cm}
          onHide={() => setSelectedRows([])}
        />
      )}
      <Toolbar
        className="mb-2"
        left={leftToolbarTemplate}
        right={rightToolbarTemplate}
        style={{ fontSize: "12px" }}
      />
      {loading ? (
        <Loading />
      ) : (
        <DataTable
          ref={dt}
          value={employees}
          paginator
          rows={10}
          rowsPerPageOptions={[5, 10, 25, 50]}
          totalRecords={employees.length}
          scrollable
          scrollHeight={scrollHeight}
          responsiveLayout="scroll"
          size="small"
          stripedRows
          tableStyle={{ minWidth: "max-content" }}
          filterDisplay="row"
          tableLayout="fixed"
          reorderableColumns
          removableSort
          sortMode="multiple"
          multiSortMeta={multiSortMeta}
          onSort={(e) => setMultiSortMeta(e.multiSortMeta)}
          selectionMode="checkbox"
          selection={selectedRows}
          onSelectionChange={(e) => setSelectedRows(e.value)}
          dataKey="employeeID"
          filters={filters}
          onFilter={(e) => setFilters(e.filters)}
          globalFilterFields={[
            "employeeID",
            "firstName",
            "lastName",
            "officialEmail",
            "designation",
            "empStatus",
            "department",
          ]}
          emptyMessage="No employees found."
          contextMenu={cm}
          onContextMenu={(e) => {
            if (
              e.originalEvent.target.nodeName !== "INPUT" &&
              (hasViewEmployees || hasEditEmployee || hasDeleteEmployee)
            ) {
              e.originalEvent.preventDefault();
              cm.current.show(e.originalEvent);
            }
          }}
          onContextMenuSelectionChange={(e) => setSelectedRows([e.value])}
        >
          <Column selectionMode="multiple" headerStyle={{ width: "3rem" }} />
          {visibleColumns.map((col) => (
            <Column
              key={col.field}
              field={col.field}
              header={col.header}
              sortable
              filter
              showFilterMenu={
                col.field !== "empStatus" &&
                col.field !== "createdAt" &&
                col.field !== "updatedAt"
              }
              body={
                col.field === "empStatus"
                  ? statusBodyTemplate
                  :["createdAt", "updatedAt"].includes(
                      col.field
                    )
                  ? dateBodyTemplate
                  : col.field === "loginEnabled"
                  ? loginEnabledBodyTemplate
                  : undefined
              }
              filterElement={
                col.field === "empStatus"
                  ? statusFilterTemplate
                  : col.field === "createdAt" || col.field === "updatedAt"
                  ? dateFilterTemplate
                  : undefined
              }
              style={{ whiteSpace: "nowrap", width: col.width }}
            />
          ))}
        </DataTable>
      )}
      <EmployeeFormModal
        visible={modalVisible}
        mode={modalMode}
        formData={formData}
        employeeData={employees}
        setFormData={setFormData}
        setModalMode={setModalMode}
        onHide={() => {
          setModalVisible(false);
          setSelectedRows([]);
        }}
        onSubmit={(data) => {
          if (modalMode === "add") {
            confirmAdd(data);
          } else if (modalMode === "edit") {
            handleSubmitEmployee(data);
          }
        }}
        modalLoading={modalLoading}
        setModalLoading={setModalLoading}
      />
      {hasDeleteEmployee && (
        <DeleteConfirmationModal
          visible={deleteModalVisible}
          onHide={() => {
            setDeleteModalVisible(false);
            setSelectedRows([]);
          }}
          onConfirm={confirmDelete}
          message={`Are you sure you want to delete ${rowsToDelete.length} employee(s)?`}
        />
      )}
    </div>
  );
};

export default Employee;