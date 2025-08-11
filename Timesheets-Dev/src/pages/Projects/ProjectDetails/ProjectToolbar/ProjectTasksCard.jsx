import React, { useState, useRef, useContext, useEffect, useCallback } from "react";
import { Button } from "primereact/button";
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
import { LayoutContext } from "../../../../context/LayoutContext";
import { InputText } from "primereact/inputtext";
import { SelectButton } from "primereact/selectbutton";
import { Checkbox } from "primereact/checkbox";
import { Paginator } from "primereact/paginator";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import { Tag } from "primereact/tag";
import ProjectTaskFormModal from "../../../../Components/modal/ProjectOverview/ProjectTaskFormModal";
import "./Tasks.css";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import {
  getProjectTasksByID,
  createProjectTask,
  fetchUsersInProject,
  getProjectTaskAssignments,
  updateProjectTask,
  deleteProjectTasks,
} from "../../../../Services/Api_Services";

// Privilege Constants
const PRIVILEGES = {
  CREATE: "029",
  UPDATE: "030",
  DELETE: "031",
  VIEW: "033",
};

// Constants
const EXPORT_COLUMNS = [
  { title: "Task ID", dataKey: "displayID" },
  { title: "Task Name", dataKey: "taskName" },
  { title: "Assigned To", dataKey: "assignedToName" },
  { title: "Assigned At", dataKey: "assignedAt" },
  { title: "Created At", dataKey: "createdAt" },
  { title: "Created By", dataKey: "createdByName" },
  { title: "Updated At", dataKey: "updatedAt" },
  { title: "Updated By", dataKey: "updatedByName" },
  { title: "Status", dataKey: "status" },
];

const ALL_COLUMNS = [
  { field: "displayID", header: "Task ID" },
  { field: "taskName", header: "Task Name" },
    { field: "status", header: "Status" },
  { field: "assignedToName", header: "Assigned To" },
  { field: "assignedAt", header: "Assigned At" },
  { field: "createdAt", header: "Created At" },
  { field: "createdByName", header: "Created By" },
  { field: "updatedAt", header: "Updated At" },
  { field: "updatedByName", header: "Updated By" },
];

const STATUS_OPTIONS = [
  { label: "Active", value: "Active" },
  { label: "Completed", value: "Completed" },
  { label: "Pending", value: "Pending" },
];

const VIEW_OPTIONS = [
  { icon: "pi pi-list", value: "list" },
  { icon: "pi pi-table", value: "table" },
];

