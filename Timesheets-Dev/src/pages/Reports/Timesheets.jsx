import React, { useState, useEffect, useRef } from "react";
import { InputSwitch } from "primereact/inputswitch";
import { Dropdown } from "primereact/dropdown";
import { TreeTable } from "primereact/treetable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Box } from "@mui/material";
import { Toast } from "primereact/toast";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { getTimeSummary } from "../../Services/Api_Services";
import TimeToolbar from "../Approvals/TimeToolbar";
import "./Timesheets.css";
import { useSelector } from "react-redux";
import Loading from "../../Components/Loading";
import {
  startOfWeek,
  addDays,
  format,
  subWeeks,
  startOfMonth,
  endOfMonth,
  subMonths,
} from "date-fns";

const Timesheets = () => {
  const [includePending, setIncludePending] = useState(true);
  const [filters, setFilters] = useState({
    user: "",
    client: "",
    project: "",
    task: "",
  });
  const [timeData, setTimeData] = useState([]);
  const [dropdownOptionsData, setDropdownOptionsData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const toast = useRef(null);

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

  const [startDate, setStartDate] = useState(() => {
    const today = new Date();
    return format(startOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd");
  });
  const [endDate, setEndDate] = useState(() => {
    const today = new Date();
    return format(
      addDays(startOfWeek(today, { weekStartsOn: 1 }), 6),
      "yyyy-MM-dd"
    );
  });

  const [dropdownOptions, setDropdownOptions] = useState({
    users: [{ label: "Select User", value: "" ,disabled: true }],
    clients: [{ label: "Select Client", value: "" ,disabled: true }],
    projects: [{ label: "Select Project", value: "", disabled: true }],
    tasks: [{ label: "Select Task", value: "" , disabled: true }],
  });
  const { accessToken } = useSelector((state) => state.auth);

  const transformData = (data) => {
    const transformNode = (node, level = 0) => {
      let label;
      if (level === 0) {
        label = node.data.user || "";
      } else if (level === 1) {
        label = node.data.client || "";
      } else if (level === 2) {
        label = node.data.project || "";
      } else if (level === 3) {
        label = node.data.task || "";
      } else {
        label = "";
      }

      const transformedData = {
        ...node.data,
        label,
        mon: node.data.mon?.hours || "0:00",
        tue: node.data.tue?.hours || "0:00",
        wed: node.data.wed?.hours || "0:00",
        thu: node.data.thu?.hours || "0:00",
        fri: node.data.fri?.hours || "0:00",
        sat: node.data.sat?.hours || "0:00",
        sun: node.data.sun?.hours || "0:00",
      };
      return {
        ...node,
        data: transformedData,
        children: node.children?.map((child) =>
          transformNode(child, level + 1)
        ),
      };
    };
    return data.map((node) => transformNode(node, 0));
  };

const fetchTimeSummary = async (isInitialFetch = false) => {
  if (!accessToken) {
    setError("No access token available. Please log in again.");
    setLoading(false);
    return;
  }

  if (!startDate || !endDate) {
    setError("Start date and end date are required.");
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
      filters: isInitialFetch
        ? { includePending }
        : {
            ...Object.fromEntries(
              Object.entries(filters).filter(([_, value]) => value)
            ),
            includePending,
          },
    };
    console.log("API Payload:", payload);
    const response = await getTimeSummary(accessToken, payload);
    console.log("API Response:", response); // Debug API response

    if (
      response.success &&
      response.data &&
      Array.isArray(response.data.summary)
    ) {
      const transformedData = transformData(response.data.summary);
      console.log("Transformed Data:", transformedData); // Debug transformed data
      setDropdownOptionsData(transformedData); // Update dropdown options data
      if (!isInitialFetch) {
        setTimeData(transformedData);
      }
      updateDropdownOptions(transformedData); // Update dropdown options
    } else {
      setTimeData([]);
      setDropdownOptionsData([]); // Clear dropdown options data
      updateDropdownOptions([]); // Reset dropdown options
      setError(response.data.error || "No entries found");
    }
  } catch (error) {
    console.error("Fetch Time Summary Error:", error.message);
    setError(error.message || "Failed to fetch time summary");
    setTimeData([]);
    setDropdownOptionsData([]); // Clear dropdown options data
    updateDropdownOptions([]); // Reset dropdown options
  } finally {
    setLoading(false);
  }
};

const updateDropdownOptions = (summary) => {
  console.log("Updating dropdown options with summary:", summary); // Debug input data

  if (!Array.isArray(summary) || summary.length === 0) {
    setDropdownOptions({
      users: [{ label: "Select User", value: "", disabled: true }],
      clients: [{ label: "Select Client", value: "", disabled: true }],
      projects: [{ label: "Select Project", value: "", disabled: true }],
      tasks: [{ label: "Select Task", value: "", disabled: true }],
    });
    return;
  }

  const users = [
    { label: "Select User", value: "", disabled: true },
    ...[...new Set(summary.map((d) => d.data.user).filter(Boolean))].map(
      (user) => ({
        label: user,
        value: user,
      })
    ),
  ];
  const clients = [
    { label: "Select Client", value: "", disabled: true },
    ...[
      ...new Set(
        summary
          .flatMap((d) => (d.children ? d.children.map((c) => c.data.client) : []))
          .filter(Boolean)
      ),
    ].map((client) => ({ label: client, value: client })),
  ];
  const projects = [
    { label: "Select Project", value: "" ,disabled: true },
    ...[
      ...new Set(
        summary
          .flatMap((d) => (d.children ? d.children : []))
          .flatMap((c) =>
            c.children ? c.children.map((p) => p.data.project) : []
          )
          .filter(Boolean)
      ),
    ].map((project) => ({ label: project, value: project })),
  ];
  const tasks = [
    { label: "Select Task", value: "" ,disabled: true },
    ...[
      ...new Set(
        summary
          .flatMap((d) => (d.children ? d.children : []))
          .flatMap((c) => (c.children ? c.children : []))
          .flatMap((p) => (p.children ? p.children.map((t) => t.data.task) : []))
          .filter(Boolean)
      ),
    ].map((task) => ({ label: task, value: task })),
  ];

  console.log("New Dropdown Options:", { users, clients, projects, tasks }); // Debug new options
  setDropdownOptions({ users, clients, projects, tasks });
};

  useEffect(() => {
    if (startDate && endDate) {
      fetchTimeSummary(true);
    }
  }, [accessToken]);

  useEffect(() => {
    if (startDate && endDate) {
      fetchTimeSummary(false);
    }
  }, [startDate, endDate, includePending, filters, accessToken]);

useEffect(() => {
  const today = new Date();
  let start, end;

  switch (selectTimePeriod.code) {
    case "TW":
      start = startOfWeek(today, { weekStartsOn: 1 });
      end = addDays(start, 6);
      break;
    case "LW":
      const lastWeek = subWeeks(today, 1);
      start = startOfWeek(lastWeek, { weekStartsOn: 1 });
      end = addDays(start, 6);
      break;
    case "TM":
      start = startOfMonth(today);
      end = endOfMonth(today);
      break;
    case "LM":
      const lastMonth = subMonths(today, 1);
      start = startOfMonth(lastMonth);
      end = endOfMonth(lastMonth);
      break;
    case "CSTM":
      return;
    default:
      start = startOfWeek(today, { weekStartsOn: 1 });
      end = addDays(start, 6);
  }

  setStartDate(format(start, "yyyy-MM-dd"));
  setEndDate(format(end, "yyyy-MM-dd"));
  // Reset filters when time period changes
  setFilters({ user: "", client: "", project: "", task: "" });
}, [selectTimePeriod]);

  const handleFilterChange = (filterKey, value) => {
    setFilters({ ...filters, [filterKey]: value });
  };

  const applyFilters = (root) => {
    if (!root?.children) return [root].filter(Boolean);

    if (filters.user && root.data.user !== filters.user) {
      return [];
    }

    let filteredChildren = root.children;

    if (filters.client) {
      filteredChildren = filteredChildren.filter(
        (c) => c.data.client === filters.client
      );
    }

    if (filters.project) {
      filteredChildren = filteredChildren
        .map((c) => ({
          ...c,
          children:
            c.children?.filter((p) => p.data.project === filters.project) || [],
        }))
        .filter((c) => c.children?.length || !c.children);
    }

    if (filters.task) {
      filteredChildren = filteredChildren
        .map((c) => ({
          ...c,
          children:
            c.children
              ?.map((p) => ({
                ...p,
                children:
                  p.children?.filter((t) => t.data.task === filters.task) || [],
              }))
              .filter((p) => p.children?.length || !p.children) || [],
        }))
        .filter((c) => c.children?.length || !c.children);
    }

    filteredChildren = filteredChildren.filter(
      (c) => c.children?.length || (!filters.project && !filters.task)
    );

    return filteredChildren.length ||
      (!filters.client && !filters.project && !filters.task)
      ? [
          {
            ...root,
            children: filteredChildren,
          },
        ]
      : [];
  };

  const calculateGrandTotals = () => {
    const totals = {
      mon: 0,
      tue: 0,
      wed: 0,
      thu: 0,
      fri: 0,
      sat: 0,
      sun: 0,
      grandTotal: 0,
    };
    timeData.forEach((root) => {
      const filtered = applyFilters(root);
      filtered.forEach((node) => {
        totals.grandTotal += parseTimeToHours(node.data.grandTotal || "0:00");
        Object.keys(totals).forEach((key) => {
          if (key !== "grandTotal") {
            totals[key] += parseTimeToHours(node.data[key] || "0:00");
          }
        });
      });
    });
    return {
      ...totals,
      grandTotal: formatHoursToTime(totals.grandTotal),
      mon: formatHoursToTime(totals.mon),
      tue: formatHoursToTime(totals.tue),
      wed: formatHoursToTime(totals.wed),
      thu: formatHoursToTime(totals.thu),
      fri: formatHoursToTime(totals.fri),
      sat: formatHoursToTime(totals.sat),
      sun: formatHoursToTime(totals.sun),
    };
  };

  const parseTimeToHours = (timeStr) => {
    const [hours, minutes] = timeStr.split(":").map(Number);
    return hours + (minutes || 0) / 60;
  };

  const formatHoursToTime = (hours) => {
    const hrs = Math.floor(hours);
    const mins = Math.round((hours - hrs) * 60);
    return `${hrs}:${mins.toString().padStart(2, "0")}`;
  };

  const getDayOffsets = (startDateStr) => {
    if (!startDateStr) return {};
    const startDate = new Date(startDateStr);
    const dayOfWeek = startDate.getDay();
    const offsets = {};
    const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    days.forEach((day, index) => {
      const offset = (index - dayOfWeek + 7) % 7;
      offsets[day] = offset;
    });
    return offsets;
  };

  const dayOffsets = getDayOffsets(startDate);

  const exportColumns = [
    { title: "Label", dataKey: "label" },
    { title: "Grand Total", dataKey: "grandTotal" },
    { title: "Mon", dataKey: "mon" },
    { title: "Tue", dataKey: "tue" },
    { title: "Wed", dataKey: "wed" },
    { title: "Thu", dataKey: "thu" },
    { title: "Fri", dataKey: "fri" },
    { title: "Sat", dataKey: "sat" },
    { title: "Sun", dataKey: "sun" },
  ];

  const flattenData = (node, result = []) => {
    const rowData = { ...node.data };
    result.push(rowData);
    if (node.children) {
      node.children.forEach((child) => flattenData(child, result));
    }
    return result;
  };

  // const exportCSV = () => {
  //   const flatData = timeData.flatMap((node) => flattenData(node));
  //   const csv = [
  //     exportColumns.map((col) => col.title).join(","),
  //     ...flatData.map((row) =>
  //       exportColumns.map((col) => `"${row[col.dataKey] || ""}"`).join(",")
  //     ),
  //   ].join("\n");
  //   const blob = new Blob([csv], { type: "text/csv" });
  //   const url = window.URL.createObjectURL(blob);
  //   const a = document.createElement("a");
  //   a.href = url;
  //   a.download = "timesheets.csv";
  //   a.click();
  //   window.URL.revokeObjectURL(url);
  // };

  // const exportExcel = () => {
  //   import("xlsx").then((xlsx) => {
  //     const flatData = timeData.flatMap((node) => flattenData(node));
  //     const worksheet = xlsx.utils.json_to_sheet(
  //       flatData.map((row) => ({
  //         Label: row.label || "",
  //         "Grand Total": row.grandTotal || "",
  //         Mon: row.mon || "",
  //         Tue: row.tue || "",
  //         Wed: row.wed || "",
  //         Thu: row.thu || "",
  //         Fri: row.fri || "",
  //         Sat: row.sat || "",
  //         Sun: row.sun || "",
  //       }))
  //     );
  //     const workbook = { Sheets: { data: worksheet }, SheetNames: ["data"] };
  //     const excelBuffer = xlsx.write(workbook, {
  //       bookType: "xlsx",
  //       type: "array",
  //     });
  //     import("file-saver").then((module) => {
  //       const saveAs = module.default;
  //       saveAs(
  //         new Blob([excelBuffer], { type: "application/octet-stream" }),
  //         "timesheets.xlsx"
  //       );
  //     });
  //   });
  // };

  // const exportPdf = () => {
  //   const doc = new jsPDF();
  //   const flatData = timeData.flatMap((node) => flattenData(node));
  //   autoTable(doc, {
  //     head: [exportColumns.map((col) => col.title)],
  //     body: flatData.map((row) =>
  //       exportColumns.map((col) => row[col.dataKey] || "")
  //     ),
  //   });
  //   doc.save("timesheets.pdf");
  // };

  
const getExportFilename = (extension) => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = today.toLocaleString('en-US', { month: 'short' });
    const year = today.getFullYear();
    return `timesheets_${month}-${day}-${year}.${extension}`;
  };

  const exportCSV = () => {
    const flatData = timeData.flatMap((node) => flattenData(node));
    if (!flatData || flatData.length === 0) {
      toast.current.show({
        severity: "warn",
        summary: "No Data",
        detail: "No data to export",
        life: 3000,
      });
      return;
    }

    const headers = exportColumns.map(col => `"${col.title}"`).join(",");
    const rows = flatData.map(row =>
      exportColumns.map(col => {
        const value = row[col.dataKey] || "";
        return `"${String(value).replace(/"/g, '""')}"`;
      }).join(",")
    );
    const csvContent = [headers, ...rows].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob (getExportFilename('csv')));
    toast.current.show({
      severity: "success",
      summary: "Export Successful",
      detail: "Data exported as CSV",
      life: 3000,
    });
  };

  const exportExcel = () => {
    import("xlsx").then((xlsx) => {
      const flatData = timeData.flatMap((node) => flattenData(node));
      if (!flatData || flatData.length === 0) {
        toast.current.show({
          severity: "warn",
          summary: "No Data",
          detail: "No data to export",
          life: 3000,
        });
        return;
      }

      const worksheet = xlsx.utils.json_to_sheet(
        flatData.map((row) => ({
          Label: row.label || "",
          "Grand Total": row.grandTotal || "",
          Mon: row.mon || "",
          Tue: row.tue || "",
          Wed: row.wed || "",
          Thu: row.thu || "",
          Fri: row.fri || "",
          Sat: row.sat || "",
          Sun: row.sun || "",
        }))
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
    const flatData = timeData.flatMap((node) => flattenData(node));
    if (!flatData || flatData.length === 0) {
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
      head: [exportColumns.map((col) => col.title)],
      body: flatData.map((row) =>
        exportColumns.map((col) => row[col.dataKey] || "")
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

  


  const grandTotals = calculateGrandTotals();

  const footerStyle = {
    fontWeight: "600",
    fontSize: "0.8rem",
    padding: "0.5rem",
    backgroundColor: "#f5f5f5",
    borderTop: "1px solid #e0e0e0",
    textAlign: "center",
  };

  const labelFooterStyle = { ...footerStyle, textAlign: "left" };

  const tableHeader = (
    <div className="flex flex-column gap-3">
      <div className="flex justify-content-between align-items-center">
        <TimeToolbar
          title="Timesheet"
          selectTimePeriod={selectTimePeriod}
          setSelectTimePeriod={setSelectTimePeriod}
          startDate={startDate}
          setStartDate={setStartDate}
          endDate={endDate}
          setEndDate={setEndDate}
          timePeriod={timePeriod}
        />
        <div className="flex gap-2" style={{ alignItems: "center" }}>
          {/* <InputSwitch
            checked={includePending}
            onChange={(e) => setIncludePending(e.value)}
            tooltip="Include Pending"
          /> */}
          <Button icon="pi pi-file"
           onClick={exportCSV}
            tooltip="Export CSV"
            tooltipOptions={{position :"top"}} />
          <Button
            icon="pi pi-file-excel"
            onClick={exportExcel}
            tooltip="Export Excel"
            tooltipOptions={{position : "top"}}
            severity="success"
          />
          <Button
            icon="pi pi-file-pdf"
            onClick={exportPdf}
            tooltip="Export PDF"
            tooltipOptions={{position : "top"}}
            severity="warning"
          />
        </div>
      </div>
      <div className="flex align-items-center gap-2">
        <h3 style={{ margin: 0, fontSize: "1rem" }}>Filters:</h3>
        <Dropdown
          value={filters.user}
          filter
          options={dropdownOptions.users}
          onChange={(e) => handleFilterChange("user", e.value)}
          placeholder="Select User"
          className="p-inputtext-sm"
          style={{ width: "11%" }}
          showClear
        />
        <Dropdown
          value={filters.client}
          filter
          options={dropdownOptions.clients}
          onChange={(e) => handleFilterChange("client", e.value)}
          placeholder="Select Client"
          className="p-inputtext-sm"
          style={{ width: "11%" }}
          showClear
        />
        <Dropdown
          value={filters.project}
          filter
          options={dropdownOptions.projects}
          onChange={(e) => handleFilterChange("project", e.value)}
          placeholder="Select Project"
          className="p-inputtext-sm"
          style={{ width: "11%" }}
          showClear
        />
        <Dropdown
          value={filters.task}
          filter
          options={dropdownOptions.tasks}
          onChange={(e) => handleFilterChange("task", e.value)}
          placeholder="Select Task"
          className="p-inputtext-sm"
          style={{ width: "11%" }}
          showClear
        />
        {(filters.user ||
          filters.client ||
          filters.project ||
          filters.task) && (
          <Button
            className="clear-btn"
            size="small"
            onClick={() =>
              setFilters({ user: "", client: "", project: "", task: "" })
            }
          >
            Clear Filters
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <div className="timesheets-report">
       <Toast ref={toast} />
      <Box sx={{ backgroundColor: "#f7f7f7" }}>
        {tableHeader}
        {loading ? (
          <div>
            <Loading />
          </div>
        ) : error ? (
          <div className="error-message-timesheet">
            {error}
            {error.includes("log in") && (
              <button onClick={() => (window.location.href = "/login")}>
                Log In
              </button>
            )}
          </div>
        ) : timeData.length === 0 ? (
          <div>No data available for the selected date range and filters.</div>
        ) : (
          <TreeTable
            value={timeData
              .map((root) => applyFilters(root)[0])
              .filter((node) => node)}
            tableStyle={{ minWidth: "100%" }}
            stripedRows
            header={null}
          >
            <Column
              field="label"
              header=""
              expander
              style={{ width: "20%" }}
              footer="Total"
              footerStyle={labelFooterStyle}
              body={(node) => {
                const text = node.data.label || "";
                return (
                  <span
                    className="truncated-text"
                    data-fulltext={text}
                    title={text}
                  >
                    {text}
                  </span>
                );
              }}
            />
            <Column
              field="grandTotal"
              header="Total"
              headerStyle={{ fontSize: "0.8rem", fontWeight: "600" }}
              footer={grandTotals.grandTotal}
              footerStyle={footerStyle}
            />
            <Column
              field="mon"
              header={`Mon ${new Date(
                new Date(startDate).setDate(
                  new Date(startDate).getDate() + dayOffsets.mon
                )
              ).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}`}
              headerStyle={{ fontSize: "0.8rem", fontWeight: "600" }}
              footer={grandTotals.mon}
              footerStyle={footerStyle}
            />
            <Column
              field="tue"
              header={`Tue ${new Date(
                new Date(startDate).setDate(
                  new Date(startDate).getDate() + dayOffsets.tue
                )
              ).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}`}
              headerStyle={{ fontSize: "0.8rem", fontWeight: "600" }}
              footer={grandTotals.tue}
              footerStyle={footerStyle}
            />
            <Column
              field="wed"
              header={`Wed ${new Date(
                new Date(startDate).setDate(
                  new Date(startDate).getDate() + dayOffsets.wed
                )
              ).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}`}
              headerStyle={{ fontSize: "0.8rem", fontWeight: "600" }}
              footer={grandTotals.wed}
              footerStyle={footerStyle}
            />
            <Column
              field="thu"
              header={`Thu ${new Date(
                new Date(startDate).setDate(
                  new Date(startDate).getDate() + dayOffsets.thu
                )
              ).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}`}
              headerStyle={{ fontSize: "0.8rem", fontWeight: "600" }}
              footer={grandTotals.thu}
              footerStyle={footerStyle}
            />
            <Column
              field="fri"
              header={`Fri ${new Date(
                new Date(startDate).setDate(
                  new Date(startDate).getDate() + dayOffsets.fri
                )
              ).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}`}
              headerStyle={{ fontSize: "0.8rem", fontWeight: "600" }}
              footer={grandTotals.fri}
              footerStyle={footerStyle}
            />
            <Column
              field="sat"
              header={`Sat ${new Date(
                new Date(startDate).setDate(
                  new Date(startDate).getDate() + dayOffsets.sat
                )
              ).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}`}
              headerStyle={{ fontSize: "0.8rem", fontWeight: "600" }}
              footer={grandTotals.sat}
              footerStyle={footerStyle}
            />
            <Column
              field="sun"
              header={`Sun ${new Date(
                new Date(startDate).setDate(
                  new Date(startDate).getDate() + dayOffsets.sun
                )
              ).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}`}
              headerStyle={{ fontSize: "0.8rem", fontWeight: "600" }}
              footer={grandTotals.sun}
              footerStyle={footerStyle}
            />
          </TreeTable>
        )}
      </Box>
    </div>
  );
};

export default Timesheets;
