import React, { useState, useRef, useContext, useEffect } from "react";
import { useSelector } from "react-redux";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";

import { ContextMenu } from "primereact/contextmenu";
import { Toast } from "primereact/toast";
import { saveAs } from 'file-saver';


import { FilterMatchMode } from "primereact/api";
import { Toolbar } from "primereact/toolbar";
import { MultiSelect } from "primereact/multiselect";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { LayoutContext } from "../../context/LayoutContext";
import jsPDF from "jspdf";
// import autoTable from "jspdf-autotable";

import { createProjectTask } from "../../Services/Api_Services";
import "./project.css";
import autoTable from "jspdf-autotable";
import { Link } from "react-router-dom";
import clientData from "../../assets/dummyData/client_dummy_data.json";
import contactData from "../../assets/dummyData/contact_dummy_data.json";
import ProjectFormModal from "../../Components/modal/project/projectModal";
import ProjectMemberModal from "../../Components/modal/ProjectOverview/ProjectMemberModal";
import ProjectTaskFormModal from "../../Components/modal/ProjectOverview/ProjectTaskFormModal";
import DeleteConfirmationModal from "../../Components/modal/deleteModal";
import ActionButton from "../../Components/button";
import { getProjectsTable, deleteProject,getProjectTaskAssignments } from "../../Services/Api_Services";
import Loading from "../../Components/Loading";

// Placeholder API functions (replace with actual implementations)
const addProjectMember = async (accessToken, projectId, memberData) => {
  // Simulate API call to add member
  console.log("Adding member to project", projectId, memberData);
  // Replace with actual API call
  // Example: return await apiService.addProjectMember(accessToken, projectId, memberData);
  return { success: true };
};

const addProjectTask = async (accessToken, projectId, taskData) => {
  // Simulate API call to add task
  console.log("Adding task to project", projectId, taskData);
  // Replace with actual API call
  // Example: return await apiService.addProjectTask(accessToken, projectId, taskData);
  return { success: true };
};

// Constants for export columns
const EXPORT_COLUMNS = [
  { title: "Project ID", dataKey: "displayID" },
  { title: "Name", dataKey: "name" },
  { title: "Client", dataKey: "clientName" },
  { title: "Contact", dataKey: "contactName" },
  { title: "Start Date", dataKey: "startDate" },
  { title: "End Date", dataKey: "endDate" },
  { title: "Created By", dataKey: "createdByName" },
  { title: "Created On", dataKey: "createdOn" },
  { title: "Updated By", dataKey: "updatedByName" },
  { title: "Updated On", dataKey: "updatedAt" },
  { title: "Status", dataKey: "status" },
];

// All table columns
const ALL_COLUMNS = [
  { field: "displayID", header: "Project ID", width: "120px" },
  { field: "name", header: "Project Name", width: "150px" },
  { field: "clientName", header: "Client", width: "150px" },
  { field: "status", header: "Status", width: "100px" },
  { field: "contactName", header: "Contact", width: "150px" },
  { field: "startDate", header: "Start Date", width: "100px" },
  { field: "endDate", header: "End Date", width: "100px" },
  { field: "createdByName", header: "Created By", width: "100px" },
  { field: "createdOn", header: "Created On", width: "120px" },
  { field: "updatedByName", header: "Updated By", width: "100px" },
  { field: "updatedAt", header: "Updated On", width: "120px" },
];

// Status options for filtering
const STATUS_OPTIONS = [
  { label: "Active", value: "Active" },
  { label: "In Progress", value: "In Progress" },
  { label: "Pending", value: "Pending" },
  { label: "Completed", value: "Completed" },
  { label: "Archived", value: "Archived" },
];

// Privilege codes
const PRIVILEGES = {
  FULL_ACCESS: "036",
  ADD_PROJECTS: "017",
  VIEW_PROJECTS: "018",
  EDIT_PROJECTS: "019",
  DELETE_PROJECTS: "020",
  ADD_MEMBERS: "021",
  EDIT_MEMBERS: "022",
  VIEW_MEMBERS: "023",
  DELETE_MEMBERS: "024",
  CREATE_TASK: "029",
  UPDATE_TASK: "030",
  VIEW_TASK: "033",
};