const ProjectTasksCard = () => {
  // State and hooks
  const { projectId } = useParams();
  const { accessToken } = useSelector((state) => state.auth);
  const privileges = useSelector((state) => state.auth.privileges || []);
  const { navbarHeight = 60 } = useContext(LayoutContext);
  const toast = useRef(null);
  const cm = useRef(null);
  const dt = useRef(null);

  const toastShownRef = useRef(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [formData, setFormData] = useState({
    taskID: "",
    taskName: "",
    assignedTo: "",
    status: "Active",
    displayID: "",
  });
  const [viewMode, setViewMode] = useState("table");
  const [employees, setEmployees] = useState([]);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(10);
  const [selectedRows, setSelectedRows] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [selectedListItems, setSelectedListItems] = useState([]);


const [visibleColumns, setVisibleColumns] = useState(
  ALL_COLUMNS.filter(
    (col) =>
      col.field !== "createdAt" &&
      col.field !== "updatedAt" &&
      col.field !== "assignedAt"
  )
);

  const [filters, setFilters] = useState({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
    taskName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    displayID: { value: null, matchMode: FilterMatchMode.CONTAINS },
    assignedToName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    assignedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
    createdAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
    createdByName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    updatedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
    updatedByName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    status: { value: null, matchMode: FilterMatchMode.EQUALS },
  });
  const [emptyMessage, setEmptyMessage] = useState("No tasks found.");

  // Privilege checks
  const hasCreateAccess = privileges.includes(PRIVILEGES.CREATE);
  const hasUpdateAccess = privileges.includes(PRIVILEGES.UPDATE);
  const hasDeleteAccess = privileges.includes(PRIVILEGES.DELETE);
  const hasViewAccess = privileges.includes(PRIVILEGES.VIEW);

  // Derived data
  const createdByOptions = [
    { label: "All", value: null },
    ...[...new Set(tasks.map((task) => task.createdByName))].map((name) => ({
      label: name,
      value: name,
    })),
  ];

  const scrollHeight = `calc(86vh - ${
    navbarHeight + 205 - (90 / 100) * navbarHeight
  }px)`;

  const fetchTasks = useCallback(async () => {
    console.log("fetch tasks called");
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
      const response = await getProjectTasksByID(accessToken, projectId);
      setTasks(response.tasks || []);
      setEmptyMessage("No tasks found.");
      setSelectedRows([]);
      setSelectedListItems([]);
      setFilters({
        global: { value: null, matchMode: FilterMatchMode.CONTAINS },
        taskName: { value: null, matchMode: FilterMatchMode.CONTAINS },
        displayID: { value: null, matchMode: FilterMatchMode.CONTAINS },
        assignedToName: { value: null, matchMode: FilterMatchMode.CONTAINS },
        assignedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
        createdAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
        createdByName: { value: null, matchMode: FilterMatchMode.CONTAINS },
        updatedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
        updatedByName: { value: null, matchMode: FilterMatchMode.CONTAINS },
        status: { value: null, matchMode: FilterMatchMode.EQUALS },
      });

      if (!response.tasks?.length && !toastShownRef.current) {
        toast.current.show({
          severity: "info",
          summary: "No Tasks",
          detail: "No tasks found for this project.",
          life: 6000,
        });
        toastShownRef.current = true;
      }
    } catch (error) {
      console.error("Fetch Tasks Error:", error);
      const backendErrorMessage =
        error.response?.data?.error || "Failed to fetch tasks";
      setTasks([]);

      if (!toastShownRef.current) {
        toast.current.show({
          severity: "error",
          summary: "Error",
          detail: backendErrorMessage,
          life: 6000,
        });
        toastShownRef.current = true;
      }
    }
  }, [accessToken, projectId]);

  useEffect(() => {
    toastShownRef.current = false;
    fetchTasks();
    return () => {
      toastShownRef.current = true;
    };
  }, [fetchTasks]);

  useEffect(() => {
    const fetchUsers = async () => {
      if (!accessToken || !projectId) return;
      try {
        const response = await getProjectTaskAssignments(accessToken, projectId,"task_assign");
        console.log(response)
        const userList = response.data.members
          .filter((user) => user.role !== "Contact")
          .map((user) => ({
            label: user.username,
            value: user.userID,
          }));
        setEmployees(userList);
      } catch (error) {
        console.error("Fetch Users Error:", error.message);
        if (modalVisible) {
          toast.current.show({
            severity: "error",
            summary: "Error",
            detail: "Failed to fetch users in project",
            life: 6000,
          });
        }
      }
    };
    fetchUsers();
  }, [accessToken, projectId, modalVisible]);

  const confirmDelete = (taskIds, taskName = null) => {
    if (!taskIds || !Array.isArray(taskIds) || taskIds.length === 0) {
      toast.current.show({
        severity: "warn",
        summary: "Invalid Selection",
        detail: "No tasks selected for deletion",
        life: 6000,
      });
      return;
    }

    confirmDialog({
      message: `Are you sure you want to delete ${
        taskName ? `"${taskName}"` : `${taskIds.length} task${taskIds.length > 1 ? "s" : ""}`
      }? This action cannot be undone.`,
      header: "Confirm Deletion",
      icon: "pi pi-exclamation-triangle",
      acceptLabel: "Yes, Delete",
      rejectLabel: "Cancel",
      rejectClassName: "p-button-secondary",
      accept: async () => {
        try {
          await deleteProjectTasks(accessToken, taskIds);
          await fetchTasks();
          setSelectedTask(null);
          setSelectedRows([]);
          setSelectedListItems([]);
         toast.current.show({
            severity: "success",
            summary: "Deletion Successful",
            detail:`${
              taskName ? `Task "${taskName}"` : `${taskIds.length} task${taskIds.length > 1 ? "s" : ""}`
            } deleted`,
            life: 6000,
          });
        } catch (error) {
          console.error("Delete Task Error:", error.message);
          toast.current.show({
            severity: "error",
            summary: "Deletion Failed",
            detail: `Failed to delete ${taskIds.length > 1 ? "tasks" : "task"}: ${error.message}`,
            life: 6000,
          });
        }
      },
      reject: () => {
        toast.current.show({
          severity: "info",
          summary: "Deletion Cancelled",
          detail: "No tasks were deleted",
          life: 3000,
        });
      },
      footer: (props) => (
        <div>
          <Button
            label="Cancel"
            icon="pi pi-times"
            onClick={props.reject}
            className="p-button-secondary p-button-text"
          />
          <Button
            label="Yes, Delete"
            icon="pi pi-trash"
            onClick={props.accept}
            className="p-button-danger"
            autoFocus
          />
        </div>
      ),
    });
  };
  const handleTaskSubmit = async (updatedFormData) => {
    console.log(updatedFormData)
    try {
      if (modalMode === "edit") {
        if (!hasUpdateAccess) {
          toast.current.show({
            severity: "warn",
            summary: "Unauthorized",
            detail: "You do not have permission to update tasks.",
            life: 6000,
          });
          return;
        }
        await updateProjectTask(accessToken, updatedFormData.taskID, {
          taskID: updatedFormData.taskID,
          displayID: updatedFormData.displayID,
          taskName: updatedFormData.taskName,
          assignedTo: updatedFormData.assignedTo,
          status: updatedFormData.status,
        });
        toast.current.show({
          severity: "success",
          summary: "Task Updated",
          detail: `Task "${updatedFormData.taskName}" updated`,
          life: 6000,
        });
      } else if (modalMode === "add") {
        if (!hasCreateAccess) {
          toast.current.show({
            severity: "warn",
            summary: "Unauthorized",
            detail: "You do not have permission to create tasks.",
            life: 6000,
          });
          return;
        }
        const duplicateTask = tasks.find(
          (task) =>
            task.taskName.toLowerCase() === updatedFormData.taskName.toLowerCase() &&
            task.assignedTo === updatedFormData.assignedTo
        );
        if (duplicateTask) {
          toast.current.show({
            severity: "warn",
            summary: "Duplicate Task",
            detail: "Task already exists",
            life: 6000,
          });
          setModalVisible(false);
          return;
        }
        await createProjectTask(accessToken, {
          taskName: updatedFormData.taskName,
          projectID: projectId,
          assignedTo: updatedFormData.assignedTo,
          status: updatedFormData.status || "Active",
        });
        toast.current.show({
          severity: "success",
          summary: "Task Added",
          detail: `Task "${updatedFormData.taskName}" added`,
          life: 6000,
        });
      }
      await fetchTasks();
      setModalVisible(false);
    } catch (error) {
      console.error("Task Submission Error:", error.message);
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: "Failed to save task",
        life: 6000,
      });
      throw error;
    }
  };

  const contextMenuItems = [
    ...(hasViewAccess
      ? [
          {
            label: "View",
            icon: "pi pi-eye",
            command: () => {
              setModalMode("view");
              setFormData(selectedTask);
              setModalVisible(true);
            },
          },
        ]
      : []),
    ...(hasUpdateAccess
      ? [
          {
            label: "Edit",
            icon: "pi pi-pencil",
            command: () => {
              setModalMode("edit");
              setFormData(selectedTask);
              setModalVisible(true);
            },
          },
        ]
      : []),
    ...(hasDeleteAccess
      ? [
          {
            label: "Delete",
            icon: "pi pi-trash",
            command: () => confirmDelete([selectedTask.taskID], selectedTask.taskName),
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
    return `tasks_${month}-${day}-${year}.${extension}`;
  };

  const exportCSV = (selectionOnly) => {
    const data = selectionOnly ? selectedRows : tasks;
    if (!data || data.length === 0) {
      toast.current.show({
        severity: "warn",
        summary: "No Data",
        detail: "No data to export",
        life: 6000,
      });
      return;
    }

    const headers = EXPORT_COLUMNS.map(col => `"${col.title}"`).join(",");
    const rows = data.map(task =>
      EXPORT_COLUMNS.map(col => {
        let value = task[col.dataKey] || "";
        if (["assignedAt", "createdAt", "updatedAt"].includes(col.dataKey) && value) {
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
      const data = tasks;
      if (!data || data.length === 0) {
        toast.current.show({
          severity: "warn",
          summary: "No Data",
          detail: "No data to export",
          life: 6000,
        });
        return;
      }

      const worksheet = xlsx.utils.json_to_sheet(
        data.map((task) => {
          let flatTask = {};
          EXPORT_COLUMNS.forEach(
            (col) => {
              let value = task[col.dataKey] || "";
              if (["assignedAt", "createdAt", "updatedAt"].includes(col.dataKey) && value) {
                const date = new Date(value);
                value = date.toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "2-digit",
                  day: "2-digit",
                });
              }
              flatTask[col.title] = value;
            }
          );
          return flatTask;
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
        life: 6000,
      });
    });
  };

  const exportPdf = () => {
    const data = tasks;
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
      head: [EXPORT_COLUMNS.map((col) => col.title)],
      body: data.map((row) =>
        EXPORT_COLUMNS.map((col) => {
          let value = row[col.dataKey] || "";
          if (["assignedAt", "createdAt", "updatedAt"].includes(col.dataKey) && value) {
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

  const markAsComplete = async () => {
    if (!hasUpdateAccess) {
      toast.current.show({
        severity: "warn",
        summary: "Unauthorized",
        detail: "You do not have permission to update tasks.",
        life: 6000,
      });
      return;
    }
    if (viewMode === "table" && (!selectedRows || selectedRows.length === 0)) return;
    if (viewMode === "list" && selectedListItems.length === 0) return;

    const taskIDs =
      viewMode === "table"
        ? selectedRows.map((task) => task.taskID)
        : selectedListItems;

    try {
      document.body.classList.add("disable-transitions");
      const scrollContainer =
        viewMode === "table"
          ? document.querySelector(".p-datatable-wrapper")
          : null;
      const scrollPosition = scrollContainer?.scrollTop || 0;

      await Promise.all(
        taskIDs.map((taskID) =>
          updateProjectTask(accessToken, taskID, {
            taskID,
            status: "Completed",
          })
        )
      );
      await fetchTasks();
      if (scrollContainer) scrollContainer.scrollTop = scrollPosition;

      toast.current.show({
        severity: "success",
        summary: "Tasks Completed",
        detail: `${taskIDs.length} task(s) marked as complete`,
        life: 6000,
      });
    } catch (error) {
      console.error("Mark As Complete Error:", error.message);
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: "Failed to mark tasks as complete",
        life: 6000,
      });
    } finally {
      setTimeout(
        () => document.body.classList.remove("disable-transitions"),
        50
      );
    }
  };

  const markAsNotComplete = async () => {
    if (!hasUpdateAccess) {
      toast.current.show({
        severity: "warn",
        summary: "Unauthorized",
        detail: "You do not have permission to update tasks.",
        life: 6000,
      });
      return;
    }
    if (viewMode === "table" && (!selectedRows || selectedRows.length === 0)) return;
    if (viewMode === "list" && selectedListItems.length === 0) return;

    const taskIDs =
      viewMode === "table"
        ? selectedRows.map((task) => task.taskID)
        : selectedListItems;

    try {
      document.body.classList.add("disable-transitions");
      const scrollContainer =
        viewMode === "table"
          ? document.querySelector(".p-datatable-wrapper")
          : null;
      const scrollPosition = scrollContainer?.scrollTop || 0;

      await Promise.all(
        taskIDs.map((taskID) =>
          updateProjectTask(accessToken, taskID, {
            taskID,
            status: "Active",
          })
        )
      );
      await fetchTasks();
      if (scrollContainer) scrollContainer.scrollTop = scrollPosition;

      toast.current.show({
        severity: "info",
        summary: "Tasks Restored",
        detail: `${taskIDs.length} task(s) marked as active`,
        life: 6000,
      });
    } catch (error) {
      console.error("Mark As Not Complete Error:", error.message);
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: "Failed to mark tasks as active",
        life: 6000,
      });
    } finally {
      setTimeout(
        () => document.body.classList.remove("disable-transitions"),
        50
      );
    }
  };

  const isFilterActive = Object.values(filters).some((filter) => {
    if (!filter?.value) return false;
    if (Array.isArray(filter.value)) return filter.value.length > 0;
    return filter.value !== null && filter.value !== "";
  });

  const clearFilters = () => {
    setFilters({
      global: { value: null, matchMode: FilterMatchMode.CONTAINS },
      taskName: { value: null, matchMode: FilterMatchMode.CONTAINS },
      displayID: { value: null, matchMode: FilterMatchMode.CONTAINS },
      assignedToName: { value: null, matchMode: FilterMatchMode.CONTAINS },
      assignedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
      createdAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
      createdByName: { value: null, matchMode: FilterMatchMode.CONTAINS },
      updatedAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
      updatedByName: { value: null, matchMode: FilterMatchMode.CONTAINS },
      status: { value: null, matchMode: FilterMatchMode.EQUALS },
    });
  };

  const leftToolbarTemplate = () => {
    const isNothingSelected =
      selectedRows.length === 0 && selectedListItems.length === 0;
    const allSelectedCompleted =
      viewMode === "table"
        ? selectedRows.length > 0 && selectedRows.every((task) => task.status === "Completed")
        : selectedListItems.length > 0 &&
          selectedListItems.every((taskId) =>
            tasks.find((task) => task.taskID === taskId)?.status === "Completed"
          );

    return (
      <div className="flex align-items-center gap-2">
        {isNothingSelected ? (
          <>
            {hasCreateAccess && (
              <Button
                label="Add Task"
                icon="pi pi-plus"
                tooltip="Add Task"
                tooltipOptions={{ position: "bottom" }}
                onClick={() => {
                  setModalMode("add");
                  setFormData({
                    taskID: "",
                    taskName: "",
                    assignedTo: "",
                    status: "Active",
                    displayID: "",
                  });
                  setModalVisible(true);
                }}
                style={{ padding: "0.5rem" }}
              />
            )}
          </>
        ) : (
          <Button
            label={`${
              viewMode === "table"
                ? selectedRows.length
                : selectedListItems.length
            } Selected`}
            tooltipOptions={{ position: "bottom" }}
            style={{ padding: "0.5rem" }}
          />
        )}

        {(selectedRows.length > 0 || selectedListItems.length > 0) && (
          <div className="flex align-items-center gap-2">
            {hasUpdateAccess && (
              <Button
                icon="pi pi-pencil"
                severity="info"
                style={{
                  background:
                    (viewMode === "table"
                      ? selectedRows.length
                      : selectedListItems.length) > 1
                      ? "#adb5bd"
                      : "#2196F3",
                  border: "none",
                  padding: "0.5rem",
                  cursor:
                    (viewMode === "table"
                      ? selectedRows.length
                      : selectedListItems.length) > 1
                      ? "not-allowed"
                      : "pointer",
                }}
                disabled={
                  (viewMode === "table"
                    ? selectedRows.length
                    : selectedListItems.length) > 1
                }
                onClick={() => {
                  const selected =
                    viewMode === "table"
                      ? selectedRows[0]
                      : tasks.find((t) => t.taskID === selectedListItems[0]);
                  setModalMode("edit");
                  setFormData({
                    taskID: selected.taskID,
                    displayID: selected.displayID,
                    taskName: selected.taskName,
                    assignedTo: selected.assignedTo,
                    status: selected.status,
                  });
                  setModalVisible(true);
                }}
                tooltip="Edit"
                tooltipOptions={{ position: "bottom" }}
              />
            )}
            {hasViewAccess && (
              <Button
                icon="pi pi-eye"
                severity="help"
                style={{
                  background:
                    (viewMode === "table"
                      ? selectedRows.length
                      : selectedListItems.length) > 1
                      ? "#adb5bd"
                      : "#2196F3",
                  border: "none",
                  padding: "0.5rem",
                  cursor:
                    (viewMode === "table"
                      ? selectedRows.length
                      : selectedListItems.length) > 1
                      ? "not-allowed"
                      : "pointer",
                }}
                disabled={
                  (viewMode === "table"
                    ? selectedRows.length
                    : selectedListItems.length) > 1
                }
                onClick={() => {
                  const selected =
                    viewMode === "table"
                      ? selectedRows[0]
                      : tasks.find((t) => t.taskID === selectedListItems[0]);
                  setModalMode("view");
                  setFormData({
                    taskID: selected.taskID,
                    displayID: selected.displayID,
                    taskName: selected.taskName,
                    assignedTo: selected.assignedTo,
                    status: selected.status,
                  });
                  setModalVisible(true);
                }}
                tooltip="View"
                tooltipOptions={{ position: "bottom" }}
              />
            )}
            {hasUpdateAccess && (
              <Button
                icon={allSelectedCompleted ? "pi pi-refresh" : "pi pi-check-circle"}
                severity={allSelectedCompleted ? "info" : "success"}
                style={{
                  background: allSelectedCompleted ? "#3b82f6" : "#4CAF50",
                  border: "none",
                  padding: "0.5rem",
                }}
                onClick={allSelectedCompleted ? markAsNotComplete : markAsComplete}
                tooltip={allSelectedCompleted ? "Mark as Not Complete" : "Mark as Complete"}
                tooltipOptions={{ position: "bottom" }}
              />
            )}
            {hasDeleteAccess && (
              <Button
                icon="pi pi-trash"
                severity="danger"
                style={{
                  background: "#ef4444",
                  border: "none",
                  padding: "0.5rem",
                }}
                onClick={() => {
                  const taskIDsToDelete =
  viewMode === "table"
    ? selectedRows.map((task) => task.taskID)
    : selectedListItems;
confirmDelete(taskIDsToDelete);

                }}
                tooltip="Delete"
                tooltipOptions={{ position: "bottom" }}
              />
            )}
          </div>
        )}

        {viewMode === "table" && (
          <MultiSelect
            value={visibleColumns || []}
            options={ALL_COLUMNS}
            optionLabel="header"
            onChange={(e) => setVisibleColumns(e.value || ALL_COLUMNS)}
            placeholder={
              visibleColumns.length
                ? `${visibleColumns.length} columns selected`
                : "Select Columns"
            }
            display="chip"
            tooltip="Show/Hide Columns"
            style={{ maxWidth: "15rem", whiteSpace: "nowrap" }}
            showSelectAll={true}
            selectAllLabel="Select All Columns"
          />
        )}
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
      <SelectButton
        value={viewMode}
        options={VIEW_OPTIONS}
        onChange={(e) => {
          setViewMode(e.value);
          setSelectedRows([]);
          setSelectedListItems([]);
        }}
        optionLabel="icon"
        itemTemplate={(option) => <i className={option.icon}></i>}
        tooltip="Toggle View Mode"
        tooltipOptions={{ position: "bottom" }}
        style={{ marginLeft: "0.5rem" }}
      />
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

  const dateBodyTemplate = (rowData, options) => {
    if (!rowData[options.field]) return "";
    const date = new Date(rowData[options.field]);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const statusBodyTemplate = (rowData) => (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        height: "24px",
      }}
    >
      <Tag
        value={rowData.status}
        severity={
          rowData.status === "Completed"
            ? "success"
            : rowData.status === "Active"
            ? "warning"
            : "secondary"
        }
        style={{
          backgroundColor:
            rowData.status === "Completed"
              ? "#22c55e20"
              : rowData.status === "Active"
              ? "#f59e0b20"
              : "#88888820",
          color:
            rowData.status === "Completed"
              ? "#4CAF50"
              : rowData.status === "Active"
              ? "#f59e0b"
              : "#888",
          border: `1px solid ${
            rowData.status === "Completed"
              ? "#4CAF50"
              : rowData.status === "Active"
              ? "#f59e0b"
              : "#888"
          }`,
          padding: "0.25rem 0.75rem",
          borderRadius: "12px",
          fontSize: "0.85rem",
        }}
        icon={
          rowData.status === "Completed"
            ? "pi pi-check-circle"
            : rowData.status === "Active"
            ? "pi pi-clock"
            : "pi pi-archive"
        }
      />
    </div>
  );

  const assignedAtFilterTemplate = (options) => (
    <Calendar
      value={options.value}
      onChange={(e) => options.filterCallback(e.value)}
      selectionMode="range"
      readOnlyInput
      className="p-column-filter"
      showIcon
      showButtonBar
    />
  );

  const createdAtFilterTemplate = (options) => (
    <Calendar
      value={options.value}
      onChange={(e) => options.filterCallback(e.value)}
      selectionMode="range"
      readOnlyInput
      className="p-column-filter"
      showIcon
      showButtonBar
    />
  );

  const updatedAtFilterTemplate = (options) => (
    <Calendar
      value={options.value}
      onChange={(e) => options.filterCallback(e.value)}
      selectionMode="range"
      readOnlyInput
      className="p-column-filter"
      showIcon
      showButtonBar
    />
  );

  const statusFilterTemplate = (options) => (
    <Dropdown
      value={options.value}
      options={STATUS_OPTIONS}
      onChange={(e) => options.filterApplyCallback(e.value, FilterMatchMode.EQUALS)}
      className="p-column-filter"
      showClear
    />
  );

  const textEditor = (options) => {
    const initialWidth = calculateWidth(options.value);
    return (
      <InputText
        type="text"
        value={options.value}
        onChange={(e) => {
          e.target.style.width = calculateWidth(e.target.value);
          options.editorCallback(e.target.value);
        }}
        className="p-inputtext-sm dynamic-width-input"
        autoFocus
        style={{ width: initialWidth, minWidth: "50px", maxWidth: "100%" }}
      />
    );
  };

  const calculateWidth = (text) =>
    text ? `${Math.max(100, text.length * 8 + 20)}px` : "100px";

  const isTaskSelected = (taskId) => selectedListItems.includes(taskId);

  const handleListItemSelect = (taskId) => {
    setSelectedListItems(
      isTaskSelected(taskId)
        ? selectedListItems.filter((id) => id !== taskId)
        : [...selectedListItems, taskId]
    );
  };

  const getCurrentPageItems = () => tasks.slice(first, first + rows);

  const renderListItem = (task) => (
    <div
      className="task-list-item"
      style={{
        padding: "1.25rem",
        borderRadius: "8px",
        marginBottom: "1rem",
        border: "1px solid #e5e7eb",
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)",
        backgroundColor: task.status === "Completed" ? "#f0fdf4" : "#ffffff",
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
        transition: "transform 0.2s ease-in-out",
        cursor: hasViewAccess ? "pointer" : "default",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.02)")}
      onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
      onClick={() => {
        if (hasViewAccess) {
          setSelectedTask(task);
          setFormData(task);
        }
      }}
      key={task.taskID}
    >
      <div
        className="task-list-items flex align-items-center"
        style={{ width: "100%" }}
      >
        <Checkbox
          onChange={(e) => {
            e.stopPropagation();
            handleListItemSelect(task.taskID);
          }}
          checked={isTaskSelected(task.taskID)}
          style={{ marginRight: "1rem" }}
        />
        <div
          className="flex-grow-1"
          style={{ minWidth: 0, overflow: "hidden" }}
        >
          <div className="flex align-items-center flex-wrap gap-3">
            <span
              className="font-semibold text-gray-800"
              style={{
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: "250px",
              }}
            >
              {task.taskName}
            </span>
            <span className="text-gray-400">|</span>
            <div className="flex align-items-center gap-2">
              <i
                className="pi pi-user text-gray-500"
                style={{ fontSize: "1rem" }}
              />
              <span
                className="text-gray-600"
                style={{
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  maxWidth: "150px",
                }}
              >
                {task.assignedToName}
              </span>
            </div>
            <span className="text-gray-400">|</span>
            <div className="flex align-items-center gap-2">
              <i
                className="pi pi-calendar text-gray-500"
                style={{ fontSize: "1rem" }}
              />
              <span className="text-gray-600" style={{ whiteSpace: "nowrap" }}>
                {new Date(task.createdAt).toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
            <span className="text-gray-400">|</span>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexShrink: 0,
                gap: "0.5rem",
              }}
            >
              <Tag
                value={task.status}
                severity={
                  task.status === "Completed"
                    ? "success"
                    : task.status === "Active"
                    ? "warning"
                    : "secondary"
                }
                style={{
                  backgroundColor:
                    task.status === "Completed"
                      ? "#22c55e20"
                      : task.status === "Active"
                      ? "#f59e0b20"
                      : "#88888820",
                  color:
                    task.status === "Completed"
                      ? "#22c55e"
                      : task.status === "Active"
                      ? "#f59e0b"
                      : "#888",
                  border: `1px solid ${
                    task.status === "Completed"
                      ? "#22c55e"
                      : task.status === "Active"
                      ? "#f59e0b"
                      : "#888"
                  }`,
                  padding: "0.25rem 0.75rem",
                  borderRadius: "12px",
                  fontSize: "0.85rem",
                }}
                icon={
                  task.status === "Completed"
                    ? "pi pi-check-circle"
                    : task.status === "Active"
                    ? "pi pi-clock"
                    : "pi pi-archive"
                }
              />
              {task.status === "Completed" && hasUpdateAccess && (
                <Button
                  icon="pi pi-refresh"
                  className="p-button-rounded p-button-text p-button-info"
                  style={{
                    width: "2rem",
                    height: "2rem",
                    padding: "0.25rem",
                    color: "#3b82f6",
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    markAsNotComplete([task.taskID]);
                  }}
                  tooltip="Mark as Not Complete"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  useEffect(() => {
    const adjustInputWidths = () => {
      setTimeout(() => {
        const inputs = document.querySelectorAll(".dynamic-width-input");
        inputs.forEach((input) => {
          input.style.width = calculateWidth(input.value);
        });
      }, 50);
    };

    const table = document.querySelector(".p-datatable");
    if (table) {
      table.addEventListener("click", adjustInputWidths);
      return () => table.removeEventListener("click", adjustInputWidths);
    }
  }, [viewMode]);

  return (
    <div className="task-content">
      <Toast 
      ref={toast}
      />
      <ConfirmDialog />
      <ContextMenu
        model={contextMenuItems}
        ref={cm}
        onHide={() => {
          setSelectedTask(null)
          setSelectedRows([])
        }}
      />
      <Toolbar
        className="mb-2"
        left={leftToolbarTemplate}
        right={rightToolbarTemplate}
        style={{ fontSize: "14px" }}
      />
      {viewMode === "table" ? (
        <DataTable
          ref={dt}
          value={tasks}
          rowsPerPageOptions={[5, 10, 25, 50]}
          paginator
          rows={rows}
          totalRecords={tasks.length}
          first={first}
          onPage={handlePageChange}
          scrollable
          scrollHeight={scrollHeight}
          responsiveLayout="scroll"
          size="small"
          stripedRows
          filterDisplay="row"
          tableStyle={{ width: "100%", fontSize: "14px" }}
          reorderableColumns
          removableSort
          sortMode="multiple"
          selectionMode="multiple"
          selection={selectedRows}
          onSelectionChange={(e) => setSelectedRows(e.value)}
          dataKey="taskID"
          filters={filters}
          onFilter={(e) => setFilters(e.filters)}
          globalFilterFields={[
            "displayID",
            "taskName",
            "assignedToName",
            "assignedAt",
            "createdAt",
            "createdByName",
            "updatedAt",
            "updatedByName",
            "status",
          ]}
          emptyMessage={emptyMessage}
          contextMenuSelection={selectedTask}
          onContextMenuSelectionChange={(e) => setSelectedTask(e.value)}
          onContextMenu={(e) => cm.current.show(e.originalEvent)}
          rowClassName={() => "custom-row"}
          className="custom-datatable"
        >
          <Column
            selectionMode="multiple"
            headerStyle={{ width: "3rem"  }}
          />
          {visibleColumns.map((col) => {
            const columnStyle = {
              displayID: {
                width: "auto",
                minWidth: "120px",
                
              },
              taskName: {
                width: "auto",
                minWidth: "400px",
                paddingLeft: "1rem",
              },
              assignedToName: {
                width: "auto",
                minWidth: "150px",
                paddingLeft: "1rem",
              },
              assignedAt: {
                width: "auto",
                minWidth: "140px",
                textAlign: "center",
              },
              createdAt: {
                width: "auto",
                minWidth: "140px",
                textAlign: "center",
              },
              updatedAt: {
                width: "auto",
                minWidth: "140px",
                textAlign: "center",
              },
              createdByName: {
                width: "auto",
                minWidth: "150px",
                paddingLeft: "1rem",
              },
              updatedByName: {
                width: "auto",
                minWidth: "150px",
                paddingLeft: "1rem",
              },
              status: { width: "120px", textAlign: "center" },
            }[col.field] || { width: "auto", textAlign: "left" };

            return (
              <Column
                key={col.field}
                field={col.field}
                header={col.header}
                sortable
                filter
                editor={col.field !== "status" ? textEditor : undefined}
                filterElement={
                  col.field === "assignedAt"
                    ? assignedAtFilterTemplate
                    : col.field === "createdAt"
                    ? createdAtFilterTemplate
                    : col.field === "updatedAt"
                    ? updatedAtFilterTemplate
                    : col.field === "status"
                    ? statusFilterTemplate
                    : undefined
                }
                body={(rowData, options) => {
                  if (
                    ["assignedAt", "createdAt", "updatedAt"].includes(col.field)
                  ) {
                    return dateBodyTemplate(rowData, options);
                  }
                  if (col.field === "status") {
                    return statusBodyTemplate(rowData);
                  }
                  return rowData[col.field] || "";
                }}
                style={columnStyle}
                headerStyle={{
                  textAlign:
                    col.field === "status" || col.field.includes("At")
                      ? "center"
                      : "left",
                  paddingLeft:
                    col.field === "status" || col.field.includes("At")
                      ? "0"
                      : "1rem",
                }}
              />
            );
          })}
        </DataTable>
      ) : (
        <>
          <div
            className="task-list-view"
            style={{
              height: `calc(90vh - ${navbarHeight + 250}px)`,
              overflowY: "auto",
            }}
          >
            {getCurrentPageItems().map((task) => renderListItem(task))}
            {tasks.length === 0 && (
              <div
                style={{
                  textAlign: "center",
                  padding: "2rem",
                  color: "#6b7280",
                }}
              >
                {emptyMessage}
              </div>
            )}
          </div>
          <Paginator
            first={first}
            rows={rows}
            totalRecords={tasks.length}
            rowsPerPageOptions={[5, 10, 25, 50]}
            onPageChange={handlePageChange}
            className="mt-3"
          />
        </>
      )}
      <ProjectTaskFormModal
        visible={modalVisible}
        mode={modalMode}
        setModalMode={setModalMode}
        formData={formData}
        setFormData={setFormData}
        privileges={privileges}
        onHide={() => {
          setModalVisible(false);
          setSelectedRows([]);
        }}
        employees={employees}
        projectID={projectId}
        accessToken={accessToken}
        onSubmit={handleTaskSubmit}
      />
    </div>
  );
};

export default ProjectTasksCard;