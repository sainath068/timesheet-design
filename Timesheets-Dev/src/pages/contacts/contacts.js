import React, { useState, useRef, useContext, useEffect } from "react";
import { useSelector } from "react-redux";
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
import { LayoutContext } from "../../context/LayoutContext";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  getContacts,
  deleteContacts,
  getProjectsTable,
} from "../../Services/Api_Services";
import ContactFormModal from "../../Components/modal/contact/contactModal";
import DeleteConfirmationModal from "../../Components/modal/deleteModal";
import { Link } from "react-router-dom";
import "./contacts.css";
import ActionButton from "../../Components/button";
import Loading from "../../Components/Loading";

const exportColumns = [
  { title: "Contact ID", dataKey: "contactID" },
  { title: "Contact Name", dataKey: "contactName" },
  { title: "Official Email", dataKey: "officialEmail" },
  { title: "Customer Name", dataKey: "clientName" },
  { title: "Designation", dataKey: "designation" },
  { title: "Phone No", dataKey: "phoneNumber" },
  { title: "Personal Email", dataKey: "personalEmail" },
  { title: "Created By", dataKey: "createdBy" },
  { title: "Created At", dataKey: "createdAt" },
  { title: "Status", dataKey: "status" },
];

const Contacts = () => {
  const [contacts, setContacts] = useState([]);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(10);
  const [selectedRows, setSelectedRows] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [loading, setLoading] = useState(false);
  const [multiSortMeta, setMultiSortMeta] = useState([]);
  const [formData, setFormData] = useState({
    contactID: "",
    firstName: "",
    middleName: "",
    lastName: "",
    officialEmail: "",
    designation: "",
    phoneNumber: "",
    clientID: null,
    clientName: "",
    personalEmail: "",
    createdBy: "Admin",
    createdByName: "Admin",
    status: "Active",
    notes: "",
    street1: "",
    street2: "",
    city: "",
    state: "",
    country: "",
    zip: "",
    createdAt: "",
  });
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [recordsToDelete, setRecordsToDelete] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [projectOptions, setProjectOptions] = useState([]);

  const [filters, setFilters] = useState({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
    contactID: { value: null, matchMode: FilterMatchMode.CONTAINS },
    displayID: { value: null, matchMode: FilterMatchMode.CONTAINS },
    contactName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    officialEmail: { value: null, matchMode: FilterMatchMode.CONTAINS },
    clientName: { value: null, matchMode: FilterMatchMode.CONTAINS },
    designation: { value: null, matchMode: FilterMatchMode.CONTAINS },
    phoneNumber: { value: null, matchMode: FilterMatchMode.CONTAINS },
    personalEmail: { value: null, matchMode: FilterMatchMode.CONTAINS },
    createdBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
    createdAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
    status: { value: null, matchMode: FilterMatchMode.EQUALS },
  });

  const allColumns = [
    { field: "displayID", header: "Contact ID", width: "130px" },
    { field: "contactName", header: "Contact Name", width: "100px" },
    { field: "status", header: "Status", width: "100px" },
    { field: "officialEmail", header: "Official Email", width: "100px" },
    { field: "clientName", header: "Customer Name", width: "100px" },
    { field: "designation", header: "Designation", width: "100px" },
    { field: "phoneNumber", header: "Phone No", width: "100px" },
    { field: "personalEmail", header: "Personal Email", width: "100px" },
    { field: "createdByName", header: "Created By", width: "100px" },
    { field: "createdAt", header: "Created At", width: "100px" },
    { field: "updatedByName", header: "Updated By", width: "100px" },
    { field: "updatedAt", header: "Updated On", width: "100px" },
  ];
  const [visibleColumns, setVisibleColumns] = useState(allColumns);

  const { accessToken, privileges } = useSelector((state) => ({
    accessToken: state.auth.accessToken,
    privileges: state.auth.privileges || [],
  }));

  const hasFullAccess = privileges.includes("036");
  const hasAddContacts = hasFullAccess || privileges.includes("013");
  const hasViewContacts = hasFullAccess || privileges.includes("014");
  const hasDeleteContacts = hasFullAccess || privileges.includes("015");
  const hasEditContacts = hasFullAccess || privileges.includes("016");

  const toast = useRef(null);
  const dt = useRef(null);
  const cm = useRef(null);
  const { navbarHeight } = useContext(LayoutContext);
  const navbarHeightValue = navbarHeight || 60;
  const scrollHeight = `calc(100vh - ${navbarHeightValue + 200}px)`;

  const statusOptions = [
    { label: "Active", value: "Active" },
    { label: "Inactive", value: "Inactive" },
    { label: "Pending", value: "Pending" },
    { label: "On Hold", value: "On Hold" },
  ];

  const filterMatchModeOptions = [
    { label: "Contains", value: FilterMatchMode.CONTAINS },
    { label: "Equals", value: FilterMatchMode.EQUALS },
    { label: "Starts With", value: FilterMatchMode.STARTS_WITH },
    { label: "Ends With", value: FilterMatchMode.ENDS_WITH },
    { label: "Not Contains", value: FilterMatchMode.NOT_CONTAINS },
    { label: "Not Equals", value: FilterMatchMode.NOT_EQUALS },
  ];

  const prepareFormDataForModal = (contactData, mode) => {
    if (mode === "add") {
      return {
        contactID: "",
        firstName: "",
        middleName: "",
        lastName: "",
        officialEmail: "",
        personalEmail: "",
        designation: "",
        phoneNumber: "",
        clientID: null,
        clientName: "",
        createdBy: "Admin",
        createdByName: "Admin",
        status: "Active",
        notes: "",
        street1: "",
        street2: "",
        city: "",
        state: "",
        country: "",
        zip: "",
        createdAt: "",
      };
    }

    const {
      contactName,
      firstName,
      middleName,
      lastName,
      createdByName,
      secondaryEmail,
      projectID,
      ...rest
    } = contactData;

    let fn = firstName || "";
    let mn = middleName || "";
    let ln = lastName || "";

    if (!fn && contactName && typeof contactName === "string") {
      const nameParts = contactName.trim().split(/\s+/);
      fn = nameParts[0] || "";
      ln = nameParts.length > 1 ? nameParts[nameParts.length - 1] : "";
      mn = nameParts.length > 2 ? nameParts.slice(1, -1).join(" ") : "";
    }

    return {
      ...rest,
      firstName: fn,
      middleName: mn || "",
      lastName: ln,
      contactID: contactData.contactID || contactData.customerId || "",
      officialEmail: contactData.officialEmail || "",
      designation: contactData.designation || "",
      phoneNumber: contactData.phoneNumber || "",
      clientID: contactData.clientID || null,
      clientName: contactData.clientName || "",
      project: projectID || null,
      personalEmail: secondaryEmail || "",
      status: contactData.status || "Active",
      notes: contactData.notes || "",
      street1: contactData.street1 || "",
      street2: contactData.street2 || "",
      city: contactData.city || "",
      state: contactData.state || "",
      country: contactData.country || "",
      zip: contactData.zip || "",
      createdBy: contactData.createdBy || "",
      createdByName: createdByName || contactData.createdBy || "",
      createdAt: contactData.createdAt || "",
    };
  };

  useEffect(() => {
    const fetchContactsData = async () => {
      if (!hasViewContacts) {
        toast.current?.show({
          severity: "error",
          summary: "Permission Denied",
          detail: "You do not have permission to view contacts.",
          life: 4000,
        });
        setContacts([]);
        return;
      }
      setLoading(true);
      try {
        const apiData = await getContacts(accessToken);
        const transformedContacts = (apiData.contacts || []).map((contact) => ({
          ...contact,
          contactID: contact.contactID || contact.customerId || "",
          displayID: contact.displayID || contact.contactID || "",
          contactName: contact.firstName
            ? `${contact.firstName} ${contact.middleName || ""} ${
                contact.lastName || ""
              }`.trim()
            : contact.contactName || "",
          personalEmail: contact.secondaryEmail || "",
          phoneNumber: contact.phoneNumber || "",
          project: contact.projectID || "",
          clientName: contact.clientName || "",
          createdAt: contact.createdAt || "",
          updatedAt: contact.updatedAt || "",
        }));
        setContacts(transformedContacts);
        setLoading(false);
      } catch (err) {
        console.error("Failed to fetch contacts:", err);
        setLoading(false);
        toast.current?.show({
          severity: "error",
          summary: "Fetch Error",
          detail: "Failed to fetch contacts: " + err.message,
          life: 1000,
        });
      }
    };

    fetchContactsData();
  }, [accessToken, hasViewContacts]);

  // useEffect(() => {
  //   const fetchProjects = async () => {
  //     setLoading(true);
  //     try {
  //       if (!accessToken) {
  //         console.warn("No access token available for fetching projects.");
  //         return;
  //       }
  //       const result = await getProjectsTable(accessToken);
  //       const projects = result.projects || [];
  //       const options = projects.map((project) => ({
  //         label: project.projectName,
  //         value: project.projectID,
  //         clientID: project.clientID,
  //       }));
  //       setProjectOptions(options);
  //       setLoading(false);
  //     } catch (error) {
  //       console.error("Failed to load projects:", error);
  //       setLoading(false);
  //       toast.current?.show({
  //         severity: "error",
  //         summary: "Project Load Error",
  //         detail: "Could not load project options.",
  //       });
  //     }
  //   };
  //   fetchProjects();
  // }, [accessToken]);

  const contextMenuItems = [
    ...(hasViewContacts
      ? [
          {
            label: "View",
            icon: "pi pi-eye",
            command: () => {
              if (selectedContact) {
                setModalMode("view");
                setFormData(prepareFormDataForModal(selectedContact, "view"));
                setModalVisible(true);
              }
            },
          },
        ]
      : []),
    ...(hasEditContacts
      ? [
          {
            label: "Edit",
            icon: "pi pi-pencil",
            command: () => {
              if (selectedContact) {
                setModalMode("edit");
                setFormData(prepareFormDataForModal(selectedContact, "edit"));
                setModalVisible(true);
              }
            },
          },
        ]
      : []),
    ...(hasDeleteContacts
      ? [
          {
            label: "Delete",
            icon: "pi pi-trash",
            command: () => {
              if (selectedContact) {
                setRecordsToDelete([selectedContact]);
                setDeleteModalVisible(true);
              }
            },
          },
        ]
      : []),
  ];

  const statusBodyTemplate = (rowData) => {
    const statusColorMap = {
      Active: "success",
      Inactive: "secondary",
      Pending: "warning",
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
      style={{ fontSize: "14px", width: "60px" }}
      value={options.value}
      options={statusOptions}
      onChange={(e) => options.filterApplyCallback(e.value)}
      itemTemplate={(option) => (
        <span
          className={`p-tag p-tag-${
            {
              Active: "success",
              Inactive: "secondary",
              Pending: "warning",
              "On Hold": "danger",
            }[option.label] || "default"
          }`}
        >
          {option.label}
        </span>
      )}
      className="p-column-filter"
      //showClear
    />
  );

  const clientFilterTemplate = (options) => (
    <Dropdown
      style={{ fontSize: "14px", width: "80px" }}
      value={options.value}
      options={contacts
        .map((c) => c.clientName)
        .filter((v, i, a) => v && a.indexOf(v) === i)
        .map((name) => ({ label: name, value: name }))}
      onChange={(e) => options.filterApplyCallback(e.value)}
      className="p-column-filter"
      //showClear
      filter
    />
  );

  // const dateFilterTemplate = (options) => (
  //   <Calendar
  //     value={options.value}
  //     onChange={(e) => options.filterApplyCallback(e.value)}
  //     selectionMode="range"
  //     readOnlyInput
  //     className="p-column-filter"
  //     showIcon
  //     showButtonBar
  //     style={{ width: "80px" }}
  //   />
  // );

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
  //       contacts.map((contact) => {
  //         let flatContact = {};
  //         exportColumns.forEach(
  //           (col) => (flatContact[col.title] = contact[col.dataKey])
  //         );
  //         return flatContact;
  //       })
  //     );
  //     const workbook = { Sheets: { data: worksheet }, SheetNames: ["data"] };
  //     const excelBuffer = xlsx.write(workbook, {
  //       bookType: "xlsx",
  //       type: "array",
  //     });
  //     saveAs(
  //       new Blob([excelBuffer], { type: "application/octet-stream" }),
  //       "contacts.xlsx"
  //     );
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
  //   const tableData = contacts.map((row) =>
  //     exportColumns.map((col) => row[col.dataKey] || "")
  //   );
  //   autoTable(doc, {
  //     head: [exportColumns.map((col) => col.title)],
  //     body: tableData,
  //   });
  //   doc.save("contacts.pdf");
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
    return `contacts_${month}-${day}-${year}.${extension}`;
  };

  // Modified exportCSV function
  const exportCSV = (selectionOnly) => {
    const data = selectionOnly ? selectedRows : contacts;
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
    const rows = data.map(contact =>
      exportColumns.map(col => {
        const value = contact[col.dataKey] || "";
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
        contacts.map((contact) => {
          let flatContact = {};
          exportColumns.forEach(
            (col) => (flatContact[col.title] = contact[col.dataKey] || "")
          );
          return flatContact;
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
    const tableData = contacts.map((row) =>
      exportColumns.map((col) => row[col.dataKey] || "")
    );
    autoTable(doc, {
      head: [exportColumns.map((col) => col.title)],
      body: tableData,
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
      contactID: { value: null, matchMode: FilterMatchMode.CONTAINS },
      displayID: { value: null, matchMode: FilterMatchMode.CONTAINS },
      contactName: { value: null, matchMode: FilterMatchMode.CONTAINS },
      officialEmail: { value: null, matchMode: FilterMatchMode.CONTAINS },
      personalEmail: { value: null, matchMode: FilterMatchMode.CONTAINS },
      clientName: { value: null, matchMode: FilterMatchMode.CONTAINS },
      designation: { value: null, matchMode: FilterMatchMode.CONTAINS },
      phoneNumber: { value: null, matchMode: FilterMatchMode.CONTAINS },
      createdBy: { value: null, matchMode: FilterMatchMode.CONTAINS },
      createdAt: { value: null, matchMode: FilterMatchMode.BETWEEN },
      status: { value: null, matchMode: FilterMatchMode.EQUALS },
    });
  };

  const leftToolbarTemplate = () => (
    <div className="flex align-items-center flex-wrap gap-2">
      {selectedRows.length === 0 ? (
        hasAddContacts && (
          <ActionButton
            label="Add Contact"
            icon="pi pi-plus"
            tooltip="Add New Contact"
            onClick={() => {
              setModalMode("add");
              setFormData(prepareFormDataForModal({}, "add"));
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
          style={{ padding: "0.5rem", backgroundColor: "#2196F3" }}
        />
      )}
      {selectedRows.length > 0 && (
        <div className="flex align-items-center gap-2">
          {hasEditContacts && (
            <Button
              icon="pi pi-pencil"
              severity="info"
              tooltip="Edit Selected"
              style={{
                background: selectedRows.length > 1 ? "#adb5bd" : "#2196F3",
                border: "none",
                padding: "0.5rem",
                cursor: selectedRows.length > 1 ? "not-allowed" : "pointer",
              }}
              disabled={selectedRows.length !== 1}
              onClick={() => {
                if (selectedRows.length === 1) {
                  setModalMode("edit");
                  setFormData(prepareFormDataForModal(selectedRows[0], "edit"));
                  setModalVisible(true);
                }
              }}
            />
          )}
          {hasViewContacts && (
            <Button
              icon="pi pi-eye"
              severity="help"
              style={{
                background: selectedRows.length > 1 ? "#adb5bd" : "#2196F3",
                border: "none",
                padding: "0.5rem",
                cursor: selectedRows.length > 1 ? "not-allowed" : "pointer",
              }}
              disabled={selectedRows.length !== 1}
              onClick={() => {
                if (selectedRows.length === 1) {
                  setLoading(false);
                  setModalMode("view");
                  setFormData(prepareFormDataForModal(selectedRows[0], "view"));
                  setModalVisible(true);
                }
              }}
            />
          )}
          {hasDeleteContacts && (
            <Button
              icon="pi pi-trash"
              severity="danger"
              tooltip="Delete Selected"
              style={{
                background: "#ef4444",
                border: "none",
                padding: "0.5rem",
              }}
              onClick={() => {
                setRecordsToDelete(selectedRows);
                setDeleteModalVisible(true);
              }}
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

  const contactIDBodyTemplate = (rowData) => (
    <Link
      to={`/contact-tabs/${rowData.contactID}`}
      style={{ textDecoration: "none", color: "var(--primary-color)" }}
    >
      {rowData.displayID || rowData.contactID}
    </Link>
  );

  const clientNameBodyTemplate = (rowData) => (
    <Link
      to={`/client-tabs/${rowData.clientID}`}
      style={{
        textDecoration: "none",
        color: "var(--primary-color)",
      }}
    >
      {rowData.clientName || rowData.clientID}
    </Link>
  );

  if (!hasViewContacts) {
    return (
      <div className="contact-content p-4">
        <Toast ref={toast} />
        <div className="flex justify-content-between align-items-center mb-3">
          <h3 className="m-0">Contact Management</h3>
        </div>
        <div className="p-card p-4">
          <p>You do not have permission to view contacts.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="contact-content">
      <Toast ref={toast} />
      {(hasViewContacts || hasEditContacts || hasDeleteContacts) &&
        contextMenuItems.length > 0 && (
          <ContextMenu
            model={contextMenuItems}
            ref={cm}
            onHide={() => setSelectedContact(null)}
          />
        )}
      <div className="flex justify-content-between align-items-center mb-3">
        <h3 className="m-0">Contact Management</h3>
      </div>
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
          key={visibleColumns.map((col) => col.field).join("-")}
          ref={dt}
          value={contacts}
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
          multiSortMeta={multiSortMeta}
          onSort={(e) => setMultiSortMeta(e.multiSortMeta)}
          sortMode="multiple"
          selectionMode="checkbox"
          selection={selectedRows}
          onSelectionChange={(e) => setSelectedRows(e.value)}
          dataKey="contactID"
          filters={filters}
          onFilter={(e) => setFilters(e.filters)}
          globalFilterFields={[
            "contactID",
            "displayID",
            "contactName",
            "officialEmail",
            "personalEmail",
            "clientName",
            "designation",
            "phoneNumber",
          ]}
          emptyMessage="No contacts found."
          rowHover
          stripedRows
          reorderableColumns
          resizableColumns
          rowsPerPageOptions={[5, 10, 25, 50]}
          totalRecords={contacts.length}
          tableStyle={{ minWidth: "max-content" }}
          contextMenuSelection={selectedContact}
          onContextMenuSelectionChange={(e) => setSelectedContact(e.value)}
          onContextMenu={(e) => {
            if (contextMenuItems.length > 0 && e.data?.contactID) {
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
                col.field !== "createdAt" &&
                col.field !== "updatedAt"
              }
              filterMatchModeOptions={
                col.field !== "status" &&
                col.field !== "createdAt" &&
                col.field !== "updatedAt"
                  ? filterMatchModeOptions
                  : undefined
              }
              body={
                col.field === "displayID"
                  ? contactIDBodyTemplate
                  : col.field === "clientName"
                  ? clientNameBodyTemplate
                  : col.field === "createdAt" || col.field === "updatedAt"
                  ? (rowData) => dateBodyTemplate(rowData, { field: col.field })
                  : col.field === "status"
                  ? statusBodyTemplate
                  : null
              }
              filterElement={
                col.field === "status"
                  ? statusFilterTemplate
                  : col.field === "createdAt" || col.field === "updatedAt"
                  ? dateFilterTemplate
                  : undefined
              }
              style={{
                width: col.width,
                whiteSpace: "nowrap",
                fontSize: "12px",
                padding: "6px",
              }}
            />
          ))}
        </DataTable>
      )}

      <ContactFormModal
        visible={modalVisible}
        mode={modalMode}
        setModalMode={setModalMode}
        accessToken={accessToken}
        initialFormData={formData}
        projectOptions={projectOptions}
        statusOptions={statusOptions}
        contacts={contacts}
        onHide={() => {
          setModalVisible(false);
          setSelectedRows([]);
        }}
        onSubmit={async (apiResponseData) => {
          try {
            const updatedContactsData = await getContacts(accessToken);
            const transformedContacts = (
              updatedContactsData.contacts || []
            ).map((data) => ({
              ...data,
              contactID: data.contactID || data.customerId || "",
              displayID: data.displayID || data.contactID || "",
              contactName: data.firstName
                ? `${data.firstName} ${data.middleName || ""} ${
                    data.lastName || ""
                  }`.trim()
                : data.contactName || "",
              personalEmail: data.secondaryEmail || "",
              phoneNumber: data.phoneNumber || "",
              project: data.projectID || "",
              clientName: data.clientName || "",
              createdAt: data.createdAt || "",
              updatedAt: data.updatedAt || "",
            }));
            setContacts(transformedContacts);
            toast.current?.show({
              severity: "success",
              summary:
                modalMode === "add" ? "Contact Added" : "Contact Updated",
              detail: `Contact ${
                apiResponseData?.firstName || formData?.contactName || "Unknown"
              } has been successfully ${
                modalMode === "add" ? "added" : "updated"
              }.`,
              life: 3000,
            });
            setModalVisible(false);
            setSelectedRows([]);
          } catch (err) {
            toast.current?.show({
              severity: "error",
              summary: "Refresh Error",
              detail: "Could not refresh contacts list after save.",
              life: 3000,
            });
          }
        }}
      />

      {hasDeleteContacts && (
        <DeleteConfirmationModal
          visible={deleteModalVisible}
          onHide={() => {
            setDeleteModalVisible(false);
            setRecordsToDelete([]);
            setSelectedRows([]);
          }}
          onConfirm={async () => {
            if (!hasDeleteContacts) {
              toast.current?.show({
                severity: "error",
                summary: "Permission Denied",
                detail: "You do not have permission to delete contacts.",
                life: 4000,
              });
              return;
            }

            try {
              const contactIds = recordsToDelete.map((r) => r.contactID);
              await deleteContacts(contactIds, accessToken);
              setContacts((prev) =>
                prev.filter((c) => !contactIds.includes(c.contactID))
              );
              toast.current?.show({
                severity: "success",
                summary: "Deleted",
                detail: `${recordsToDelete.length} contact(s) deleted.`,
                life: 3000,
              });
              setDeleteModalVisible(false);
              setSelectedRows([]);
              setRecordsToDelete([]);
            } catch (error) {
              toast.current?.show({
                severity: "error",
                summary: "Delete Error",
                detail: error.message || "Failed to delete contacts.",
                life: 4000,
              });
            }
          }}
          message={`Are you sure you want to delete ${recordsToDelete.length} selected contact(s)?`}
        />
      )}
    </div>
  );
};

export default Contacts;
