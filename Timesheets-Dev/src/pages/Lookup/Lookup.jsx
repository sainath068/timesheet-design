import React, { useState, useRef, useEffect } from "react";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Accordion, AccordionTab } from "primereact/accordion";
import { TabView, TabPanel } from "primereact/tabview";
import { Toast } from "primereact/toast";
import { Toolbar } from "primereact/toolbar";
import { ProgressSpinner } from "primereact/progressspinner";
import { useSelector } from "react-redux";
import { getLookupTables, submitLookupEntry, updateLookupEntry, deleteLookupEntry } from "../../Services/Api_Services";
import "./LookupPage.css";
import { ConfirmDialog } from 'primereact/confirmdialog';
import { confirmDialog } from 'primereact/confirmdialog';
const LOOKUP_CONFIG = {
  Employee: ["Designation", "Department", "Category", "Labour Category"],
  // Users: ["Role"],
  Contacts: ["Designation"],
  Clients: ["Category"],
};

const COLUMN_MAP = {
  Designation: ["code", "displayName", "dbName", "description", "valueType", "lookUpList_id"],
  Department: ["code", "displayName", "dbName", "description", "valueType", "lookUpList_id"],
  Category: ["code", "displayName", "dbName", "description", "valueType", "lookUpList_id"],
  "Labour Category": ["code", "displayName", "dbName", "description", "valueType", "lookUpList_id"],
  // Role: ["code", "displayName", "dbName", "description", "valueType", "lookUpList_id"],
};

const HEADER_MAP = {
  code: "Code",
  displayName: "Display Name",
  dbName: "Db Name",
  valueType: "Value Type",
  lookUpList_id: "LookUpList Id",
  description: "Description",
  createdBy: "Created By",
  permissions: "Permissions",
  editedBy: "Edited By",
  name: "Name",
};

