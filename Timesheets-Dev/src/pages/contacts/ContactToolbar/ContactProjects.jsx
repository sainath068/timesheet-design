import React, { useState, useRef, useContext, useEffect } from "react";
import { useSelector } from "react-redux";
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
import { LayoutContext } from "../../../context/LayoutContext";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Link } from "react-router-dom";
import ProjectFormModal from "../../../Components/modal/project/projectModal";
import DeleteConfirmationModal from "../../../Components/modal/deleteModal";
import clientData from "../../../assets/dummyData/client_dummy_data.json";
import contactData from "../../../assets/dummyData/contact_dummy_data.json";
import { getContactProjects,deleteProject } from "../../../Services/Api_Services";
import axios from "axios";
import "./ContactProjects.css";

// Privilege codes
const PRIVILEGES = {
  ADD_PROJECTS: "017",
  VIEW_PROJECTS: "018",
  EDIT_PROJECTS: "019",
  DELETE_PROJECTS: "020",
};



// Constants for export columns
const EXPORT_COLUMNS = [
  { title: "Project ID", dataKey: "projectdisplayID" },
  { title: "Name", dataKey: "projectName" },
  { title: "Client", dataKey: "clientName" },
  { title: "Start Date", dataKey: "startDate" },
  { title: "End Date", dataKey: "endDate" },
  { title: "Status", dataKey: "status" },
  { title: "Created By", dataKey: "createdBy" },
  // { title: "Designation", dataKey: "designation" },
];

// All table columns
const ALL_COLUMNS = [
  { field: "projectdisplayID", header: "Project ID", width: "120px" },
  { field: "projectName", header: "Project Name", width: "150px" },
  { field: "clientName", header: "Client", width: "150px" },
  { field: "startDate", header: "Start Date", width: "130px" },
  { field: "endDate", header: "End Date", width: "130px" },
  { field: "status", header: "Status", width: "100px" },
  { field: "createdBy", header: "Created By", width: "150px" },
  // { field: "designation", header: "Designation", width: "150px" },
];

// Status options for filtering
const STATUS_OPTIONS = [
  { label: "Active", value: "Active" },
  { label: "In Progress", value: "In Progress" },
  { label: "Pending", value: "Pending" },
  { label: "Completed", value: "Completed" },
  { label: "Archived", value: "Archived" },
];

// Designation options for dropdown
// const DESIGNATION_OPTIONS = [
//   { label: "Project Manager", value: "Project Manager" },
//   { label: "Technical Lead", value: "Technical Lead" },
//   { label: "Business Analyst", value: "Business Analyst" },
//   { label: "Developer", value: "Developer" },
//   { label: "QA Engineer", value: "QA Engineer" },
//   { label: "Point of Contact", value: "Point of Contact" },
//   { label: "CTO", value: "CTO" },
//   { label: "IT Director", value: "IT Director" },
//   { label: "Marketing Manager", value: "Marketing Manager" },
//   { label: "CEO", value: "CEO" },
//   { label: "HR Director", value: "HR Director" },
//   { label: "Senior Developer", value: "Senior Developer" },
//   { label: "Product Owner", value: "Product Owner" },
//   { label: "CFO", value: "CFO" },
//   { label: "Innovation Director", value: "Innovation Director" },
//   { label: "IT Manager", value: "IT Manager" },
//   { label: "Security Officer", value: "Security Officer" },
//   { label: "Project Coordinator", value: "Project Coordinator" },
//   { label: "VP of Operations", value: "VP of Operations" },
//   { label: "Research Director", value: "Research Director" },
// ];