const Projects = () => {
  // State
  const [projects, setProjects] = useState([]);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(10);
  const [selectedRows, setSelectedRows] = useState(null);
  const [globalFilter, setGlobalFilter] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [memberModalVisible, setMemberModalVisible] = useState(false);
  const [taskModalVisible, setTaskModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [formData, setFormData] = useState({
    projectName: "",
    clientName: "",
    contactName: "",
    startDate: null,
    endDate: null,
    createdByName: "",
    status: "Active",
  });
const [memberFormData, setMemberFormData] = useState({
  userIds: [],
  usernames: [],
  role: "",
  status: "pending",
  assignmentId: "",
});
  const [taskFormData, setTaskFormData] = useState({
    taskID: "",
    displayID: "",
    taskName: "",
    assignedTo: "",
    status: "Pending",
  });
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectsData, setProjectsData] = useState([]);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [rowsToDelete, setRowsToDelete] = useState([]);
  const [visibleColumns, setVisibleColumns] = useState(ALL_COLUMNS);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
    projectID: { value: null, matchMode: FilterMatchMode.CONTAINS },
    displayID: { value: null, matchMode: FilterMatchMode.CONTAINS },
    name: { value: null, matchMode: FilterMatchMode.CONTAINS },
    clientName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    contactName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    startDate: { value: null, matchMode: FilterMatchMode.BETWEEN },
    endDate: { value: null, matchMode: FilterMatchMode.BETWEEN },
    createdByName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    createdOn: { value: null, matchMode: FilterMatchMode.BETWEEN },
    updatedByName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    updatedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
    status: { value: null, matchMode: FilterMatchMode.EQUALS },
  });
  const [multiSortMeta, setMultiSortMeta] = useState([]);
  // Refs and context
  const toast = useRef(null);
  const dt = useRef(null);
  const cm = useRef(null);
  const { navbarHeight } = useContext(LayoutContext);
  const scrollHeight = `calc(100vh - ${navbarHeight + (255 - navbarHeight)}px)`;

  // Redux selectors
  const accessToken = useSelector((state) => state.auth.accessToken);
  const privileges = useSelector((state) => state.auth.privileges || []);

  // Permission checks
  const hasFullAccess = privileges.includes(PRIVILEGES.FULL_ACCESS);
  const hasAddProjects = hasFullAccess || privileges.includes(PRIVILEGES.ADD_PROJECTS);
  const hasViewProjects = hasFullAccess || privileges.includes(PRIVILEGES.VIEW_PROJECTS);
  const hasEditProjects = hasFullAccess || privileges.includes(PRIVILEGES.EDIT_PROJECTS);
  const hasDeleteProjects = hasFullAccess || privileges.includes(PRIVILEGES.DELETE_PROJECTS);
  const hasAddMembers = hasFullAccess || privileges.includes(PRIVILEGES.ADD_MEMBERS);
  const hasCreateTask = hasFullAccess || privileges.includes(PRIVILEGES.CREATE_TASK);

  const [employees, setEmployees] = useState([]);
  

  // Fetch projects from API
  const refetchProjects = async () => {
    if (!hasViewProjects) {
      console.warn("Permission denied: Not allowed to view projects.");
      return;
    }
    setLoading(true);
    try {
      const data = await getProjectsTable(accessToken);
      setProjectsData(data.projects || []);
    } catch (error) {
      setLoading(false);
      console.error("Failed to fetch projects:", error.message);
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: "Failed to load projects",
        life: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch projects on mount
  useEffect(() => {
    refetchProjects();
  }, [accessToken, hasViewProjects]);

  // Enrich project data with client and contact names
  useEffect(() => {
    const enriched = projectsData.map((project) => {
      const client = clientData.find((c) => c.clientID === project.clientID);
      const contact = contactData.find(
        (c) => c.contactID === project.contactID
      );
      return {
        ...project,
        displayID: project.displayID,
        name: project.projectName || "",
        createdOn: project.createdAt || "",
        updatedAt: project.updatedAt || "",
        updatedBy: project.updatedBy || "Unknown",
        clientName:
          client?.clientName || project.clientName || "Unknown Client",
        contactName:
          contact?.contactName || project.contactName || "Unknown Contact",
      };
    });
    setProjects(enriched);
  }, [projectsData]);

  // Context menu items
  const contextMenuItems = [
    ...(hasViewProjects
      ? [
          {
            label: "View",
            icon: "pi pi-eye",
            command: () => {
              setFormData({
                ...selectedProject,
                projectName:
                  selectedProject.projectName || selectedProject.name,
                clientID: selectedProject.clientID,
                contactID: selectedProject.contactID,
              });
              setModalMode("view");
              setModalVisible(true);
            },
          },
        ]
      : []),
    ...(hasEditProjects
      ? [
          {
            label: "Edit",
            icon: "pi pi-pencil",
            command: () => {
              setModalMode("edit");
              setFormData({
                ...selectedProject,
                projectName:
                  selectedProject.projectName || selectedProject.name,
                clientID: selectedProject.clientID,
                contactID: selectedProject.contactID,
              });
              setModalVisible(true);
            },
          },
        ]
      : []),
    ...(hasDeleteProjects
      ? [
          {
            label: "Delete",
            icon: "pi pi-trash",
            command: () => {
              setRowsToDelete([selectedProject]);
              setDeleteModalVisible(true);
            },
          },
        ]
      : []),
    ...(hasAddMembers
      ? [
          {
  label: "Add Member",
  icon: "pi pi-user-plus",
  command: () => {
    setMemberFormData({
      userIds: [],
      usernames: [],
      role: "",
      status: "pending",
      assignmentId: "",
    });
    setModalMode("add");
    setMemberModalVisible(true);
  },
}
        ]
      : []),
    ...(hasCreateTask
      ? [
          {
            label: "Add Task",
            icon: "pi pi-plus-circle",
            command: () => {
              setTaskFormData({
                taskID: "",
                displayID: "",
                taskName: "",
                assignedTo: "",
                status: "Pending",
              });
              setModalMode("add");
              setTaskModalVisible(true);
            },
          },
        ]
      : []),
  ];

  // Status template
  const statusBodyTemplate = (rowData) => {
    const statusColorMap = {
      Active: "success",
      "In Progress": "info",
      Pending: "warning",
      Completed: "primary",
      Archived: "help",
    };
    return (
      <span
        className={`p-tag p-tag-${statusColorMap[rowData.status] || "default"}`}
      >
        {rowData.status}
      </span>
    );
  };

  // Date template
  const dateBodyTemplate = (rowData, options) => {
    if (!rowData[options.field]) return "";
    const date = new Date(rowData[options.field]);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Filter templates
  const statusFilterTemplate = (options) => (
    <Dropdown
      value={options.value}
      options={STATUS_OPTIONS}
      onChange={(e) =>
        options.filterApplyCallback(e.value, FilterMatchMode.EQUALS)
      }
      className="p-column-filter"
      //showClear
      style={{ width: "70px" }}
    />
  );

  const formatDateToString = (date) => {
    if (!date) return null;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0"); // getMonth() is 0-based
    const day = String(date.getDate()).padStart(2, "0");
    return `${month}-${day}-${year}`; // Returns YYYY-MM-DD in local time zone
  };

  const parseStringToDate = (dateString) => {
    if (!dateString) return null;
    // Split YYYY-MM-DD and create a Date object in local time zone
    const [month, day, year] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day); // month is 0-based in Date constructor
  };

  const dateFilterTemplate = (options) => {
    // Convert string-based filter value to Date objects for Calendar
    const calendarValue = options.value
      ? options.value.map(parseStringToDate).filter(Boolean)
      : null;

    return (
      <Calendar
        value={calendarValue}
        onChange={(e) => {
          // Pass Date objects directly, but format to strings for filter
          const filterValue = e.value
            ? e.value.map(formatDateToString).filter(Boolean)
            : null;
          console.log("Selected filter value:", filterValue); // Debug log
          options.filterApplyCallback(filterValue);
        }}
        selectionMode="range"
        readOnlyInput
        className="p-column-filter"
        showIcon
        showButtonBar
        hideOnRangeSelection
        showFilterMatchModes={false}
        style={{ width: "90px" }}
      />
    );
  };

  const textEditor = (options) => (
    <InputText
      type="text"
      value={options.value}
      onChange={(e) => options.editorCallback(e.target.value)}
      className="p-inputtext-sm"
      autoFocus
    />
  );

  // Export functions
  // const exportCSV = (selectionOnly) => {
  //   dt.current.exportCSV({ selectionOnly });
  //   toast.current.show({
  //     severity: "success",
  //     summary: "Export Successful",
  //     detail: "Data exported as CSV",
  //     life: 3000,
  //   });
  // };

  // const exportExcel = () => {
  //   import("xlsx").then((xlsx) => {
  //     const worksheet = xlsx.utils.json_to_sheet(
  //       projects.map((project) => {
  //         let flatProject = {};
  //         EXPORT_COLUMNS.forEach(
  //           (col) => (flatProject[col.title] = project[col.dataKey] || "")
  //         );
  //         return flatProject;
  //       })
  //     );
  //     const workbook = { Sheets: { data: worksheet }, SheetNames: ["data"] };
  //     const excelBuffer = xlsx.write(workbook, {
  //       bookType: "xlsx",
  //       type: "array",
  //     });
  //     import("file-saver").then((module) => {
  //       const saveAs = module.default; // Use default export for saveAs
  //       saveAs(
  //         new Blob([excelBuffer], { type: "application/octet-stream" }),
  //         "projects.xlsx"
  //       );
  //     });
  //     toast.current.show({
  //       severity: "success",
  //       summary: "Export Successful",
  //       detail: "Data exported as Excel",
  //       life: 3000,
  //     });
  //   });
  // };

  // const exportPdf = () => {
  //   const doc = new jsPDF();
  //   const exportcolumnsPdf = [
  //     { title: "Project ID", dataKey: "displayID" },
  //     { title: "Name", dataKey: "name" },
  //     { title: "Client", dataKey: "clientName" },
  //     { title: "Contact", dataKey: "contactName" },
  //     { title: "Start Date", dataKey: "startDate" },
  //     { title: "End Date", dataKey: "endDate" },
  //     { title: "Created By", dataKey: "createdByName" },
  //   ];
  //   autoTable(doc, {
  //     head: [exportcolumnsPdf.map((col) => col.title)],
  //     body: projects.map((row) =>
  //       exportcolumnsPdf.map((col) => row[col.dataKey])
  //     ),
  //   });
  //   doc.save("projects.pdf");
  //   toast.current.show({
  //     severity: "success",
  //     summary: "Export Successful",
  //     detail: "Data exported as PDF",
  //     life: 3000,
  //   });
  // };


  // Helper function to generate filename with date
  const getExportFilename = (extension) => {
    const today = new Date(); // Provided current date
    const day = String(today.getDate()).padStart(2, '0');
    const month = today.toLocaleString('en-US', { month: 'short' });
    const year = today.getFullYear();
    return `projects_${month}-${day}-${year}.${extension}`;
  };

 // Modified exportCSV function
  const exportCSV = (selectionOnly) => {
    const data = selectionOnly ? selectedRows : projects;
    if (!data || data.length === 0) {
      toast.current.show({
        severity: "warn",
        summary: "No Data",
        detail: "No data to export",
        life: 3000,
      });
      return;
    }

    // Generate CSV content manually
    const headers = EXPORT_COLUMNS.map(col => `"${col.title}"`).join(",");
    const rows = data.map(project =>
      EXPORT_COLUMNS.map(col => {
        const value = project[col.dataKey] || "";
        return `"${String(value).replace(/"/g, '""')}"`; // Escape quotes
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

  // Modified exportExcel function
  const exportExcel = () => {
    import("xlsx").then((xlsx) => {
      const worksheet = xlsx.utils.json_to_sheet(
        projects.map((project) => {
          let flatProject = {};
          EXPORT_COLUMNS.forEach(
            (col) => (flatProject[col.title] = project[col.dataKey] || "")
          );
          return flatProject;
        })
      );
      const workbook = { Sheets: { data: worksheet }, SheetNames: ["data"] };
      const excelBuffer = xlsx.write(workbook, {
        bookType: "xlsx",
        type: "array",
      });
      import("file-saver").then((module) => {
        const saveAs = module.default;
        saveAs(
          new Blob([excelBuffer], { type: "application/octet-stream" }),
          getExportFilename('xlsx') // Updated filename
        );
      });
      toast.current.show({
        severity: "success",
        summary: "Export Successful",
        detail: "Data exported as Excel",
        life: 3000,
      });
    });
  };

  // Modified exportPdf function
  const exportPdf = () => {
    const doc = new jsPDF();
    const exportcolumnsPdf = [
      { title: "Project ID", dataKey: "displayID" },
      { title: "Name", dataKey: "name" },
      { title: "Client", dataKey: "clientName" },
      { title: "Contact", dataKey: "contactName" },
      { title: "Start Date", dataKey: "startDate" },
      { title: "End Date", dataKey: "endDate" },
      { title: "Created By", dataKey: "createdByName" },
    ];
    autoTable(doc, {
      head: [exportcolumnsPdf.map((col) => col.title)],
      body: projects.map((row) =>
        exportcolumnsPdf.map((col) => row[col.dataKey])
      ),
    });
    doc.save(getExportFilename('pdf')); // Updated filename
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
      projectID: { value: null, matchMode: FilterMatchMode.CONTAINS },
      displayID: { value: null, matchMode: FilterMatchMode.CONTAINS },
      name: { value: null, matchMode: FilterMatchMode.CONTAINS },
      clientName: { value: null, matchMode: FilterMatchMode.CONTAINS },
      contactName: { value: null, matchMode: FilterMatchMode.CONTAINS },
      startDate: { value: null, matchMode: FilterMatchMode.BETWEEN },
      endDate: { value: null, matchMode: FilterMatchMode.BETWEEN },
      createdByName: { value: null, matchMode: FilterMatchMode.CONTAINS },
      createdOn: { value: null, matchMode: FilterMatchMode.BETWEEN },
      updatedByName: { value: null, matchMode: FilterMatchMode.CONTAINS },
      updatedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
      status: { value: null, matchMode: FilterMatchMode.EQUALS },
    });
    setGlobalFilter("");
  };

  // Toolbar templates
  const leftToolbarTemplate = () => (
    <div className="flex align-items-center gap-2">
      {!selectedRows?.length ? (
        hasAddProjects && (
          <Button
            label="Add Project"
            icon="pi pi-plus"
            tooltip="Add Project"
            tooltipOptions={{ position: "bottom" }}
            onClick={() => {
              setModalMode("add");
              setFormData({
                projectName: "",
                clientName: "",
                contactName: "",
                startDate: null,
                endDate: null,
                createdByName: "",
                status: "Active",
              });
              setModalVisible(true);
            }}
            style={{ padding: "0.5rem" }}
          />
        )
      ) : (
        <ActionButton
          label={`${selectedRows.length} Selected`}
          tooltipOptions={{ position: "bottom" }}
        />
      )}
      {selectedRows?.length > 0 && (
        <div className="flex align-items-center gap-2">
          {hasEditProjects && (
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
                setFormData({ ...selected, projectName: selected.name });
                setModalVisible(true);
              }}
              tooltip="Edit Project"
              tooltipOptions={{ position: "bottom" }}
            />
          )}
          {hasViewProjects && (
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
                setFormData({ ...selected, projectName: selected.name });
                setModalVisible(true);
              }}
              tooltip="View Project"
              tooltipOptions={{ position: "bottom" }}
            />
          )}
          {hasAddMembers && (
            <Button
              icon="pi pi-user-plus"
              severity="success"
              style={{
                background: selectedRows.length > 1 ? "#adb5bd" : "#22C55E",
                border: "none",
                padding: "0.5rem",
                cursor: selectedRows.length > 1 ? "not-allowed" : "pointer",
              }}
              disabled={selectedRows.length > 1}
              onClick={() => {
                const selected = selectedRows[0];
                setModalMode("add");
                setMemberFormData({
                  userId: "",
                  username: "",
                  displayId: "",
                  email: "",
                  role: "",
                  status: "pending",
                  assignmentId: "",
                });
                setMemberModalVisible(true);
              }}
              tooltip="Add Member"
              tooltipOptions={{ position: "bottom" }}
            />
          )}
          {hasCreateTask && (
            <Button
              icon="pi pi-plus-circle"
              severity="warning"
              style={{
                background: selectedRows.length > 1 ? "#adb5bd" : "#F59E0B",
                border: "none",
                padding: "0.5rem",
                cursor: selectedRows.length > 1 ? "not-allowed" : "pointer",
              }}
              disabled={selectedRows.length > 1}
              onClick={async () => {
  const selected = selectedRows[0];
  setModalMode("add");
  setTaskFormData({
    taskID: "",
    displayID: "",
    taskName: "",
    assignedTo: "",
    status: "Pending",
  });
  setTaskModalVisible(true);

  try {
    const response = await getProjectTaskAssignments(accessToken, selected.projectID, "task_assign");
    const userList = response.data.members
      .filter((user) => user.role !== "Contact")
      .map((user) => ({
        label: user.username,
        value: user.userID,
      }));
    setEmployees(userList);
  } catch (error) {
    console.error("Fetch Users Error:", error.message);
    toast.current.show({
      severity: "error",
      summary: "Error",
      detail: "Failed to fetch users in project",
      life: 6000,
    });
  }

}}

              tooltip="Add Task"
              tooltipOptions={{ position: "bottom" }}
            />
          )}
          {hasDeleteProjects && (
            <Button
              icon="pi pi-trash"
              severity="danger"
              style={{
                background: "#ef4444",
                border: "none",
                padding: "0.5rem",
              }}
              onClick={() => {
                setRowsToDelete(selectedRows);
                setDeleteModalVisible(true);
              }}
              tooltip="Delete Project"
              tooltipOptions={{ position: "bottom" }}
            />
          )}
        </div>
      )}
      <MultiSelect
        value={visibleColumns}
        options={ALL_COLUMNS}
        optionLabel="header"
        onChange={(e) => {
          const ordered = ALL_COLUMNS.filter((col) =>
            e.value.some((selected) => selected.field === col.field)
          );
          setVisibleColumns(ordered);
        }}
        placeholder="Show/Hide Columns"
        display="chip"
        tooltip="Show/Hide Columns"
        style={{ maxWidth: "15rem", whiteSpace: "nowrap" }}
        className="project-multiselect"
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

  // Handle permission denied
  if (!hasViewProjects) {
    return (
      <div className="client-content">
        <h3>Project Management</h3>
        <p>You do not have permission to view projects.</p>
      </div>
    );
  }

  return (
    <div className="client-content">
      <h3 style={{ margin: "0 0 1rem 0" }}>Project Management</h3>
      <Toast ref={toast} />
      {(hasViewProjects || hasEditProjects || hasDeleteProjects || hasAddMembers || hasCreateTask) && (
        <ContextMenu
          model={contextMenuItems}
          ref={cm}
          onHide={() => setSelectedProject(null)}
        />
      )}
      <Toolbar
        left={leftToolbarTemplate}
        right={rightToolbarTemplate}
        className="mb-0"
        style={{ fontSize: "12px" }}
      />
      {loading ? (
        <Loading />
      ) : (
        <DataTable
          ref={dt}
          value={projects}
          paginator
          rows={rows}
          first={first}
          onPage={(e) => {
            setFirst(e.first);
            setRows(e.rows);
          }}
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
          dataKey="projectID"
          multiSortMeta={multiSortMeta}
          onSort={(e) => setMultiSortMeta(e.multiSortMeta)}
          filters={filters}
          onFilter={(e) => setFilters(e.filters)}
          globalFilterFields={[
            "displayID",
            "name",
            "clientName",
            "contactName",
            "status",
            "createdByName",
            "updatedByName",
          ]}
          //emptyMessage="No projects found."
          rowHover
          stripedRows
          reorderableColumns
          resizableColumns
          columnResizeMode="expand"
          rowsPerPageOptions={[5, 10, 25, 50]}
          totalRecords={projects.length}
          tableStyle={{ minWidth: "max-content" }}
          contextMenuSelection={selectedProject}
          onContextMenuSelectionChange={(e) => setSelectedProject(e.value)}
          onContextMenu={(e) => {
            if (
              e.originalEvent.target.nodeName !== "INPUT" &&
              (hasViewProjects || hasEditProjects || hasDeleteProjects || hasAddMembers || hasCreateTask)
            ) {
              cm.current.show(e.originalEvent);
            }
          }}
        >
          <Column selectionMode="multiple" headerStyle={{ width: "3rem" }} />
          {visibleColumns.map((col) => (
            <Column
              key={col.field}
              field={col.field}
              header={col.header}
              sortable
              filter
              filterMatchMode="contains"
              editor={col.field !== "status" ? textEditor : undefined}
              body={
                col.field === "displayID"
                  ? (rowData) => (
                      <Link
                        to={`/project/${rowData.projectID}`}
                        style={{ textDecoration: "none", color: "#3b82f6" }}
                      >
                        {rowData.displayID}
                      </Link>
                    )
                  : col.field === "name"
                  ? (rowData) => (
                      <Link
                        to={`/project/${rowData.projectID}`}
                        style={{ textDecoration: "none", color: "#3b82f6" }}
                      >
                        {rowData.name}
                      </Link>
                    )
                  : ["startDate", "endDate", "createdOn", "updatedAt"].includes(
                      col.field
                    )
                  ? dateBodyTemplate
                  : col.field === "status"
                  ? statusBodyTemplate
                  : undefined
              }
              filterElement={
                col.field === "status"
                  ? statusFilterTemplate
                  : ["startDate", "endDate", "createdOn", "updatedAt"].includes(
                      col.field
                    )
                  ? dateFilterTemplate
                  : undefined
              }
              style={{ width: col.width }}
            />
          ))}
        </DataTable>
      )}
      <ProjectFormModal
        visible={modalVisible}
        mode={modalMode}
        setModalMode={setModalMode}
        formData={formData}
        setFormData={setFormData}
        showClientIDField={false}
        projectsData={projects}
        clientData={clientData}
        contactData={contactData}
        onHide={() => {
          setModalVisible(false);
          setSelectedRows([]);
        }}
        onSubmit={async () => await refetchProjects()}
        onDataUpdate={async () => await refetchProjects()}
      />
<ProjectMemberModal
  visible={memberModalVisible}
  mode={modalMode}
  setModalMode={setModalMode}
  formData={memberFormData}
  setFormData={setMemberFormData}
  projectid={selectedRows?.length === 1 ? selectedRows[0].projectID : null}
  onHide={() => {
    console.log("Hiding ProjectMemberModal");
    setMemberModalVisible(false);
    setSelectedRows([]);
  }}
  onSubmit={async (data) => {
    console.log("ProjectMemberModal onSubmit called with:", data);
    const projectId = selectedRows?.length === 1 ? selectedRows[0].projectID : null;
    if (!projectId) {
      console.log("No project selected");
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: "No project selected",
        life: 3000,
      });
      return;
    }
    try {
      await addProjectMember(accessToken, {
        projectID: projectId,
        assignments: data.assignments,
      });
      console.log("addProjectMember successful");
      setMemberModalVisible(false);
      setSelectedRows([]);
      toast.current.show({
        severity: "success",
        summary: "Success",
        detail: `Member${data.assignments.length > 1 ? "s" : ""} added successfully`,
        life: 3000,
      });
    } catch (error) {
      console.error("Error in ProjectMemberModal onSubmit:", error);
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: error.message || "Failed to add member(s)",
        life: 3000,
      });
    }
  }}
  accessToken={accessToken}
  privileges={privileges}
