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
import { InputNumber } from "primereact/inputnumber";
import { LayoutContext } from "../../context/LayoutContext";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Link } from "react-router-dom";
import ClientFormModal from "../../Components/modal/client/addClientModal";
import DeleteConfirmationModal from "../../Components/modal/deleteModal";
import { getClientTable, deleteClient } from "../../Services/Api_Services";
import "./client.css";
import ActionButton from "../../Components/button";
import Loading from "../../Components/Loading";

const exportColumns = [
  { title: "Client ID", dataKey: "clientID" },
  { title: "Name", dataKey: "name" },
  { title: "Website", dataKey: "website" },
  { title: "Email", dataKey: "email" },
  { title: "Status", dataKey: "status" },
  { title: "City", dataKey: "city" },
  { title: "Category", dataKey: "category" },
  { title: "Created On", dataKey: "createdOn" },
  { title: "Created By", dataKey: "createdBy" },
  { title: "Updated On", dataKey: "updatedOn" },
  { title: "Updated By", dataKey: "updatedBy" },
];

const Client = () => {
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [formData, setFormData] = useState({
    clientID: "",
    name: "",
    email: "",
    website: "",
    phone: "",
    category: "",
    city: "",
    street1: "",
    street2: "",
    state: "",
    country: "",
    zip: "",
    status: "Active",
  });
  const [clients, setClients] = useState([]);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(10);
  const [selectedRows, setSelectedRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [globalFilter, setGlobalFilter] = useState("");
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [recordsToDelete, setRecordsToDelete] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [multiSortMeta, setMultiSortMeta] = useState([]);
  const toast = useRef(null);
  const cm = useRef(null);
  const dt = useRef(null);
  const { navbarHeight } = useContext(LayoutContext);
  const navbarHeightValue = navbarHeight || 60;
  const scrollHeight = `calc(100vh - ${navbarHeightValue + 200}px)`;

  const { accessToken, privileges } = useSelector((state) => ({
    accessToken: state.auth.accessToken,
    privileges: state.auth.privileges || [],
  }));

  const hasFullAccess = privileges.includes("036");
  const hasAddClients = hasFullAccess || privileges.includes("009");
  const hasViewClients = hasFullAccess || privileges.includes("010");
  const hasDeleteClients = hasFullAccess || privileges.includes("012");
  const hasEditClients = hasFullAccess || privileges.includes("011");

  const [filters, setFilters] = useState({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
    displayID: { value: null, matchMode: FilterMatchMode.CONTAINS },
    name: { value: null, matchMode: FilterMatchMode.CONTAINS },
    website: { value: null, matchMode: FilterMatchMode.CONTAINS },
    email: { value: null, matchMode: FilterMatchMode.CONTAINS },
    status: { value: null, matchMode: FilterMatchMode.EQUALS },
    city: { value: null, matchMode: FilterMatchMode.CONTAINS },
    category: { value: null, matchMode: FilterMatchMode.CONTAINS },
    phone: { value: null, matchMode: FilterMatchMode.CONTAINS },
    createdOn: { value: null, matchMode: FilterMatchMode.BETWEEN },
    createdBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
    updatedOn: { value: null, matchMode: FilterMatchMode.BETWEEN },
    updatedBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
  });

  const allColumns = [
    { field: "displayID", header: "Client ID", width: "120px" },
    { field: "name", header: "Name", width: "120px" },
    { field: "website", header: "Website", width: "120px" },
    { field: "email", header: "Email", width: "130px" },
    { field: "status", header: "Status" },
    { field: "city", header: "City" },
    { field: "category", header: "Category", width: "100px" },
    { field: "phone", header: "Phone Number", width: "120px" },
    { field: "createdOn", header: "Created On", width: "130px" },
    { field: "createdBy", header: "Created By", width: "130px" },
    { field: "updatedOn", header: "Updated On", width: "130px" },
    { field: "updatedBy", header: "Updated By", width: "130px" },
  ];
  const [visibleColumns, setVisibleColumns] = useState(allColumns);

  const statusOptions = [
    { label: "Active", value: "Active" },
    { label: "Inactive", value: "Inactive" },
    { label: "Pending", value: "Pending" },
    { label: "Archived", value: "Archived" },
  ];

  const filterMatchModeOptions = [
    { label: "Contains", value: FilterMatchMode.CONTAINS },
    { label: "Equals", value: FilterMatchMode.EQUALS },
    { label: "Starts With", value: FilterMatchMode.STARTS_WITH },
    { label: "Ends With", value: FilterMatchMode.ENDS_WITH },
    { label: "Not Contains", value: FilterMatchMode.NOT_CONTAINS },
    { label: "Not Equals", value: FilterMatchMode.NOT_EQUALS },
  ];

  const fetchClients = async () => {
    if (!hasViewClients) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: "You do not have permission to view clients.",
        life: 4000,
      });
      setClients([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      if (!accessToken)
        throw new Error("No access token found. Please log in.");
      const response = await getClientTable(accessToken);
      console.log(response)
      const transformedData = response.clients.map((client) => ({
        clientID: client.clientID || "",
        displayID: client.displayID || client.clientID || "",
        name: client.companyName || "",
        website: client.website || "",
        email: client.email || "",
        status: client.status || "Active",
        city: client.address?.city || "",
        category: client.category || "",
        phone: client.phone || "",
        street1: client.address?.street1 || client.street || "",
        street2: client.address?.street2 || "",
        state: client.address?.state || "",
        country: client.address?.country || "",
        zip: client.address?.zipCode ||  "",
        createdOn: client.createdAt?.split("T")[0] || "",
        createdBy: client.createdByName || "",
        updatedOn: client.updatedAt?.split("T")[0] || "",
        updatedBy: client.updatedByName || "",
      }));
      setClients(transformedData);
      setLoading(false);
    } catch (err) {
      setError(err.message || "Failed to fetch clients.");
      setLoading(false);
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: err.message || "Failed to fetch clients",
        life: 3000,
      });
    }
  };

  useEffect(() => {
    fetchClients();
  }, [accessToken, hasViewClients]);

  const handleClientSubmit = async (response) => {
    await fetchClients();
    setModalVisible(false);
    setSelectedRows([]);
  };

  const contextMenuItems = [
    ...(hasViewClients
      ? [
          {
            label: "View",
            icon: "pi pi-eye",
            command: () => {
              if (selectedClient) {
                setModalMode("view");
                setFormData(selectedClient);
                setModalVisible(true);
              }
            },
          },
        ]
      : []),
    ...(hasEditClients
      ? [
          {
            label: "Edit",
            icon: "pi pi-pencil",
            command: () => {
              if (selectedClient) {
                setModalMode("edit");
                setFormData(selectedClient);
                setModalVisible(true);
              }
            },
          },
        ]
      : []),
    ...(hasDeleteClients
      ? [
          {
            label: "Delete",
            icon: "pi pi-trash",
            command: () => {
              if (selectedClient) {
                setRecordsToDelete([selectedClient]);
                setDeleteModalVisible(true);
              }
            },
          },
        ]
      : []),
  ];

  const handleDelete = async () => {
    if (!hasDeleteClients) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: "You do not have permission to delete clients.",
        life: 4000,
      });
      return;
    }

    try {
      if (!accessToken)
        throw new Error("No access token found. Please log in.");
      const clientIds = recordsToDelete.map((row) => row.clientID);
      await deleteClient(accessToken, clientIds);
      setClients((prev) => prev.filter((p) => !clientIds.includes(p.clientID)));
      setSelectedRows([]);
      setRecordsToDelete([]);
      setDeleteModalVisible(false);
      toast.current.show({
        severity: "success",
        summary: "Deleted",
        detail: `${recordsToDelete.length} client(s) deleted.`,
        life: 3000,
      });
    } catch (err) {
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: err.message || "Failed to delete client(s)",
        life: 3000,
      });
    }
  };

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
  //       clients.map((client) => {
  //         let flatClient = {};
  //         exportColumns.forEach(
  //           (col) => (flatClient[col.title] = client[col.dataKey] || "")
  //         );
  //         return flatClient;
  //       })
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
  //         "clients.xlsx"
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
  //   autoTable(doc, {
  //     head: [exportColumns.map((col) => col.title)],
  //     body: clients.map((row) =>
  //       exportColumns.map((col) => row[col.dataKey] || "")
  //     ),
  //   });
  //   doc.save("clients.pdf");
  //   toast.current.show({
  //     severity: "success",
  //     summary: "Export Successful",
  //     detail: "Data exported as PDF",
  //     life: 3000,
  //   });
  // };


  const getExportFilename = (extension) => {
  const today = new Date(); // Provided current date
  const day = String(today.getDate()).padStart(2, '0');
  const month = today.toLocaleString('en-US', { month: 'short' });
  const year = today.getFullYear();
  return `clients_${month}-${day}-${year}.${extension}`;
};