export default function LookupPage() {
  const { accessToken } = useSelector((state) => state.auth);
  const toast = useRef(null);
  const [visible, setVisible] = useState(false);
  const [editIndex, setEditIndex] = useState(null);
  const [entry, setEntry] = useState({});
  const [items, setItems] = useState([]);
  const [activeType, setActiveType] = useState("");
  const [activeModule, setActiveModule] = useState("");
  const [data, setData] = useState({});
  const [activeAccordionIndex, setActiveAccordionIndex] = useState([0]);
  const [loading, setLoading] = useState(false);
  const [loadedModules, setLoadedModules] = useState(new Set());
  const [loadingTypes, setLoadingTypes] = useState({});
  const [selectedRows, setSelectedRows] = useState([]);
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const userPermissions = useSelector((state) => state.auth?.privileges|| []);
  console.log(useSelector((state) => state.auth))
  console.log(userPermissions)
  const canView = userPermissions.includes("041");
  const canCreate = userPermissions.includes("038");
  const canUpdate = userPermissions.includes("039");
  const canDelete = userPermissions.includes("040");
  const getBackendKey = (type, module) => {
  if (type === "Labour Category") return "employmentType";
  if (type === "Designation" && module === "Contacts") return "designation";
  if (type === "Designation" && module === "Customers") return "designation";
  if (type === "Role" && module === "Users") return "role";

  return type
    .toLowerCase()
    .split(" ")
    .map((word, index) =>
      index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join("");
};

const fetchLookupData = async (module, lookUpList) => {
  try {
    const backendKey = getBackendKey(lookUpList, module);
    const moduleKey = module.toLowerCase();

    console.log(`Fetching data for Module: ${module}, ModuleKey: ${moduleKey}, LookupList: ${lookUpList}, BackendKey: ${backendKey}`);

    setLoadingTypes((prev) => ({ ...prev, [lookUpList]: true }));

    const response = await getLookupTables(accessToken, {
      module: moduleKey,
      lookUpList: backendKey,
    });

    const rawRecords = response?.data?.data?.fields || [];
    const apiMetadata = {
      lookUpList_id: response?.data?.data?.lookUpList_id,
      lookUpList_name: response?.data?.data?.lookUpList_name,
      module_id: response?.data?.data?.module_id,
      module_name: response?.data?.data?.module_name,
      success: response?.data?.success,
    };

    const records = rawRecords.map((record) => {
      const mappedRecord = {};
      COLUMN_MAP[lookUpList].forEach((field) => {
        if (field === "lookUpList_id") {
          mappedRecord[field] = apiMetadata.lookUpList_id || "";
        } else {
          mappedRecord[field] = record[field] || record[field.toLowerCase()] || record[field.toUpperCase()] || "";
        }
      });
      mappedRecord.editable = record.editable ?? false;
      mappedRecord.deletable = record.deletable ?? false;
      return mappedRecord;
    });

    const storageKey = `${module}_${lookUpList}`;
    setData((prev) => ({
      ...prev,
      [storageKey]: {
        records: records,
        metadata: apiMetadata,
      },
    }));

    return records;
  } catch (error) {
    console.error(`Error fetching ${lookUpList} for ${module}:`, error);
    toast.current.show({
      severity: "error",
      summary: "Error",
      detail: `Failed to load ${lookUpList} data`,
      life: 6000,
    });

    const storageKey = `${module}_${lookUpList}`;
    setData((prev) => ({
      ...prev,
      [storageKey]: {
        records: [],
        metadata: null,
      },
    }));

    return [];
  } finally {
    setLoadingTypes((prev) => ({ ...prev, [lookUpList]: false }));
  }
};


  const fetchModuleData = async (module) => {
    console.log(`Loading data for module: ${module}`);
    setLoading(true);

    try {
      const types = LOOKUP_CONFIG[module];
      const fetchPromises = types.map((type) => fetchLookupData(module, type));

      const results = await Promise.allSettled(fetchPromises);

      console.log(`All API calls completed for module ${module}:`, results);

      results.forEach((result, index) => {
        const type = types[index];
        if (result.status === "fulfilled") {
          console.log(`✓ ${module} - ${type}: ${result.value.length} records loaded`);
        } else {
          console.error(`✗ ${module} - ${type}: Failed to load`, result.reason);
        }
      });

      setLoadedModules((prev) => new Set([...prev, module]));
    } catch (error) {
      console.error(`Error loading module ${module}:`, error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!canView) return;
    const defaultModule = Object.keys(LOOKUP_CONFIG)[0];
    const defaultType = LOOKUP_CONFIG[defaultModule][0];

    console.log(`Initial setup - Module: ${defaultModule}, Type: ${defaultType}`);

    setActiveModule(defaultModule);
    setActiveType(defaultType);
    fetchModuleData(defaultModule);
  }, [accessToken]);

useEffect(() => {
  const storageKey = `${activeModule}_${activeType}`;
  if (activeType && activeModule && data[storageKey]) {
    const records = data[storageKey]?.records || [];
    console.log(`Setting items for ${storageKey}:`, records);
    setItems(records);
  } else {
    console.log(`No data found for ${storageKey}, setting empty items`);
    setItems([]);
  }
}, [activeType, activeModule, data]);

  const handleAccordionToggle = (e) => {
    console.log("Accordion toggle event:", e);
    setActiveAccordionIndex(e.index);
    
    if (e.index && e.index.length > 0) {
      const selectedIndex = e.index[e.index.length - 1];
      const types = LOOKUP_CONFIG[activeModule];
      if (types && types[selectedIndex] !== undefined) {
        const selectedType = types[selectedIndex];
        console.log(`Accordion selection changed to: ${selectedType}`);
        setActiveType(selectedType);
      }
    } else if (e.index && e.index.length === 0) {
      console.log("No accordion selected");
    }
  };

  const handleOpenType = (module, type) => {
    console.log(`Opening type: ${type} in module: ${module}`);

    setActiveModule(module);
    setActiveType(type);

    const typeIndex = LOOKUP_CONFIG[module].indexOf(type);
    setActiveAccordionIndex([typeIndex]);
  };

  const handleTabChange = (e) => {
    const tabIndex = e.index;
    const modules = Object.keys(LOOKUP_CONFIG);
    const module = modules[tabIndex];
    
    console.log(`Tab changed to index: ${tabIndex}, module: ${module}`);

    setActiveTabIndex(tabIndex);
    setActiveModule(module);
    
    const types = LOOKUP_CONFIG[module];
    const defaultType = types[0];
    setActiveType(defaultType);

    setActiveAccordionIndex([0]);
    setSelectedRows([]);

    if (!loadedModules.has(module)) {
  if (canView) {
    console.log(`Module ${module} not loaded yet, fetching data...`);
    fetchModuleData(module);
  } else {
    console.log("View permission denied. Skipping data fetch.");
  }
} else {
  console.log(`Module ${module} already loaded, using cached data`);
}

  };

const handleSave = async () => {
  if (editIndex !== null && !canUpdate) {
  toast.current.show({
    severity: "error",
    summary: "Permission Denied",
    detail: "You do not have permission to update entries.",
    life: 4000,
  });
  return;
}

if (editIndex === null && !canCreate) {
  toast.current.show({
    severity: "error",
    summary: "Permission Denied",
    detail: "You do not have permission to create new entries.",
    life: 4000,
  });
  return;
}

  const cleanEntry = {
    ...entry,
    dbName: entry.dbName?.trim() || "",
    displayName: entry.displayName?.trim() || "",
    description: entry.description?.trim() || "",
    editable: entry.editable,
    deletable: entry.deletable,
    isActive: entry.isActive !== false,
  };

  const payload = {
  module: activeModule.toLowerCase(),
  lookUpList: getBackendKey(activeType, activeModule),
  fields: [cleanEntry],
};

  try {
    if (editIndex !== null) {
      // ✅ Update
      await updateLookupEntry(accessToken, payload);
    } else {
      // ✅ Add
      await submitLookupEntry(accessToken, { ...payload, action: "add" });
    }

    toast.current.show({
      severity: "success",
      summary: "Success",
      detail: `${editIndex !== null ? "Updated" : "Added"} successfully`,
      life: 3000,
    });

    await fetchLookupData(activeModule, activeType);
    setVisible(false);
    setEntry({});
    setEditIndex(null);
    setSelectedRows([]);
  } catch (error) {
    console.error("Error submitting lookup entry:", error);
    toast.current.show({
      severity: "error",
      summary: "Error",
      detail: error.message || "Failed to submit data",
      life: 5000,
    });
  }
};


  const handleEdit = (rowData, index) => {
    console.log(`Editing item at index ${index}:`, rowData);
    setEntry({ ...rowData });
    setEditIndex(index);
    setVisible(true);
  };

const handleDelete = (index) => {
  const itemToDelete = items[index];
  if (!canDelete) {
  toast.current.show({
    severity: "error",
    summary: "Permission Denied",
    detail: "You do not have permission to delete entries.",
    life: 4000,
  });
  return;
}

  confirmDialog({
    message: `Are you sure you want to delete "${itemToDelete.displayName}"?`,
    header: 'Confirm Deletion',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Yes',
    rejectLabel: 'No',
    accept: async () => {
const backendKey = getBackendKey(activeType, activeModule);


      const payload = {
        module: activeModule.toLowerCase(),
        lookUpList: backendKey,
        codes: [itemToDelete.code],
      };

      try {
        await deleteLookupEntry(accessToken, payload);
        toast.current.show({
          severity: "success",
          summary: "Success",
          detail: `"${itemToDelete.displayName}" deleted successfully`,
          life: 3000,
        });
        await fetchLookupData(activeModule, activeType);
        setSelectedRows([]);
      } catch (error) {
        console.error("Error deleting lookup entry:", error);
        toast.current.show({
          severity: "error",
          summary: "Error",
          detail: error.message || "Failed to delete entry",
          life: 5000,
        });
      }
    }
  });
};

  const handleToolbarEdit = () => {
    if (selectedRows.length === 1) {
      const rowData = selectedRows[0];
      const index = items.findIndex((item) => item.code === rowData.code);
      handleEdit(rowData, index);
    }
  };

const handleToolbarDelete = () => {
  if (selectedRows.length === 0) return;

  confirmDialog({
    message: `Are you sure you want to delete ${selectedRows.length} selected record(s)?`,
    header: 'Confirm Bulk Deletion',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Yes',
    rejectLabel: 'No',
    accept: async () => {
      const codesToDelete = selectedRows.map((row) => row.code);
const backendKey = getBackendKey(activeType, activeModule);

      const payload = {
        module: activeModule.toLowerCase(),
        lookUpList: backendKey,
        codes: codesToDelete,
      };

      try {
        await deleteLookupEntry(accessToken, payload);
        toast.current.show({
          severity: "success",
          summary: "Deleted",
          detail: `${selectedRows.length} record(s) deleted successfully`,
          life: 3000,
        });
        await fetchLookupData(activeModule, activeType);
        setSelectedRows([]);
      } catch (error) {
        console.error("Delete error:", error);
        toast.current.show({
          severity: "error",
          summary: "Delete Failed",
          detail: error.message || "Unable to delete records",
          life: 5000,
        });
      }
    }
  });
};


  const temptation = () => {
    console.log("temptation");
  };

  const leftToolbarTemplate = () => (
    <div className="flex gap-2">
      <Button
  label="Add"
  icon="pi pi-plus"
  className="p-button-success"
  onClick={() => {
    setEntry({});
    setEditIndex(null);
    setVisible(true);
  }}
  disabled={!canCreate}
/>

<Button
  label="Edit"
  icon="pi pi-pencil"
  className="p-button-warning"
  onClick={handleToolbarEdit}
  disabled={!canUpdate || selectedRows.length !== 1 || !selectedRows[0].editable}
/>

<Button
  label="Delete"
  icon="pi pi-trash"
  className="p-button-danger"
  onClick={handleToolbarDelete}
  disabled={
    !canDelete ||
    selectedRows.length === 0 ||
    selectedRows.some((row) => !row.deletable && row.valueType === "system")
  }
/>

    </div>
  );

  const rightToolbarTemplate = () => (
    <div className="flex align-items-center justify-content-end w-full gap-2">
    </div>
  );

  const renderColumns = (type) => {
    const normalizedType = type === "Category" && activeModule === "Tasks" ? "Category-Customers" : type;
    return COLUMN_MAP[normalizedType] || [];
  };

  const getHeader = (field) => {
    const header = HEADER_MAP[field];
    if (header) {
      return header;
    }
    return field.charAt(0).toUpperCase() + field.slice(1);
  };

const getCurrentItems = (type) => {
  const key = `${activeModule}_${type}`;
  return data[key]?.records || [];
};

if (!canView) {
  return (
    <div className="p-4">
      <Toast ref={toast} />
      <h3>Access Denied</h3>
      <p>You do not have permission to view this page.</p>
    </div>
  );
}

  return (
    <div className="p-4">
      <Toast ref={toast} />
    <ConfirmDialog />
      {loading && (
        <div className="loading-overlay">
          <div className="loading-content">
            <ProgressSpinner style={{ width: '50px', height: '50px' }} />
          </div>
        </div>
      )}

      <TabView
        activeIndex={activeTabIndex}
        onTabChange={handleTabChange}
      >
        {Object.entries(LOOKUP_CONFIG).map(([group, types]) => (
          <TabPanel header={group} key={group}>
            <Accordion
              multiple
              activeIndex={activeAccordionIndex}
              onTabChange={handleAccordionToggle}
            >
              {types.map((type, index) => (
                <AccordionTab
                  key={type}
header={`${type} (${data[`${group}_${type}`]?.records?.length || 0} records)`}
                >
                  <Toolbar
                    className="mb-3"
                    left={leftToolbarTemplate}
                    right={rightToolbarTemplate}
                  />
                  <DataTable
                    value={getCurrentItems(type)}
                    rows={5}
                    scrollable
                    scrollHeight="250px"
                    stripedRows
                    className="custom-outer-border"
                    selectionMode="checkbox"
                    selection={selectedRows}
                    onSelectionChange={(e) => setSelectedRows(e.value)}
                    dataKey="code"
                    emptyMessage={`No ${type} data found`}
                  >
                    <Column selectionMode="multiple" className="selectCheckbox" style={{padding:"undefined"}}/>
                    {renderColumns(type).map((field) => (
                      <Column
                        key={field}
                        field={field}
                        header={getHeader(field)}
                        sortable
                        style={{ minWidth: "150px" }}
                      />
                    ))}
                    <Column
                      header="Actions"
                      body={(rowData, { rowIndex }) => (
                        <div className="actions-container">
                          {selectedRows.some((r) => r.code === rowData.code) && (
  <Button
    icon="pi pi-pencil"
    className="p-button-rounded p-button-text"
    onClick={() => handleEdit(rowData, rowIndex)}
    disabled={!rowData.editable || !canUpdate}
    aria-label="Edit"
  />
)}


{selectedRows.some((r) => r.code === rowData.code) && (
  <Button
    icon="pi pi-trash"
    className="p-button-rounded p-button-danger p-button-text"
    onClick={() => handleDelete(rowIndex)}
    disabled={!canDelete || (!rowData.deletable && rowData.valueType === "system")}
    aria-label="Delete"
  />
)}


                        </div>
                      )}
                      style={{ minWidth: "120px", textAlign: "center" }}
                    />
                  </DataTable>
                </AccordionTab>
              ))}
            </Accordion>
          </TabPanel>
        ))}
      </TabView>

      <Dialog
        header={editIndex !== null ? "Edit Entry" : "Add Entry"}
        visible={visible}
        onHide={() => {
          setVisible(false);
          setEntry({});
          setEditIndex(null);
        }}
        style={{ width: "30vw" }}
      >
        <div className="p-fluid">
          <div className="mb-3">
            <label htmlFor="dbName">DB Name</label>
            <InputText
              id="dbName"
              value={entry.dbName || ""}
              onChange={(e) => setEntry({ ...entry, dbName: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label htmlFor="displayName">Display Name</label>
            <InputText
              id="displayName"
              value={entry.displayName || ""}
              onChange={(e) => setEntry({ ...entry, displayName: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label htmlFor="description">Description</label>
            <InputText
              id="description"
              value={entry.description || ""}
              onChange={(e) => setEntry({ ...entry, description: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label htmlFor="editable">Editable</label>
            <input
              type="checkbox"
              id="editable"
              checked={entry.editable || false}
              onChange={(e) => setEntry({ ...entry, editable: e.target.checked })}
            />
          </div>
          <div className="mb-3">
            <label htmlFor="deletable">Deletable</label>
            <input
              type="checkbox"
              id="deletable"
              checked={entry.deletable || false}
              onChange={(e) => setEntry({ ...entry, deletable: e.target.checked })}
            />
          </div>
          <div className="mb-3">
            <label htmlFor="isActive">Active</label>
            <input
              type="checkbox"
              id="isActive"
              checked={entry.isActive !== false}
              onChange={(e) => setEntry({ ...entry, isActive: e.target.checked })}
            />
          </div>
        </div>
        <Button label="Save" onClick={handleSave} />
      </Dialog>
    </div>
  );
}