/>
      <ProjectTaskFormModal
        visible={taskModalVisible}
        mode={modalMode}
        setModalMode={setModalMode}
        formData={taskFormData}
        setFormData={setTaskFormData}
        onHide={() => {
          setTaskModalVisible(false);
          setSelectedRows([]);
        }}
onSubmit={async (data) => {
  const projectId = selectedRows?.length === 1 ? selectedRows[0].projectID : null;
  if (!projectId) {
    toast.current.show({
      severity: "error",
      summary: "Error",
      detail: "No project selected",
      life: 3000,
    });
    return;
  }
  try {
    // ✅ Use correct API function and payload
    await createProjectTask(accessToken, {
      taskName: data.taskName,
      projectID: projectId,
      assignedTo: data.assignedTo,
      status: data.status || "Pending",
    });

    setTaskModalVisible(false);
    setSelectedRows([]);
    toast.current.show({
      severity: "success",
      summary: "Success",
      detail: "Task added successfully",
      life: 3000,
    });

    await refetchProjects(); // Or fetch tasks if needed
  } catch (error) {
    toast.current.show({
      severity: "error",
      summary: "Error",
      detail: error.message || "Failed to add task",
      life: 3000,
    });
  }
}}

        employees={employees}
        projectID={selectedRows?.length === 1 ? selectedRows[0].projectID : null}
        accessToken={accessToken}
        privileges={privileges}
      />
      {hasDeleteProjects && (
        <DeleteConfirmationModal
          visible={deleteModalVisible}
          onHide={() => setDeleteModalVisible(false)}
          onConfirm={async () => {
            const projectIDs = rowsToDelete.map((p) => p.projectID);
            try {
              await deleteProject(accessToken, projectIDs);
              await refetchProjects();
              setSelectedRows(null);
              setDeleteModalVisible(false);
              toast.current.show({
                severity: "success",
                summary: "Deleted",
                detail: `${rowsToDelete.length} project(s) deleted.`,
                life: 3000,
              });
            } catch (error) {
              toast.current.show({
                severity: "error",
                summary: "Error",
                detail: error.message || "Failed to delete project(s)",
                life: 3000,
              });
            }
          }}
          message={`Are you sure you want to delete ${rowsToDelete.length} project(s)?`}
        />
      )}
    </div>
  );
};

export default Projects;