// Modified exportCSV function
const exportCSV = (selectionOnly) => {
  const data = selectionOnly ? selectedRows : clients;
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
  const headers = exportColumns.map(col => `"${col.title}"`).join(",");
  const rows = data.map(client =>
    exportColumns.map(col => {
      const value = client[col.dataKey] || "";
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
      clients.map((client) => {
        let flatClient = {};
        exportColumns.forEach(
          (col) => (flatClient[col.title] = client[col.dataKey] || "")
        );
        return flatClient;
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

// Modified exportPdf function
const exportPdf = () => {
  const doc = new jsPDF();
  autoTable(doc, {
    head: [exportColumns.map((col) => col.title)],
    body: clients.map((row) =>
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


  const isFilterActive = Object.values(filters).some((filter) => {
    if (!filter?.value) return false;
    if (Array.isArray(filter.value)) return filter.value.length > 0;
    return filter.value !== null && filter.value !== "";
  });

  const clearFilters = () => {
    setFilters({
      global: { value: null, matchMode: FilterMatchMode.CONTAINS },
      displayID: { value: null, matchMode: FilterMatchMode.CONTAINS },
      name: { value: null, matchMode: FilterMatchMode.CONTAINS },
      website: { value: null, matchMode: FilterMatchMode.CONTAINS },
      email: { value: null, matchMode: FilterMatchMode.CONTAINS },
      status: { value: null, matchMode: FilterMatchMode.EQUALS },
      city: { value: null, matchMode: FilterMatchMode.CONTAINS },
      category: { value: null, matchMode: FilterMatchMode.CONTAINS },
      phone: { value: null, matchMode: FilterMatchMode.CONTAINS },
      createdOn: { value: null, matchMode: FilterMatchMode.BETWEEN },
      createdBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
      updatedOn: { value: null, matchMode: FilterMatchMode.BETWEEN },
      updatedBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
    });
    setGlobalFilter("");
  };

  const leftToolbarTemplate = () => (
    <div className="flex align-items-center flex-wrap gap-2">
      {!selectedRows.length ? (
        hasAddClients && (
          <ActionButton
            label="Add Client"
            icon="pi pi-plus"
            tooltip="Add Client"
            tooltipOptions={{ position: "bottom" }}
            onClick={() => {
              setModalMode("add");
              setFormData({
                clientID: "",
                name: "",
                email: "",
                website: "",
                phone: "",
                category: "",
                city: "",
                street1: "",
                street2: "",
                state: "",
                country: "",
                zip: "",
                status: "Active",
              });
              setModalVisible(true);
            }}
            className="p-button-primary"
            style={{ padding: "0.5rem" }}
          />
        )
      ) : (
        <Button
          label={`${selectedRows.length} Selected`}
          className="p-button-info"
          style={{ padding: "0.5rem" }}
        />
      )}
      {selectedRows.length > 0 && (
        <div className="flex align-items-center gap-2">
          {hasEditClients && (
            <Button
              icon="pi pi-pencil"
              severity="info"
              style={{
                background: selectedRows.length > 1 ? "#adb5bd" : "#0d6efd",
                border: "none",
                padding: "0.5rem",
                cursor: selectedRows.length > 1 ? "not-allowed" : "pointer",
              }}
              disabled={selectedRows.length !== 1}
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
          {hasViewClients && (
            <Button
              icon="pi pi-eye"
              severity="help"
              style={{
                background: selectedRows.length > 1 ? "#adb5bd" : "#6366F1",
                border: "none",
                padding: "0.5rem",
                cursor: selectedRows.length > 1 ? "not-allowed" : "pointer",
              }}
              disabled={selectedRows.length !== 1}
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
          {hasDeleteClients && (
            <Button
              icon="pi pi-trash"
              severity="danger"
              style={{
                background: "#ef4444",
                border: "none",
                padding: "0.5rem",
              }}
              onClick={() => {
                setRecordsToDelete(selectedRows);
                setDeleteModalVisible(true);
              }}
              tooltip="Delete"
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
        tooltip="Show/Hide Columns"
        style={{ width: "100%", maxWidth: "20rem" }}
        className="w-full sm:w-auto"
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
          tooltip="Clear all filters"
          tooltipOptions={{ position: "bottom" }}
        />
      )}
      <Button
        type="button"
        icon="pi pi-file"
        tooltip="Export CSV"
        tooltipOptions={{ position: "bottom" }}
        onClick={() => exportCSV(false)}
      />
      <Button
        type="button"
        icon="pi pi-file-excel"
        severity="success"
        tooltip="Export Excel"
        tooltipOptions={{ position: "bottom" }}
        onClick={exportExcel}
      />
      <Button
        type="button"
        icon="pi pi-file-pdf"
        severity="warning"
        tooltip="Export PDF"
        tooltipOptions={{ position: "bottom" }}
        onClick={exportPdf}
      />
    </div>
  );

  const statusBodyTemplate = (rowData) => {
    const statusColorMap = {
      Active: "success",
      Inactive: "secondary",
      Pending: "warning",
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
      onChange={(e) => options.filterApplyCallback(e.value)}
      className="p-column-filter"
      //showClear
      style={{ width: "100%" }}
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
    const [ month, day,year] = dateString.split("-").map(Number);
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
        // style={{ width: "80px" }}
      />
    );
  };
  const phoneFilterTemplate = (options) => (
    <InputText
      value={options.value || ""}
      onChange={(e) => options.filterApplyCallback(e.target.value)}
      className="p-column-filter"
      // placeholder="Search Phone"
    />
  );

  if (!hasViewClients) {
    return (
      <div className="client-content p-4">
        <Toast ref={toast} />
        <div className="flex justify-content-between align-items-center mb-3">
          <h3 className="m-0">Customer Management</h3>
        </div>
        <div className="p-card p-4">
          <p>You do not have permission to view clients.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="client-content">
      <Toast ref={toast} />
      {(hasViewClients || hasEditClients || hasDeleteClients) &&
        contextMenuItems.length > 0 && (
          <ContextMenu
            model={contextMenuItems}
            ref={cm}
            onHide={() => setSelectedClient(null)}
          />
        )}
      <div className="flex justify-content-between align-items-center mb-3">
        <h3 className="m-0">Customer Management</h3>
      </div>
      <Toolbar
        left={leftToolbarTemplate}
        right={rightToolbarTemplate}
        className="mb-0"
        style={{ fontSize: "12px" }}
      />

      {loading ? (
        <Loading />
      ) : error ? (
        <div className="p-card p-4 text-center">
          <p className="p-error">{error}</p>
          <Button
            label="Retry"
            onClick={fetchClients}
            className="p-button-primary"
          />
        </div>
      ) : (
        <DataTable
          key={visibleColumns.map((col) => col.field).join("-")}
          ref={dt}
          value={clients}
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
          stripedRows
          filterDisplay="row"
          reorderableColumns
          removableSort
          sortMode="multiple"
          selectionMode="checkbox"
          multiSortMeta={multiSortMeta}
          onSort={(e) => setMultiSortMeta(e.multiSortMeta)}
          selection={selectedRows}
          onSelectionChange={(e) => setSelectedRows(e.value)}
          dataKey="clientID"
          filters={filters}
          onFilter={(e) => setFilters(e.filters)}
          globalFilterFields={[
            "displayID",
            "name",
            "website",
            "email",
            "status",
            "city",
            "category",
            "phone",
          ]}
          emptyMessage="No clients found."
          rowHover
          resizableColumns
          rowsPerPageOptions={[5, 10, 25, 50]}
          totalRecords={clients.length}
          tableStyle={{ minWidth: "max-content" }}
          contextMenuSelection={selectedClient}
          onContextMenuSelectionChange={(e) => setSelectedClient(e.value)}
          onContextMenu={(e) => {
            if (contextMenuItems.length > 0 && e.data?.clientID) {
              cm.current?.show(e.originalEvent);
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
              // filterPlaceholder={`Search ${col.header}`}
              showFilterMenu={
                col.field !== "status" &&
                col.field !== "createdOn" &&
                col.field !== "updatedOn" 
              }
              filterMatchModeOptions={
                col.field !== "status" &&
                col.field !== "createdOn" &&
                col.field !== "updatedOn" 
                  ? filterMatchModeOptions
                  : undefined
              }
              body={
                col.field === "displayID"
                  ? (rowData) => (
                      <Link
                        to={`/client-tabs/${rowData.clientID}`}
                        style={{
                          textDecoration: "none",
                          color: "var(--primary-color)",
                        }}
                      >
                        {rowData.displayID || rowData.clientID}
                      </Link>
                    )
                  : col.field === "status"
                  ? statusBodyTemplate
                  : col.field === "createdOn" || col.field === "updatedOn"
                  ? (rowData) => dateBodyTemplate(rowData, { field: col.field })
                  : null
              }
              filterElement={
                col.field === "status"
                  ? statusFilterTemplate
                  : col.field === "createdOn" || col.field === "updatedOn"
                  ? dateFilterTemplate
                  : col.field === "phone"
                  ? phoneFilterTemplate
                  : undefined
              }
              style={{ width: col.width, whiteSpace: "nowrap" }}
            />
          ))}
        </DataTable>
      )}

      <ClientFormModal
        visible={modalVisible}
        mode={modalMode}
        setModalMode={setModalMode}
        formData={formData}
        clientsData={clients}
        onHide={() => {
          setModalVisible(false);
          setSelectedRows([]);
        }}
        onSubmit={handleClientSubmit}
      />
      {hasDeleteClients && (
        <DeleteConfirmationModal
          visible={deleteModalVisible}
          onHide={() => {
            setDeleteModalVisible(false);
            setRecordsToDelete([]);
            setSelectedRows([]);
          }}
          onConfirm={handleDelete}
          message={`Are you sure you want to delete ${recordsToDelete.length} client(s)?`}
        />
      )}
    </div>
  );
};

export default Client;