const ContactProjects = ({ customerId }) => {

  console.log("customer id in contactprojects",customerId)
  // State
  const [projects, setProjects] = useState([]);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(5);
  const [selectedRows, setSelectedRows] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [rowsToDelete, setRowsToDelete] = useState([]);
  const [formData, setFormData] = useState({
    projectName: "",
    clientID: "",
    contactID: customerId || "",
    startDate: null,
    endDate: null,
    createdBy: "",
    status: "Active",
    designation: "",
  });
  const [visibleColumns, setVisibleColumns] = useState(ALL_COLUMNS);
  const [filters, setFilters] = useState({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
    projectdisplayID: { value: null, matchMode: FilterMatchMode.CONTAINS },
    projectName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    clientName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    startDate: { value: null, matchMode: FilterMatchMode.BETWEEN },
    endDate: { value: null, matchMode: FilterMatchMode.BETWEEN },
    status: { value: null, matchMode: FilterMatchMode.EQUALS },
    createdBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
    // designation: { value: null, matchMode: FilterMatchMode.EQUALS },
  });

  // Refs and context
  const toast = useRef(null);
  const dt = useRef(null);
  const cm = useRef(null);
  const { navbarHeight } = useContext(LayoutContext);
  const scrollHeight = `calc(100vh - ${navbarHeight + 140}px)`;

  // Redux selectors
  const { accessToken } = useSelector((state) => state.auth);
  const privileges = useSelector((state) => state.auth.privileges || []);

  // Permission checks
  const hasAddProjects = privileges.includes(PRIVILEGES.ADD_PROJECTS);
  const hasViewProjects = privileges.includes(PRIVILEGES.VIEW_PROJECTS);
  const hasEditProjects = privileges.includes(PRIVILEGES.EDIT_PROJECTS);
  const hasDeleteProjects = privileges.includes(PRIVILEGES.DELETE_PROJECTS);

  // Fetch projects
  const fetchProjects = async () => {
    if (!hasViewProjects) {
      console.warn("Permission denied: Not allowed to view projects.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (!customerId) {
        throw new Error("No contact ID provided.");
      }
      if (!accessToken) {
        throw new Error("No access token found. Please log in.");
      }

      const response = await getContactProjects(accessToken, customerId);
      const projectsData = response.data.projects || [];
      const enriched = projectsData.map((project) => {
        const client = clientData.find((c) => c.clientID === project.clientID);
        const contact = contactData.find(
          (c) => c.contactID === project.contactID
        );
        return {
          ...project,
          projectdisplayID: project.projectdisplayID || project.projectID || "",
          projectName: project.projectName || project.name || "",
          clientName:  project.clientName || "Unknown Client",
          contactName:  project.contactName || "Unknown Contact",
          contactID: project.contactID || customerId, // Ensure contactID is set
          // designation: project.designation || contact?.designation || "",
        };
      });
      setProjects(enriched);
    } catch (err) {
      console.error("Failed to fetch projects:", err);
      setError(err.message || "Failed to fetch projects.");
      toast.current.show({
        severity: "warn",
        summary: "API Error",
        detail: `Failed to fetch projects: ${err.message}`,
        life: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [customerId, accessToken, hasViewProjects]);

  // Context menu items
  const contextMenuItems = [
    ...(hasViewProjects
      ? [
          {
            label: "View",
            icon: "pi pi-eye",
            command: () => {
              setModalMode("view");
              setFormData({
                ...selectedProject,
                projectName:
                  selectedProject.projectName || selectedProject.name,
                clientID: selectedProject.clientID,
                contactID: selectedProject.contactID,
                // designation: selectedProject.designation,
              });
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
                contactName : selectedProject.contactname,
                // designation: selectedProject.designation,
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
  ];

  // Status template
  const statusBodyTemplate = (rowData) => {
    const statusColorMap = {
      Active: "success",
      "In Progress": "info",
      Pending: "warning",
      Completed: "primary",
      Archived: "secondary",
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
      onChange={(e) => options.filterApplyCallback(e.value)}
      className="p-column-filter"
      showClear
      style={{ width: "70px" }}
    />
  );

  // const designationFilterTemplate = (options) => (
  //   <Dropdown
  //     value={options.value}
  //     options={DESIGNATION_OPTIONS}
  //     onChange={(e) => options.filterApplyCallback(e.value)}
  //     className="p-column-filter"
  //     showClear
  //     style={{ width: "150px" }}
  //   />
  // );

  const dateFilterTemplate = (options) => (
    <Calendar
      value={options.value}
      onChange={(e) => options.filterApplyCallback(e.value)}
      selectionMode="range"
      readOnlyInput
      className="p-column-filter"
      showIcon
      showButtonBar
      style={{ width: "90px" }}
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

  // Export filename generator
  const getExportFilename = (extension) => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, "0");
    const month = today.toLocaleString('en-US', { month: 'short' });
    const year = today.getFullYear();
    return `contact_projects_${month}-${day}-${year}.${extension}`;
  };

  // Export functions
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

    const headers = EXPORT_COLUMNS.map((col) => `"${col.title}"`).join(",");
    const rows = data.map((project) =>
      EXPORT_COLUMNS.map((col) => {
        let value = project[col.dataKey] || "";
        if (["startDate", "endDate"].includes(col.dataKey) && value) {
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
      const data = projects;
      if (!data || data.length === 0) {
        toast.current.show({
          severity: "warn",
          summary: "No Data",
          detail: "No data to export",
          life: 3000,
        });
        return;
      }

      const worksheet = xlsx.utils.json_to_sheet(
        data.map((project) => {
          let flatProject = {};
          EXPORT_COLUMNS.forEach((col) => {
            let value = project[col.dataKey] || "";
            if (["startDate", "endDate"].includes(col.dataKey) && value) {
              const date = new Date(value);
              value = date.toLocaleDateString("en-US", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
              });
            }
            flatProject[col.title] = value;
          });
          return flatProject;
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
    const data = projects;
    if (!data || data.length === 0) {
      toast.current.show({
        severity: "warn",
        summary: "No Data",
        detail: "No data to export",
        life: 3000,
      });
      return;
    }

    const doc = new jsPDF();
    autoTable(doc, {
      head: [EXPORT_COLUMNS.map((col) => col.title)],
      body: data.map((row) =>
        EXPORT_COLUMNS.map((col) => {
          let value = row[col.dataKey] || "";
          if (["startDate", "endDate"].includes(col.dataKey) && value) {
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
    doc.save(getExportFilename("pdf"));
    toast.current.show({
      severity: "success",
      summary: "Export Successful",
      detail: "Data exported as PDF",
      life: 3000,
    });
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
                clientID: "",
                contactID: customerId || "",
                startDate: null,
                endDate: null,
                createdBy: "",
                status: "Active",
                designation: "",
              });
              setModalVisible(true);
            }}
            style={{ padding: "0.55rem" }}
          />
        )
      ) : (
        <Button
          label={`${selectedRows.length} Selected`}
          tooltipOptions={{ position: "bottom" }}
          style={{ padding: "0.7rem" }}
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
                setFormData({
                  ...selected,
                  projectName: selected.projectName || selected.name,
                   displayID : selected.projectdisplayID || selected.displayID,
                  contactName : selected.contactName || "",
                  // designation: selected.designation || "",
                });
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
                setFormData({
                  ...selected,
                  projectName: selected.projectName || selected.name,
                  // designation: selected.designation,
                   displayID : selected.projectdisplayID || selected.displayID,
                });
                setModalVisible(true);
              }}
              tooltip="View Project"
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
      className="contactProject"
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
      />
    </div>
  );

  const rightToolbarTemplate = () => (
    <div className="flex align-items-center gap-2">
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
      <div className="contact-projects-wrapper">
        <h3>Contact Projects</h3>
        <p>You do not have permission to view projects.</p>
      </div>
    );
  }

  return (
    <div className="contact-projects-wrapper">
      <Toast ref={toast} />
      {(hasViewProjects || hasEditProjects || hasDeleteProjects) && (
        <ContextMenu
          model={contextMenuItems}
          ref={cm}
          onHide={() => setSelectedProject(null)}
        />
      )}
      <Toolbar
        left={leftToolbarTemplate}
        right={rightToolbarTemplate}
        className="mb-2"
        style={{ fontSize: "12px" }}
      />
      {loading ? (
        <div>Loading...</div>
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
          filters={filters}
          onFilter={(e) => setFilters(e.filters)}
          globalFilterFields={["projectdisplayID", "projectName", "clientName", "status", "createdBy", "designation"]}
          emptyMessage="No projects found for this contact."
          rowHover
          stripedRows
          reorderableColumns
          resizableColumns
          rowsPerPageOptions={[5, 10, 25, 50]}
          columnResizeMode="expand"
          totalRecords={projects.length}
          tableStyle={{ minWidth: "max-content" }}
          editMode="cell"
          onCellEditComplete={(e) => {
            const updated = [...projects];
            updated[e.rowIndex][e.field] = e.newValue;
            setProjects(updated);
          }}
          contextMenuSelection={selectedProject}
          onContextMenuSelectionChange={(e) => setSelectedProject(e.value)}
          onContextMenu={(e) => {
            if (
              e.originalEvent.target.nodeName !== "INPUT" &&
              (hasViewProjects || hasEditProjects || hasDeleteProjects)
            ) {
              cm.current.show(e.originalEvent);
            }
          }}
        >
          <Column selectionMode="multiple" headerStyle={{ width: "3rem" }} />
          <Column
            field="projectdisplayID"
            header="Project ID"
            sortable
            filter
            filterPlaceholder="Search ID"
            body={(rowData) => (
              <Link
                to={`/project/${rowData.projectID}`}
                style={{
                  textDecoration: "none",
                  color: "var(--primary-color)",
                }}
              >
                {rowData.projectdisplayID}
              </Link>
            )}
            style={{ width: "120px", whiteSpace: "nowrap" }}
          />
          {visibleColumns
            .filter((col) => col.field !== "projectdisplayID")
            .map((col) => (
              <Column
                key={col.field}
                field={col.field}
                header={col.header}
                sortable
                filter
                editor={hasEditProjects ? textEditor : undefined}
                body={
                  col.field === "clientName"
                    ? (rowData) => (
                        <Link
                          to={`/client-tabs/${rowData.clientID}`}
                          style={{
                            textDecoration: "none",
                            color: "var(--primary-color)",
                          }}
                        >
                          {rowData.clientName}
                        </Link>
                      )
                    : ["startDate", "endDate"].includes(col.field)
                    ? (rowData) => dateBodyTemplate(rowData, { field: col.field })
                    : col.field === "status"
                    ? statusBodyTemplate
                    : null
                }
                filterElement={
                  col.field === "status"
                    ? statusFilterTemplate
                    // : col.field === "designation"
                    // ? designationFilterTemplate
                    : ["startDate", "endDate"].includes(col.field)
                    ? dateFilterTemplate
                    : undefined
                }
                style={{ width: col.width, whiteSpace: "nowrap" }}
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
        onHide={() => {
          setModalVisible(false);
          setSelectedRows([]);
        }}
        // showClientIDField={true}
        clientID={formData.clientID}
        contactID={customerId}
        clientData={clientData}
        contactData={contactData}
        projectsData={projects}
        onSubmit={async () => {
          await fetchProjects();
          setModalVisible(false);
          setSelectedRows([]);
          toast.current.show({
            severity: "success",
            summary: modalMode === "edit" ? "Project Updated" : "Project Added",
            detail: `Project ${formData.projectName} has been ${
              modalMode === "edit" ? "updated" : "added"
            }`,
            life: 3000,
          });
        }}
      />
      {hasDeleteProjects && (
        <DeleteConfirmationModal
          visible={deleteModalVisible}
          onHide={() => setDeleteModalVisible(false)}
          onConfirm={async () => {
            const projectIDs = rowsToDelete.map((p) => p.projectID);
            try {
              await deleteProject(accessToken, projectIDs);
              await fetchProjects();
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

export default ContactProjects;