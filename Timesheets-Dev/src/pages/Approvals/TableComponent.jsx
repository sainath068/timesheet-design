"use client";

import { useRef, useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { Toast } from "primereact/toast";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Tooltip } from "primereact/tooltip";
import TimeToolbar from "./TimeToolbar";
import { useNavigate } from "react-router-dom";
import { getApprovals, getTimeEntries } from "../../Services/Api_Services";
import "./TableComponent.css";
import "../Client/client.css";
import "primereact/resources/themes/lara-light-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import Loading from "../../Components/Loading";

// Utility function to get the current week's start and end dates
const getCurrentWeekRange = () => {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const start = new Date(today);
  start.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1)); // Start of the week (Monday)
  const end = new Date(start);
  end.setDate(start.getDate() + 6); // End of the week (Sunday)

  return {
    startDate: start.toISOString().split("T")[0], // YYYY-MM-DD
    endDate: end.toISOString().split("T")[0],
  };
};

const TableComponent = ({ setSummary }) => {
  const navigate = useNavigate();
  const toast = useRef(null);
  const [globalFilter, setGlobalFilter] = useState("");
  const [selectedRows, setSelectedRows] = useState([]);
  const [submissions, setSubmissions] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [rejectComment, setRejectComment] = useState("");
  const [confirmCheckbox, setConfirmCheckbox] = useState(true);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [userOptions, setUserOptions] = useState([]);
  const [hoveredRow, setHoveredRow] = useState(null);
  const [expandedRows, setExpandedRows] = useState([]);
  const [groupBy, setGroupBy] = useState("date");
  const [isProcessing, setIsProcessing] = useState(false);

  const timePeriod = [
    { name: "This week", code: "TW" },
    { name: "last week", code: "LW" },
    { name: "This month", code: "TM" },
    { name: "last month", code: "LM" },
    { name: "custom", code: "CSTM" },
  ];

  const exportColumns = [
  { title: "User Name", dataKey: "userName" },
  { title: "Date", dataKey: "date" },
  { title: "Project", dataKey: "projectName" },
  { title: "Task", dataKey: "taskName" },
  { title: "Submitted Hours", dataKey: "submittedHours" },
  { title: "Regular Hours", dataKey: "regularHours" },
  { title: "Overtime Hours", dataKey: "overtimeHours" },
  { title: "Approved Hours", dataKey: "approvedHours" },
  { title: "Rejected Hours", dataKey: "rejectedHours" },
  { title: "Pending Hours", dataKey: "pendingHours" },
  { title: "Status", dataKey: "status" },
];

  // Initialize with current week dates
  const { startDate: defaultStartDate, endDate: defaultEndDate } =
    getCurrentWeekRange();
  const [selectTimePeriod, setSelectTimePeriod] = useState({
    name: "This week",
    code: "TW",
  });
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(defaultEndDate);

  const { accessToken } = useSelector((state) => state.auth);
  const { role } = useSelector((state) => state.auth);
  console.log(useSelector((state) => state.auth), "role in table component");
  const timeToHours = (timeStr) => {
    if (!timeStr || typeof timeStr !== "string") return 0;
    const [hours, minutes, seconds] = timeStr.split(":").map(Number);
    return hours + minutes / 60 + (seconds || 0) / 3600;
  };

  const hoursToTime = (hours) => {
    const h = Math.floor(hours);
    const m = Math.floor((hours - h) * 60);
    const s = Math.floor(((hours - h) * 60 - m) * 60);
    return `${h.toString().padStart(2, "0")}:${m
      .toString()
      .padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // Modified function to create three-level hierarchy
const mapApiDataToHierarchy = (apiResponse) => {
  if (!apiResponse?.weekly || !apiResponse?.daily) {
    console.error("Invalid API response: missing weekly or daily data");
    return [];
  }

  const { weekly = [], daily = [] } = apiResponse;
  const dailyMap = new Map(daily.map((user) => [user.userID, user]));
  const result = [];

  weekly.forEach((userSummary) => {
    const dailyUser = dailyMap.get(userSummary.userID);
    if (!dailyUser || !dailyUser.dailyData) return;

    // Determine user-level status
    let userStatus = "Approved";
    if (userSummary.pendingCount > 0) {
      userStatus = "Pending";
    } else if (
      userSummary.rejectedCount > 0 &&
      userSummary.approvedCount === 0
    ) {
      userStatus = "Rejected";
    }

    // Accumulate regular and overtime hours for user
    let userRegularHours = 0;
    let userOvertimeHours = 0;

    const userEntry = {
      key: `user-${userSummary.userID}`,
      level: "user",
      userID: userSummary.userID,
      userName: userSummary.userName || "Unknown",
      weeklySubmitted: userSummary.weeklySubmitted || "00:00:00",
      weeklyApproved: userSummary.approvedHours || "00:00:00",
      weeklyRejected: userSummary.rejectedHours || "00:00:00",
      weeklyPending: userSummary.pendingHours || "00:00:00",
      pendingCount: userSummary.pendingCount || 0,
      approvedCount: userSummary.approvedCount || 0,
      rejectedCount: userSummary.rejectedCount || 0,
      pendingIDs: userSummary.pendingIDs || [],
      approvedIDs: userSummary.approvedIDs || [],
      rejectedIDs: userSummary.rejectedIDs || [],
      status: userStatus,
      regularHours: "00:00:00", // will be updated
      overtimehours: "00:00:00", // will be updated
      children: [],
    };

    dailyUser.dailyData.forEach((day) => {
      const dayTasks = day.tasks || [];

      let daySubmittedHours = 0;
      let dayApprovedHours = 0;
      let dayRejectedHours = 0;
      let dayPendingHours = 0;
      let dayRegularHours = 0;
      let dayOvertimeHours = 0;

      const dayPendingIDs = [];
      const dayApprovedIDs = [];
      const dayRejectedIDs = [];

      dayTasks.forEach((task) => {
        daySubmittedHours += timeToHours(task.submittedHours || "00:00:00");
        dayApprovedHours += timeToHours(task.approvedHours || "00:00:00");
        dayRejectedHours += timeToHours(task.rejectedHours || "00:00:00");
        dayPendingHours += timeToHours(task.pendingHours || "00:00:00");
        dayRegularHours += timeToHours(task.regularHours || "00:00:00");
        dayOvertimeHours += timeToHours(task.overtimeHours || "00:00:00");

        dayPendingIDs.push(...(task.pendingIDs || []));
        dayApprovedIDs.push(...(task.approvedIDs || []));
        dayRejectedIDs.push(...(task.rejectedIDs || []));
      });

      // Accumulate to user-level totals
      userRegularHours += dayRegularHours;
      userOvertimeHours += dayOvertimeHours;

      let dateStatus = "Approved";
      if (dayPendingHours > 0 || dayPendingIDs.length > 0) {
        dateStatus = "Pending";
      } else if (dayRejectedHours > 0 && dayApprovedHours === 0) {
        dateStatus = "Rejected";
      }

      const dateEntry = {
        key: `date-${userSummary.userID}-${day.date}`,
        level: "date",
        userID: userSummary.userID,
        userName: userSummary.userName,
        date: day.date,
        submittedHours: hoursToTime(daySubmittedHours),
        approvedHours: hoursToTime(dayApprovedHours),
        rejectedHours: hoursToTime(dayRejectedHours),
        pendingHours: hoursToTime(dayPendingHours),
        regularHours: hoursToTime(dayRegularHours),
        overtimehours: hoursToTime(dayOvertimeHours),
        pendingIDs: dayPendingIDs,
        approvedIDs: dayApprovedIDs,
        rejectedIDs: dayRejectedIDs,
        status: dateStatus,
        children: [],
      };

      dayTasks.forEach((task, taskIndex) => {
        let taskStatus = "N/A";
        if (task.pendingIDs && task.pendingIDs.length > 0) {
          taskStatus = "Pending";
        } else if (task.approvedIDs && task.approvedIDs.length > 0) {
          taskStatus = "Approved";
        } else if (task.rejectedIDs && task.rejectedIDs.length > 0) {
          taskStatus = "Rejected";
        }

        const taskEntry = {
          key: `task-${userSummary.userID}-${day.date}-${taskIndex}`,
          level: "task",
          userID: userSummary.userID,
          userName: userSummary.userName,
          date: day.date,
          projectName: task.projectName || "N/A",
          taskName: task.taskName || "N/A",
          submittedHours: task.submittedHours || "00:00:00",
          approvedHours: task.approvedHours || "00:00:00",
          rejectedHours: task.rejectedHours || "00:00:00",
          pendingHours: task.pendingHours || "00:00:00",
          regularHours: task.regularHours || "00:00:00",
          overtimehours: task.overtimeHours || "00:00:00",
          pendingIDs: task.pendingIDs || [],
          approvedIDs: task.approvedIDs || [],
          rejectedIDs: task.rejectedIDs || [],
          status: taskStatus,
        };

        dateEntry.children.push(taskEntry);
      });

      if (dateEntry.children.length > 0) {
        userEntry.children.push(dateEntry);
      }
    });

    // Finalize user's total regular and overtime hours
    userEntry.regularHours = hoursToTime(userRegularHours);
    userEntry.overtimehours = hoursToTime(userOvertimeHours);

    if (
      userEntry.children.length > 0 ||
      userEntry.approvedIDs.length > 0 ||
      userEntry.rejectedIDs.length > 0
    ) {
      result.push(userEntry);
    }
  });

  console.log("Hierarchical Data:", result);
  return result;
};

  const hierarchicalData = useMemo(() => {
    if (!submissions.weekly || !submissions.daily) return [];

    const data = mapApiDataToHierarchy(submissions);

    // If no users are selected, return all data
    if (!selectedUsers || selectedUsers.length === 0) {
      return data;
    }

    // Filter data to include only selected users
    return data.filter((userEntry) => selectedUsers.includes(userEntry.userID));
  }, [submissions, selectedUsers]);

  useEffect(() => {
    const fetchUserOptions = async () => {
      setLoading(true);
      try {
        const response = await getTimeEntries(accessToken, {
          action: "usersdata",
        });
        if (response.success && Array.isArray(response.data?.users)) {
          const users = response.data.users;
          const uniqueUsersMap = users.reduce((acc, user) => {
            if (user.userID && user.userName) acc[user.userID] = user;
            return acc;
          }, {});
          const options = Object.values(uniqueUsersMap).map((user) => ({
            label: user.userName,
            value: user.userID,
          }));
          setUserOptions(options);
        } else {
          throw new Error("Failed to load users or invalid response");
        }
      } catch (error) {
        console.error("Error fetching users for dropdown:", error);
        setError("Failed to load user options");
      } finally {
        setLoading(false);
      }
    };

    fetchUserOptions();
  }, [accessToken]);

  useEffect(() => {
    const fetchData = async () => {
      if (!accessToken) {
        setError("No access token available");
        return;
      }

      // Validate dates before making API call
      if (!startDate || !endDate) {
        setError("Start date and end date are required");
        return;
      }

      // Optional: Validate date format (e.g., YYYY-MM-DD)
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
        setError("Invalid date format. Please use YYYY-MM-DD");
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const params = {
          action: "summary",
          startDate,
          endDate,
        };
        console.log("Fetching data with params:", params);
        const response = await getApprovals(accessToken, params);
        console.log("API Response in table component:", response);

        if (response.data?.summary) {
          setSummary(response.data.summary);
        }

        if (!response.data?.daily || !response.data?.weekly) {
          throw new Error("Incomplete data: missing daily or weekly");
        }

        setSubmissions(response.data);
      } catch (error) {
        console.error("Error while fetching approval data:", error);
        setError(error.message || "Failed to fetch data");
        toast.current.show({
          severity: "error",
          summary: "Error",
          detail: error.message || "Failed to fetch data",
          life: 5000,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [startDate, endDate, selectedUsers, role, accessToken, setSummary]);

  const onSelectionChange = (e) => {
    const selected = e.value;

    const levels = [...new Set(selected.map((row) => row.level))];
    if (levels.length > 1) {
      toast.current.show({
        severity: "warn",
        summary: "Invalid Selection",
        detail: "Cannot select items from different levels together.",
        life: 3000,
      });
      return;
    }

    setSelectedRows(selected);
  };

  const getSelectedApprovalIDs = () => {
    if (!selectedRows || selectedRows.length === 0) return [];

    const collectPendingIDs = (row) => {
      let ids = row.pendingIDs || [];
      if (Array.isArray(row.children) && row.children.length > 0) {
        row.children.forEach((child) => {
          ids = ids.concat(collectPendingIDs(child));
        });
      }
      return ids;
    };

    const allPendingIDs = selectedRows
      .flatMap(collectPendingIDs)
      .filter((id) => id && id.trim() !== "");
    const uniquePendingIDs = [...new Set(allPendingIDs)];

    console.log("Selected Rows:", selectedRows);
    console.log("Extracted Pending IDs:", uniquePendingIDs);

    return uniquePendingIDs;
  };

  const handleApproveReject = async (action) => {
    if (isProcessing) {
      toast.current.show({
        severity: "info",
        summary: "Processing",
        detail: "Please wait, processing previous request...",
        life: 3000,
      });
      return;
    }

    if (!selectedRows || selectedRows.length === 0) {
      toast.current.show({
        severity: "warn",
        summary: "No Selection",
        detail: "Please select rows to approve or reject.",
        life: 3000,
      });
      return;
    }

    const approvalIDs = getSelectedApprovalIDs();

    if (approvalIDs.length === 0) {
      toast.current.show({
        severity: "warn",
        summary: "No Pending Items",
        detail: "Selected rows don't have any pending items to process.",
        life: 3000,
      });
      return;
    }

    if (
      action === "reject" &&
      (!rejectComment || rejectComment.trim() === "")
    ) {
      toast.current.show({
        severity: "warn",
        summary: "Comment Required",
        detail: "Please provide a comment for rejection.",
        life: 3000,
      });
      return;
    }

    setIsProcessing(true);

    try {
      const apiParams = {
        action: action,
        approvalIDs: approvalIDs,
      };

      if (action === "reject") {
        apiParams.comment = rejectComment.trim();
      }

      console.log("API Parameters being sent:", apiParams);

      const response = await getApprovals(accessToken, apiParams);

      console.log("API Response:", response);

      if (response.success) {
        toast.current.show({
          severity: "success",
          summary: "Success",
          detail: `${approvalIDs.length} entries ${action}ed successfully.`,
          life: 3000,
        });

        setSelectedRows([]);
        setRejectComment("");
        setShowRejectDialog(false);
        setShowConfirmDialog(false);

        await refreshData();
      } else {
        throw new Error(response.message || `Failed to ${action} entries`);
      }
    } catch (error) {
      console.error(`Error during ${action}:`, error);
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail:
          error.message || `Failed to ${action} entries. Please try again.`,
        life: 5000,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const refreshData = async () => {
    try {
      setLoading(true);
      const params = {
        action: "summary",
        startDate,
        endDate,
      };
      const refreshResponse = await getApprovals(accessToken, params);

      if (refreshResponse.data) {
        setSubmissions(refreshResponse.data);
        if (refreshResponse.data.summary) {
          setSummary(refreshResponse.data.summary);
        }
      }
      setLoading(false);
    } catch (error) {
      console.error("Error refreshing data:", error);
    } finally {
      setLoading(false); // ✅ Stop loading after API call finishes
    }
  };


  const getExportFilename = (extension) => {
  const today = new Date();
  const day = String(today.getDate()).padStart(2, '0');
 const month = today.toLocaleString('en-US', { month: 'short' });
  const year = today.getFullYear();
  return `time-entries_${month}-${day}-${year}.${extension}`;
};

const flattenHierarchicalData = () => {
  const tasks = [];
  hierarchicalData.forEach(user => {
    user.children.forEach(date => {
      date.children.forEach(task => {
        tasks.push({
          userName: task.userName,
          date: task.date,
          projectName: task.projectName,
          taskName: task.taskName,
          submittedHours: task.submittedHours,
          approvedHours: task.approvedHours,
          rejectedHours: task.rejectedHours,
          pendingHours: task.pendingHours,
          status: task.status,
        });
      });
    });
  });
  return tasks;
};

const exportCSV = (selectionOnly) => {
  const data = selectionOnly ? selectedRows.filter(row => row.level === "task") : flattenHierarchicalData();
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
  const rows = data.map(row =>
    exportColumns.map(col => {
      let value = row[col.dataKey] || "";
      if (col.dataKey === "date" && value) {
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
  const data = flattenHierarchicalData();
  if (!data || data.length === 0) {
    toast.current.show({
      severity: "warn",
      summary: "No Data",
      detail: "No data to export",
      life: 6000,
    });
    return;
  }

  import("xlsx").then((xlsx) => {
    const worksheetData = data.map(row => {
      const rowData = {};
      exportColumns.forEach(col => {
        let value = row[col.dataKey] || "";
        if (col.dataKey === "date" && value) {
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
  const data = flattenHierarchicalData();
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
    head: [exportColumns.map(col => col.title)],
    body: data.map(row =>
      exportColumns.map(col => {
        let value = row[col.dataKey] || "";
        if (col.dataKey === "date" && value) {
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


const dateBodyTemplate = (rowData, options) => {
  console.log("options in approvals",options)
    if (!rowData[options.field]) return "";
    const date = new Date(rowData[options.field]);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };



  const dateRowExpansionTemplate = (data) => {
    return (
      <div className="task-table-container" style={{ marginLeft: "2rem" }}>
        <DataTable
          value={data.children}
          selectionMode="checkbox"
          selection={selectedRows}
          onSelectionChange={onSelectionChange}
          dataKey="key"
          responsiveLayout="scroll"
          className="task-table"
        >
          <Column
            selectionMode="multiple"
            headerStyle={{ width: "3rem", padding: "0.5rem" }}
            bodyStyle={{ padding: "0.5rem" }}
          />
          <Column
            field="projectName"
            header="Project"
            sortable
            className="table-cell"
          />
          <Column
            field="taskName"
            header="Task"
            sortable
            className="table-cell"
          />
          <Column
            field="submittedHours"
            header="Submitted Hours"
            sortable
            className="table-cell"
          />
          <Column
            field="regularHours"
            header="Regular Hours"
            sortable
            className="table-cell"
          />
          <Column
            field="overtimehours"
            header="Overtime Hours"
            sortable
            className="table-cell"
          />

          <Column
            field="approvedHours"
            header="Approved Hours"
            sortable
            className="table-cell"
          />
          <Column
            field="rejectedHours"
            header="Rejected Hours"
            sortable
            className="table-cell"
          />
          <Column
            field="pendingHours"
            header="Pending Hours"
            sortable
            className="table-cell"
          />
          <Column
            field="status"
            header="Status"
            sortable
            className="table-cell"
            body={(rowData) => (
              <span
                className={`status-badge ${
                  rowData.status === "Pending"
                    ? "status-pending"
                    : rowData.status === "Approved"
                    ? "status-approved"
                    : rowData.status === "Rejected"
                    ? "status-rejected"
                    : "status-default"
                }`}
              >
                {rowData.status || "N/A"}
              </span>
            )}
          />
        </DataTable>
      </div>
    );
  };

  const userRowExpansionTemplate = (data) => {
    return (
      <div className="date-table-container" style={{ marginLeft: "1rem" }}>
        <DataTable
          value={data.children}
          expandedRows={expandedRows}
          onRowToggle={(e) => setExpandedRows(e.data)}
          rowExpansionTemplate={dateRowExpansionTemplate}
          selectionMode="checkbox"
          selection={selectedRows}
          onSelectionChange={onSelectionChange}
          dataKey="key"
          responsiveLayout="scroll"
          className="date-table"
        >
          <Column expander style={{ width: "3em" }} />
          <Column
            selectionMode="multiple"
            headerStyle={{ width: "3rem", padding: "0.5rem" }}
            bodyStyle={{ padding: "0.5rem" }}
          />
          <Column 
          field="date"
           header="Date" 
           sortable className="table-cell" 
           body = {dateBodyTemplate}
           />
          <Column
            field="submittedHours"
            header="Submitted Hours"
            sortable
            className="table-cell"
          />
          <Column
            field="regularHours"
            header="Regular Hours"
            sortable
            className="table-cell"
          />
          <Column
            field="overtimehours"
            header="Overtime Hours"
            sortable
            className="table-cell"
          />
          <Column
            field="approvedHours"
            header="Approved Hours"
            sortable
            className="table-cell"
          />
          <Column
            field="rejectedHours"
            header="Rejected Hours"
            sortable
            className="table-cell"
          />
          <Column
            field="pendingHours"
            header="Pending Hours"
            sortable
            className="table-cell"
          />
          {/* <Column
            field="status"
            header="Status"
            sortable
            className="table-cell"
            body={(rowData) => (
              <span
                className={`status-badge ${
                  rowData.status === "Pending"
                    ? "status-pending"
                    : rowData.status === "Approved"
                    ? "status-approved"
                    : rowData.status === "Rejected"
                    ? "status-rejected"
                    : "status-default"
                }`}
              >
                {rowData.status || "N/A"}
              </span>
            )}
          /> */}
        </DataTable>
      </div>
    );
  };

  console.log(startDate, endDate, "start and end date in table component");

  return (
    <div className="table-wrapper">
      <Toast ref={toast} />
      <TimeToolbar
        selectedRows={selectedRows}
        setSelectedRows={setSelectedRows}
        showRejectDialog={showRejectDialog}
        showConfirmDialog={showConfirmDialog}
        setShowConfirmDialog={setShowConfirmDialog}
        setShowRejectDialog={setShowRejectDialog}
        rejectComment={rejectComment}
        setRejectComment={setRejectComment}
        confirmCheckbox={confirmCheckbox}
        setConfirmCheckbox={setConfirmCheckbox}
        selectedUsers={selectedUsers}
        setSelectedUsers={setSelectedUsers}
        userOptions={userOptions}
        timePeriod={timePeriod}
        selectTimePeriod={selectTimePeriod}
        setSelectTimePeriod={setSelectTimePeriod}
        startDate={startDate}
        endDate={endDate}
        setStartDate={setStartDate}
        setEndDate={setEndDate}
        submissions={submissions}
        setSubmissions={setSubmissions}
        setSummary={setSummary}
        groupBy={groupBy}
        setGroupBy={setGroupBy}
        handleApproveReject={handleApproveReject}
        isProcessing={isProcessing}
        getSelectedApprovalIDs={getSelectedApprovalIDs}
        setLoading={setLoading}
        refreshData={refreshData}
        toast={toast}
        exportCSV={exportCSV}
        exportPdf = {exportPdf}
        exportExcel = {exportExcel}
      />

      {loading ? (
        <Loading />
      ) : error ? (
        <p className="error-text">{error}</p>
      ) : (
        <>
          {(role === "Manager" || role === "Admin" || role === "super admin") && (
            <div className="card">
              <DataTable
                value={hierarchicalData}
                expandedRows={expandedRows}
                onRowToggle={(e) => setExpandedRows(e.data)}
                rowExpansionTemplate={userRowExpansionTemplate}
                selectionMode="checkbox"
                selection={selectedRows}
                onSelectionChange={onSelectionChange}
                dataKey="key"
                paginator
                rows={10}
                rowsPerPageOptions={[10, 15, 20, 25]}
                stripedRows
                globalFilter={globalFilter}
                removableSort
                responsiveLayout="scroll"
                className="main-table"
                onRowMouseEnter={(e) => setHoveredRow(e.data?.key)}
                onRowMouseLeave={() => setHoveredRow(null)}
              >
                <Column expander style={{ width: "3em" }} />
                <Column
                  selectionMode="multiple"
                  headerStyle={{ width: "3rem", padding: "0.5rem" }}
                  bodyStyle={{ padding: "0.5rem" }}
                />
                <Column
                  field="userName"
                  header="User Name"
                  sortable
                  className="table-cell"
                />
                <Column
                  field="weeklySubmitted"
                  header="Submitted Hours"
                  sortable
                  className="table-cell"
                />
                <Column
            field="regularHours"
            header="Regular Hours"
            sortable
            className="table-cell"
          />
          <Column
            field="overtimehours"
            header="Overtime Hours"
            sortable
            className="table-cell"
          />
                <Column
                  field="weeklyApproved"
                  header="Approved Hours"
                  sortable
                  className="table-cell"
                />
                <Column
                  field="weeklyRejected"
                  header="Rejected Hours"
                  sortable
                  className="table-cell"
                />
                <Column
                  field="weeklyPending"
                  header="Pending Hours"
                  sortable
                  className="table-cell"
                />
                {/* <Column
                  field="status"
                  header="Status"
                  sortable
                  className="table-cell"
                  body={(rowData) => (
                    <span
                      className={`status-badge ${
                        rowData.status === "Pending"
                          ? "status-pending"
                          : rowData.status === "Approved"
                          ? "status-approved"
                          : rowData.status === "Rejected"
                          ? "status-rejected"
                          : "status-default"
                      }`}
                    >
                      {rowData.status}
                    </span>
                  )}
                /> */}
                {/* <Column
                  header="Actions"
                  body={(rowData) => (
                    <div
                      className="actions-container"
                      style={{
                        visibility:
                          hoveredRow === rowData.key ? "visible" : "hidden",
                      }}
                    >
                      <button
                        className="expand-button action-button"
                        onClick={() => navigate(`/detailed/${rowData.userID}`)}
                      >
                        <i
                          id={`view-${rowData.userID}`}
                          className="pi pi-external-link"
                          data-pr-tooltip="View Details"
                        />
                      </button>
                    </div>
                  )}
                /> */}
              </DataTable>
              <Tooltip
                key={hoveredRow}
                target=".action-button"
                content="View Details"
                position="top"
                appendTo="self"
                showDelay={100}
              />
            </div>
          )}

          {role === "User" && (
            <div className="card">
              <DataTable
                value={hierarchicalData}
                expandedRows={expandedRows}
                onRowToggle={(e) => setExpandedRows(e.data)}
                rowExpansionTemplate={userRowExpansionTemplate}
                dataKey="key"
                paginator
                rows={10}
                rowsPerPageOptions={[10, 15, 20, 25]}
                stripedRows
                globalFilter={globalFilter}
                removableSort
                responsiveLayout="scroll"
                className="main-table"
              >
                <Column expander style={{ width: "3em" }} />
                <Column
                  field="userName"
                  header="User Name"
                  sortable
                  filter
                  className="table-cell"
                />
                <Column
                  field="weeklySubmitted"
                  header="Submitted Hours"
                  sortable
                  className="table-cell"
                />
                <Column
            field="regularHours"
            header="Regular Hours"
            sortable
            className="table-cell"
          />
          <Column
            field="overtimehours"
            header="Overtime Hours"
            sortable
            className="table-cell"
          />
                <Column
                  field="weeklyApproved"
                  header="Approved Hours"
                  sortable
                  className="table-cell"
                />
                <Column
                  field="weeklyRejected"
                  header="Rejected Hours"
                  sortable
                  className="table-cell"
                />
                <Column
                  field="weeklyPending"
                  header="Pending Hours"
                  sortable
                  className="table-cell"
                />
                <Column
                  field="status"
                  header="Status"
                  sortable
                  className="table-cell"
                  body={(rowData) => (
                    <span
                      className={`status-badge ${
                        rowData.status === "Pending"
                          ? "status-pending"
                          : rowData.status === "Approved"
                          ? "status-approved"
                          : rowData.status === "Rejected"
                          ? "status-rejected"
                          : "status-default"
                      }`}
                    >
                      {rowData.status}
                    </span>
                  )}
                />
              </DataTable>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default TableComponent;
