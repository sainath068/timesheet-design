import React, { useState, useEffect } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Checkbox } from "primereact/checkbox";
import { Button } from "primereact/button";
import { InputSwitch } from "primereact/inputswitch";
import { Dropdown } from "primereact/dropdown";
import { Dialog } from "primereact/dialog";
import { InputTextarea } from "primereact/inputtextarea";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { FilterMatchMode } from "primereact/api";
import { Box } from "@mui/material";
import "./Detailed.css";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import TimeToolbar from "../Approvals/TimeToolbar";
import { Toolbar } from "primereact/toolbar";
import { useSelector } from "react-redux";
import {
  getTimeSummary,
  approveOrRejectTimeEntry,
} from "../../Services/Api_Services";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import Loading from "../../Components/Loading";
import { startOfWeek, addDays, format } from "date-fns";

export default function DetailedDataTable() {
  const [logs, setLogs] = useState([]);
  const [selectedLogs, setSelectedLogs] = useState([]);
  const [expandedRows, setExpandedRows] = useState([]);
  const [includePending, setIncludePending] = useState(true);
  const [rejectDialogVisible, setRejectDialogVisible] = useState(false);
  const [rejectDialogData, setRejectDialogData] = useState(null);
  const [rejectComment, setRejectComment] = useState("");
  const [notifyViaEmail, setNotifyViaEmail] = useState(true);
  const [batchRejectComment, setBatchRejectComment] = useState("");
  const [batchRejectDialogVisible, setBatchRejectDialogVisible] =
    useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const timePeriod = [
    { name: "This week", code: "TW" },
    { name: "last week", code: "LW" },
    { name: "This month", code: "TM" },
    { name: "last month", code: "LM" },
    { name: "custom", code: "CSTM" },
  ];

  const [selectTimePeriod, setSelectTimePeriod] = useState({
    name: "This week",
    code: "TW",
  });
  //  const [startDate, setStartDate] = useState(() => {
  //  const today = new Date();
  //    return format(startOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd");
  // });
  // const [endDate, setEndDate] = useState(() => {
  // const today = new Date();
  //   return format(addDays(startOfWeek(today, { weekStartsOn: 1 }), 4), "yyyy-MM-dd");
  // });
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  const [filters, setFilters] = useState({
    day: { value: null, matchMode: FilterMatchMode.CONTAINS },
    user: { value: null, matchMode: FilterMatchMode.CONTAINS },
    client: { value: null, matchMode: FilterMatchMode.CONTAINS },
    project: { value: null, matchMode: FilterMatchMode.CONTAINS },
    task: { value: null, matchMode: FilterMatchMode.CONTAINS },
    totalHours: { value: null, matchMode: FilterMatchMode.CONTAINS },
    approvalStatus: { value: null, matchMode: FilterMatchMode.EQUALS },
  });

  const { accessToken } = useSelector((state) => state.auth);
  const location = useLocation();
  const { userId } = useParams();
  const navigate = useNavigate();

  const approvalStatusOptions = [
    { label: "All", value: null },
    { label: "Pending", value: "Pending" },
    { label: "Approved", value: "Approved" },
    { label: "Rejected", value: "Rejected" },
  ];

  const fetchTimeSummary = async () => {
    if (!accessToken) {
      setError("No access token available. Please log in again.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const payload = {
        action: "gettimesummary",
        startDate,
        endDate,
        filters: {
          includePending,
        },
      };
      const response = await getTimeSummary(accessToken, payload);

      if (
        response.success &&
        response.data &&
        response.data &&
        Array.isArray(response.data.summary)
      ) {
        const transformedData = transformSummaryData(response.data.summary);
        setLogs(transformedData);
      } else {
        throw new Error("Failed to fetch time summary or invalid data format");
      }
    } catch (error) {
      console.error("Fetch Time Summary Error:", error.message);
      setError(error.message || "Failed to fetch time summary");
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const transformSummaryData = (summary) => {
    const daysMap = new Map();

    summary.forEach((userNode) => {
      userNode.children?.forEach((clientNode) => {
        clientNode.children?.forEach((projectNode) => {
          projectNode.children?.forEach((taskNode) => {
            const { user } = userNode.data;
            const { client } = clientNode.data;
            const { project } = projectNode.data;
            const { task } = taskNode.data;
            const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
            days.forEach((day, index) => {
              const taskHours = taskNode.data[day]?.hours || "0:00";
              const approvals = taskNode.data[day]?.approvals || [];
              if (taskHours !== "0:00") {
                const date = new Date(startDate);
                date.setDate(date.getDate() + index);
                const formattedDate = date.toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                });
                if (!daysMap.has(formattedDate)) {
                  daysMap.set(formattedDate, {
                    day: formattedDate,
                    totalHours: "0:00:00",
                    users: [],
                  });
                }
                const dayData = daysMap.get(formattedDate);
                const [hours, minutes] = taskHours.split(":").map(Number);
                const formattedHours = `${hours}:${minutes
                  .toString()
                  .padStart(2, "0")}:00`;
                dayData.users.push({
                  user,
                  client,
                  project,
                  task,
                  totalHours: formattedHours,
                  approvalStatus:
                    approvals.length > 0
                      ? "Pending"
                      : taskNode.data[day]?.status || "Pending", // Use API status if available, else default to "Pending"
                  approvalIDs: approvals,
                });
                const totalSeconds = dayData.users.reduce((sum, u) => {
                  const [h, m, s] = u.totalHours.split(":").map(Number);
                  return sum + h * 3600 + m * 60 + s;
                }, 0);
                const totalHours = Math.floor(totalSeconds / 3600);
                const totalMinutes = Math.floor((totalSeconds % 3600) / 60);
                const totalSecondsRemaining = totalSeconds % 60;
                dayData.totalHours = `${totalHours}:${totalMinutes
                  .toString()
                  .padStart(2, "0")}:${totalSecondsRemaining
                  .toString()
                  .padStart(2, "0")}`;
              }
            });
          });
        });
      });
    });

    return Array.from(daysMap.values());
  };

  useEffect(() => {
    if (startDate && endDate) {
      fetchTimeSummary();
    }

    setSelectedLogs([]);
    setExpandedRows([]);
    setFilters({
      day: { value: null, matchMode: FilterMatchMode.CONTAINS },
      user: { value: null, matchMode: FilterMatchMode.CONTAINS },
      client: { value: null, matchMode: FilterMatchMode.CONTAINS },
      project: { value: null, matchMode: FilterMatchMode.CONTAINS },
      task: { value: null, matchMode: FilterMatchMode.CONTAINS },
      totalHours: { value: null, matchMode: FilterMatchMode.CONTAINS },
      approvalStatus: { value: null, matchMode: FilterMatchMode.EQUALS },
    });

    return () => {
      setLogs([]);
      setSelectedLogs([]);
      setExpandedRows([]);
      setError(null);
      setLoading(false);
    };
  }, [
    startDate,
    endDate,
    includePending,
    accessToken,
    location.pathname,
    userId,
  ]);

  useEffect(() => {
    if (error?.includes("log in")) {
      navigate("/");
    }
  }, [error, navigate]);

  const exportCSV = () => {
    const headers = [
      "Date",
      "User",
      "Client",
      "Project",
      "Task",
      "Total Hours",
      "Approval Status",
    ];
    const body = logs.flatMap((day) =>
      day.users.map((u) => [
        day.day,
        u.user,
        u.client,
        u.project,
        u.task,
        u.totalHours,
        u.approvalStatus,
      ])
    );
    const csv =
      headers.join(",") +
      "\n" +
      body.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "timelogs.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = () => {
    const doc = new jsPDF();
    autoTable(doc, {
      head: [
        ["Day", "User", "Client", "Project", "Task", "Total Hours", "Approval"],
      ],
      body: logs.flatMap((day) =>
        day.users.map((u) => [
          day.day,
          u.user,
          u.client,
          u.project,
          u.task,
          u.totalHours,
          u.approvalStatus,
        ])
      ),
    });
    doc.save("timelogs.pdf");
  };

  const exportExcel = () => {
    import("xlsx").then((xlsx) => {
      const worksheet = xlsx.utils.json_to_sheet(
        logs.flatMap((day) =>
          day.users.map((user) => ({
            Date: day.day,
            User: user.user,
            Client: user.client,
            Project: user.project,
            Task: user.task,
            "Total Hours": user.totalHours,
            "Approval Status": user.approvalStatus,
          }))
        )
      );
      const workbook = { Sheets: { data: worksheet }, SheetNames: ["data"] };
      const excelBuffer = xlsx.write(workbook, {
        bookType: "xlsx",
        type: "array",
      });
      import("file-saver").then((module) => {
        const saveAs = module.default; // Use default export for saveAs
        saveAs(
          new Blob([excelBuffer], { type: "application/octet-stream" }),
          "timelogs.xlsx"
        );
      });
    });
  };

  const handleApproveSelected = async () => {
    confirmDialog({
      message: `Are you sure you want to approve ${selectedLogs.length} timelog entries?`,
      header: "Confirm Approval",
      icon: "pi pi-check-circle",
      acceptLabel: "Yes",
      rejectLabel: "No",
      accept: async () => {
        try {
          const approvalIDs = selectedLogs.flatMap((log) => log.approvalIDs);
          const payload = {
            action: "update",
            approvalIDs,
            status: "Approved",
            comment: "",
          };
          const response = await approveOrRejectTimeEntry(accessToken, payload);
          if (response.data) {
            setLogs(
              logs.map((day) => ({
                ...day,
                users: day.users.map((user) =>
                  selectedLogs.includes(user)
                    ? { ...user, approvalStatus: "Approved", approvalIDs: [] }
                    : user
                ),
              }))
            );
            setSelectedLogs([]);
          }
        } catch (error) {
          console.error("Error approving time entries:", error);
        }
      },
      reject: () => {},
    });
  };

  const handleRejectSelected = () => {
    setBatchRejectDialogVisible(true);
  };

  const handleBatchRejectConfirm = async () => {
    if (batchRejectComment.trim()) {
      try {
        const approvalIDs = selectedLogs.flatMap((log) => log.approvalIDs);
        const payload = {
          action: "update",
          approvalIDs,
          status: "Rejected",
          comment: batchRejectComment,
        };
        const response = await approveOrRejectTimeEntry(accessToken, payload);
        if (response.data) {
          const updatedLogs = logs.map((day) => ({
            ...day,
            users: day.users.map((user) =>
              selectedLogs.includes(user)
                ? {
                    ...user,
                    approvalStatus: "Rejected",
                    rejectionComment: batchRejectComment,
                    approvalIDs: [],
                  }
                : user
            ),
          }));
          setLogs(updatedLogs);
          if (notifyViaEmail) {
            console.log(
              `Sending email notifications for ${selectedLogs.length} rejected logs`
            );
          }
          setSelectedLogs([]);
          setBatchRejectDialogVisible(false);
          setBatchRejectComment("");
          setNotifyViaEmail(true);
        }
      } catch (error) {
        console.error("Error rejecting time entries:", error);
      }
    } else {
      alert("Please provide a rejection comment.");
    }
  };

  const handleDeleteSelected = () => {
    confirmDialog({
      message: `Are you sure you want to delete ${selectedLogs.length} timelog entries?`,
      header: "Confirm Deletion",
      icon: "pi pi-exclamation-triangle",
      acceptLabel: "Yes",
      rejectLabel: "No",
      accept: () => {
        setLogs(
          logs.map((day) => ({
            ...day,
            users: day.users.filter((user) => !selectedLogs.includes(user)),
          }))
        );
        setSelectedLogs([]);
      },
      reject: () => {},
    });
  };

  const handleApproveClick = async (rowData, isTopLevel = false) => {
    confirmDialog({
      message: `Are you sure you want to approve the timelog${
        isTopLevel ? "s for this day" : ` for ${rowData.user}`
      }?`,
      header: "Confirm Approval",
      icon: "pi pi-check-circle",
      acceptLabel: "Yes",
      rejectLabel: "No",
      accept: async () => {
        try {
          const approvalIDs = isTopLevel
            ? rowData.users.flatMap((user) => user.approvalIDs)
            : rowData.approvalIDs;
          const payload = {
            action: "update",
            approvalIDs,
            status: "Approved",
            comment: "",
          };
          const response = await approveOrRejectTimeEntry(accessToken, payload);
          if (response.data) {
            if (isTopLevel) {
              setLogs(
                logs.map((day) =>
                  day === rowData
                    ? {
                        ...day,
                        users: day.users.map((u) => ({
                          ...u,
                          approvalStatus: "Approved",
                          approvalIDs: [],
                        })),
                      }
                    : day
                )
              );
            } else {
              setLogs(
                logs.map((day) => ({
                  ...day,
                  users: day.users.map((u) =>
                    u === rowData
                      ? { ...u, approvalStatus: "Approved", approvalIDs: [] }
                      : u
                  ),
                }))
              );
            }
          }
        } catch (error) {
          console.error("Error approving time entry:", error);
        }
      },
      reject: () => {},
    });
  };

  const handleRejectClick = (rowData, isTopLevel = false) => {
    setRejectDialogData({ ...rowData, isTopLevel });
    setRejectDialogVisible(true);
  };

  const handleRejectConfirm = async () => {
    if (rejectDialogData && rejectComment.trim()) {
      try {
        const { isTopLevel } = rejectDialogData;
        const approvalIDs = isTopLevel
          ? rejectDialogData.users.flatMap((user) => user.approvalIDs)
          : rejectDialogData.approvalIDs;
        const payload = {
          action: "update",
          approvalIDs,
          status: "Rejected",
          comment: rejectComment,
        };
        const response = await approveOrRejectTimeEntry(accessToken, payload);
        if (response.data) {
          if (isTopLevel) {
            setLogs(
              logs.map((day) =>
                day === rejectDialogData
                  ? {
                      ...day,
                      users: day.users.map((u) => ({
                        ...u,
                        approvalStatus: "Rejected",
                        rejectionComment: rejectComment,
                        approvalIDs: [],
                      })),
                    }
                  : day
              )
            );
          } else {
            setLogs(
              logs.map((day) => ({
                ...day,
                users: day.users.map((u) =>
                  u === rejectDialogData
                    ? {
                        ...u,
                        approvalStatus: "Rejected",
                        rejectionComment: rejectComment,
                        approvalIDs: [],
                      }
                    : u
                ),
              }))
            );
          }
          if (notifyViaEmail) {
            console.log(
              `Sending email notification for rejection of ${
                isTopLevel
                  ? "all logs for this day"
                  : `${rejectDialogData.user}'s log`
              }`
            );
          }
          setRejectDialogVisible(false);
          setRejectComment("");
          setNotifyViaEmail(true);
        }
      } catch (error) {
        console.error("Error rejecting time entry:", error);
      }
    } else {
      alert("Please provide a rejection comment.");
    }
  };

  const approvalBody = (rowData, isTopLevel = false) => {
    if (isTopLevel) {
      const statuses = [...new Set(rowData.users.map((u) => u.approvalStatus))];
      if (statuses.length === 1 && statuses[0] === "Pending") {
        return (
          <div className="flex gap-2">
            <Button
              icon="pi pi-thumbs-up"
              className="p-button-text p-button-sm"
              onClick={() => handleApproveClick(rowData, true)}
            />
            <Button
              icon="pi pi-thumbs-down"
              className="p-button-text p-button-sm"
              onClick={() => handleRejectClick(rowData, true)}
            />
          </div>
        );
      }
      return <span>{statuses.length === 1 ? statuses[0] : "Mixed"}</span>;
    } else {
      if (rowData.approvalStatus === "Pending") {
        return (
          <div className="flex gap-2">
            <Button
              icon="pi pi-thumbs-up"
              className="p-button-text p-button-sm"
              onClick={() => handleApproveClick(rowData)}
            />
            <Button
              icon="pi pi-thumbs-down"
              className="p-button-text p-button-sm"
              onClick={() => handleRejectClick(rowData)}
            />
          </div>
        );
      }
      return <span>{rowData.approvalStatus}</span>;
    }
  };

  const approvalFilterTemplate = (options) => (
    <Dropdown
      value={options.value}
      options={approvalStatusOptions}
      onChange={(e) => options.filterApplyCallback(e.value)}
      placeholder="All"
      className="p-column-filter"
    />
  );

  const getFilterOptions = (field) => {
    const uniqueValues = [
      ...new Set(logs.flatMap((day) => day.users.map((item) => item[field]))),
    ];
    return [
      { label: "All", value: null },
      ...uniqueValues.map((value) => ({ label: value, value })),
    ];
  };

  const leftToolbarTemplate = () => (
    <div className="flex align-items-center gap-2">
      <TimeToolbar
        selectTimePeriod={selectTimePeriod}
        setSelectTimePeriod={setSelectTimePeriod}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        timePeriod={timePeriod}
      />
      {selectedLogs.length > 0 && (
        <>
          <Button
            label={`${selectedLogs.length} Selected`}
            className="p-button-info"
            style={{ padding: "0.5rem", backgroundColor: "#2196f3" }}
          />
          <Button
            icon="pi pi-thumbs-up"
            severity="success"
            style={{
              background:
                selectedLogs.length > 1 &&
                selectedLogs.every((log) => log.approvalStatus === "Pending")
                  ? "#28a745"
                  : "#adb5bd",
              border: "none",
              padding: "0.5rem",
              cursor:
                selectedLogs.length > 1 &&
                selectedLogs.every((log) => log.approvalStatus === "Pending")
                  ? "pointer"
                  : "not-allowed",
            }}
            disabled={
              !(
                selectedLogs.length > 1 &&
                selectedLogs.every((log) => log.approvalStatus === "Pending")
              )
            }
            onClick={handleApproveSelected}
            tooltip="Approve Selected"
            tooltipOptions={{ position: "bottom" }}
          />
          <Button
            icon="pi pi-thumbs-down"
            severity="danger"
            style={{
              background:
                selectedLogs.length > 1 &&
                selectedLogs.every((log) => log.approvalStatus === "Pending")
                  ? "#dc3545"
                  : "#adb5bd",
              border: "none",
              padding: "0.5rem",
              cursor:
                selectedLogs.length > 1 &&
                selectedLogs.every((log) => log.approvalStatus === "Pending")
                  ? "pointer"
                  : "not-allowed",
            }}
            disabled={
              !(
                selectedLogs.length > 1 &&
                selectedLogs.every((log) => log.approvalStatus === "Pending")
              )
            }
            onClick={handleRejectSelected}
            tooltip="Reject Selected"
            tooltipOptions={{ position: "bottom" }}
          />
          <Button
            icon="pi pi-trash"
            severity="danger"
            style={{
              background: "#dc3545",
              border: "none",
              padding: "0.5rem",
            }}
            onClick={handleDeleteSelected}
            tooltip="Delete Selected"
            tooltipOptions={{ position: "bottom" }}
          />
        </>
      )}
    </div>
  );

  const rightToolbarTemplate = () => (
    <div className="flex align-items-center gap-2">
      <InputSwitch
        checked={includePending}
        onChange={(e) => setIncludePending(e.value)}
        tooltip="Include Pending"
        tooltipOptions={{ position: "bottom" }}
      />
      <Button
        icon="pi pi-file"
        tooltip="Export CSV"
        tooltipOptions={{ position: "bottom" }}
        onClick={exportCSV}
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

  const dayRowExpansionTemplate = (data) => (
    <DataTable
      value={data.users}
      tableStyle={{ minWidth: "100%" }}
      className="day-row-table"
      filters={{
        user: {
          value: filters.user?.value,
          matchMode: FilterMatchMode.CONTAINS,
        },
        client: {
          value: filters.client?.value,
          matchMode: FilterMatchMode.CONTAINS,
        },
        project: {
          value: filters.project?.value,
          matchMode: FilterMatchMode.CONTAINS,
        },
        task: {
          value: filters.task?.value,
          matchMode: FilterMatchMode.CONTAINS,
        },
        totalHours: {
          value: filters.totalHours?.value,
          matchMode: FilterMatchMode.CONTAINS,
        },
        approvalStatus: {
          value: filters.approvalStatus?.value,
          matchMode: FilterMatchMode.EQUALS,
        },
      }}
      filterDisplay="menu"
      onFilter={(e) => setFilters((prev) => ({ ...prev, ...e.filters }))}
      globalFilterFields={[
        "user",
        "client",
        "project",
        "task",
        "approvalStatus",
      ]}
    >
      <Column style={{ width: "3rem" }} /> {/* Placeholder for expander */}
      <Column
        body={(rowData) => (
          <Checkbox
            checked={selectedLogs.includes(rowData)}
            onChange={(e) => {
              if (e.checked) {
                setSelectedLogs([...selectedLogs, rowData]);
              } else {
                setSelectedLogs(selectedLogs.filter((log) => log !== rowData));
              }
            }}
          />
        )}
        style={{ width: "60px", minWidth: "60px" }}
      />
      <Column
        field="day"
        header="Date"
        body={() => ""}
        style={{ width: "160px", minWidth: "160px" }}
      />
      <Column
        field="user"
        header="User"
        filter
        filterElement={(options) => (
          <Dropdown
            value={options.value}
            options={getFilterOptions("user")}
            onChange={(e) => options.filterApplyCallback(e.value)}
            placeholder="All"
            className="p-column-filter"
          />
        )}
        filterMatchMode="contains"
        showFilterMenu={false}
        style={{ width: "160px", minWidth: "160px" }}
      />
      <Column
        field="client"
        header="Client"
        filter
        filterElement={(options) => (
          <Dropdown
            value={options.value}
            options={getFilterOptions("client")}
            onChange={(e) => options.filterApplyCallback(e.value)}
            placeholder="All"
            className="p-column-filter"
          />
        )}
        filterMatchMode="contains"
        showFilterMenu={false}
        style={{ width: "160px", minWidth: "160px" }}
      />
      <Column
        field="project"
        header="Project"
        filter
        filterElement={(options) => (
          <Dropdown
            value={options.value}
            options={getFilterOptions("project")}
            onChange={(e) => options.filterApplyCallback(e.value)}
            placeholder="All"
            className="p-column-filter"
          />
        )}
        filterMatchMode="contains"
        showFilterMenu={false}
        style={{ width: "160px", minWidth: "160px" }}
      />
      <Column
        field="task"
        header="Task"
        filter
        filterElement={(options) => (
          <Dropdown
            value={options.value}
            options={getFilterOptions("task")}
            onChange={(e) => options.filterApplyCallback(e.value)}
            placeholder="All"
            className="p-column-filter"
          />
        )}
        filterMatchMode="contains"
        showFilterMenu={false}
        style={{ width: "160px", minWidth: "160px" }}
      />
      <Column
        field="totalHours"
        header="Total Hours"
        filter
        style={{ width: "160px", minWidth: "160px" }}
      />
      <Column
        field="approvalStatus"
        header="Approval Status"
        body={(rowData) => approvalBody(rowData, false)}
        filter
        filterElement={approvalFilterTemplate}
        style={{ width: "160px", minWidth: "160px" }}
      />
    </DataTable>
  );

  const rejectDialogFooter = (
    <div>
      <Button
        label="Cancel"
        onClick={() => {
          setRejectDialogVisible(false);
          setRejectComment("");
          setNotifyViaEmail(true);
        }}
        className="p-button-text"
      />
      <Button label="Confirm" onClick={handleRejectConfirm} />
    </div>
  );

  const batchRejectDialogFooter = (
    <div>
      <Button
        label="Cancel"
        onClick={() => {
          setBatchRejectDialogVisible(false);
          setBatchRejectComment("");
          setNotifyViaEmail(true);
        }}
        className="p-button-text"
      />
      <Button label="Confirm" onClick={handleBatchRejectConfirm} />
    </div>
  );

  return (
    <div className="detailed-report">
      <Box
        sx={{
          padding: "0.75rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.5rem",
        }}
      >
        <h3 style={{ margin: "0 0 0.5rem 0" }}>Detailed</h3>

        {error && <div>Error: {error}</div>}
        <ConfirmDialog />
        <Dialog
          header="Reject Log"
          visible={rejectDialogVisible}
          style={{ width: "40vw" }}
          footer={rejectDialogFooter}
          onHide={() => {
            setRejectDialogVisible(false);
            setRejectComment("");
            setNotifyViaEmail(true);
          }}
        >
          <div className="p-field">
            <label htmlFor="comment" className="p-d-block">
              Comment <span style={{ color: "red" }}>*</span>
            </label>
            <InputTextarea
              id="comment"
              value={rejectComment}
              onChange={(e) => setRejectComment(e.target.value)}
              rows={3}
              style={{ width: "100%" }}
              placeholder="Insert a comment. It will be visible to all owners of selected logs."
            />
          </div>
          <div className="p-field-checkbox p-mt-2">
            <Checkbox
              inputId="checkbox"
              checked={notifyViaEmail}
              onChange={(e) => setNotifyViaEmail(e.checked)}
            />
            <label htmlFor="checkbox" className="p-ml-2">
              Notify via email
            </label>
          </div>
          <p style={{ fontSize: "0.9rem", color: "#555" }}>
            Email notification will be sent to selected users for each time log.
          </p>
        </Dialog>
        <Dialog
          header="Reject Selected Logs"
          visible={batchRejectDialogVisible}
          style={{ width: "40vw" }}
          footer={batchRejectDialogFooter}
          onHide={() => {
            setBatchRejectDialogVisible(false);
            setBatchRejectComment("");
            setNotifyViaEmail(true);
          }}
        >
          <div className="p-field">
            <label htmlFor="batch-comment" className="p-d-block">
              Comment <span style={{ color: "red" }}>*</span>
            </label>
            <InputTextarea
              id="batch-comment"
              value={batchRejectComment}
              onChange={(e) => setBatchRejectComment(e.target.value)}
              rows={3}
              style={{ width: "100%" }}
              placeholder="Insert a comment. It will be visible to all owners of selected logs."
            />
          </div>
          <div className="p-field-checkbox p-mt-2">
            <Checkbox
              inputId="batch-checkbox"
              checked={notifyViaEmail}
              onChange={(e) => setNotifyViaEmail(e.checked)}
            />
            <label htmlFor="batch-checkbox" className="p-ml-2">
              Notify via email
            </label>
          </div>
          <p style={{ fontSize: "0.9rem", color: "#555" }}>
            Email notification will be sent to selected users for each time log.
          </p>
        </Dialog>
        <Toolbar
          left={leftToolbarTemplate}
          right={rightToolbarTemplate}
          style={{ fontSize: "12px" }}
        />
        {loading ? (
          <Loading />
        ) : (
          <DataTable
            value={logs}
            paginator
            rows={5}
            filters={{
              day: {
                value: filters.day?.value,
                matchMode: FilterMatchMode.CONTAINS,
              },
              user: {
                value: filters.user?.value,
                matchMode: FilterMatchMode.CONTAINS,
              },
              client: {
                value: filters.client?.value,
                matchMode: FilterMatchMode.CONTAINS,
              },
              project: {
                value: filters.project?.value,
                matchMode: FilterMatchMode.CONTAINS,
              },
              task: {
                value: filters.task?.value,
                matchMode: FilterMatchMode.CONTAINS,
              },
              approvalStatus: {
                value: filters.approvalStatus?.value,
                matchMode: FilterMatchMode.EQUALS,
              },
            }}
            filterDisplay="menu"
            onFilter={(e) => setFilters((prev) => ({ ...prev, ...e.filters }))}
            globalFilterFields={[
              "user",
              "client",
              "project",
              "task",
              "approvalStatus",
            ]}
            dataKey="day"
            expandedRows={expandedRows}
            onRowToggle={(e) => setExpandedRows(e.data)}
            rowExpansionTemplate={dayRowExpansionTemplate}
            tableStyle={{ minWidth: "100%" }}
            className="top-level-table"
          >
            <Column
              body={(rowData) => (
                <Checkbox
                  checked={rowData.users.every((user) =>
                    selectedLogs.includes(user)
                  )}
                  onChange={(e) => {
                    if (e.checked) {
                      setSelectedLogs([...selectedLogs, ...rowData.users]);
                    } else {
                      setSelectedLogs(
                        selectedLogs.filter(
                          (log) => !rowData.users.includes(log)
                        )
                      );
                    }
                  }}
                  tooltip={`Select all users for ${rowData.day}`}
                />
              )}
              style={{ width: "60px", minWidth: "60px" }}
            />
            <Column expander style={{ width: "3rem" }} />
            <Column
              field="day"
              header="Date"
              sortable
              filter
              style={{ width: "160px", minWidth: "160px" }}
            />
            <Column
              field="user"
              header="User"
              filter
              filterElement={(options) => (
                <Dropdown
                  value={options.value}
                  options={getFilterOptions("user")}
                  onChange={(e) => options.filterApplyCallback(e.value)}
                  placeholder="All"
                  className="p-column-filter"
                />
              )}
              filterMatchMode="contains"
              showFilterMenu={false}
              style={{ width: "160px", minWidth: "160px" }}
              body={() => ""}
            />
            <Column
              field="client"
              header="Client"
              filter
              filterElement={(options) => (
                <Dropdown
                  value={options.value}
                  options={getFilterOptions("client")}
                  onChange={(e) => options.filterApplyCallback(e.value)}
                  placeholder="All"
                  className="p-column-filter"
                />
              )}
              filterMatchMode="contains"
              showFilterMenu={false}
              style={{ width: "120px", minWidth: "120px" }}
              body={() => ""}
            />
            <Column
              field="project"
              header="Project"
              filter
              filterElement={(options) => (
                <Dropdown
                  value={options.value}
                  options={getFilterOptions("project")}
                  onChange={(e) => options.filterApplyCallback(e.value)}
                  placeholder="All"
                  className="p-column-filter"
                />
              )}
              filterMatchMode="contains"
              showFilterMenu={false}
              style={{ width: "160px", minWidth: "160px" }}
              body={() => ""}
            />
            <Column
              field="task"
              header="Task"
              filter
              filterElement={(options) => (
                <Dropdown
                  value={options.value}
                  options={getFilterOptions("task")}
                  onChange={(e) => options.filterApplyCallback(e.value)}
                  placeholder="All"
                  className="p-column-filter"
                />
              )}
              showFilterMenu={false}
              style={{ width: "160px", minWidth: "160px" }}
              body={() => ""}
            />
            <Column
              field="totalHours"
              header="Total Hours"
              sortable
              style={{ width: "160px", minWidth: "160px" }}
            />
            <Column
              field="approvalStatus"
              header="Approval Status"
              body={(rowData) => approvalBody(rowData, true)}
              sortable
              filter
              filterElement={approvalFilterTemplate}
              style={{ width: "160px", minWidth: "160px" }}
            />
          </DataTable>
        )}
      </Box>
    </div>
  );
}
