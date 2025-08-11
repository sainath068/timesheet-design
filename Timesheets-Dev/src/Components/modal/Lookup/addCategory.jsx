import React, { useState } from "react";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { Toast } from "primereact/toast";
import { useSelector } from "react-redux";
import { submitLookupEntry } from "../../../Services/Api_Services";

const AddCategoryModal = ({ visible, onHide, onSuccess,module,lookUpList,header }) => {
  const [entry, setEntry] = useState({
    dbName: "",
    displayName: "",
    description: "",
    editable: true,
    deletable: true,
    isActive: true,
  });
  const [loading, setLoading] = useState(false);
  const toast = React.useRef(null);
  const accessToken = useSelector((state) => state.auth.accessToken);
  const privileges = useSelector((state) => state.auth.privileges || []);
  const canCreate = privileges.includes("038");

  const handleSave = async () => {
    if (!canCreate) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: "You do not have permission to add categories.",
        life: 3000,
      });
      return;
    }

    const cleanEntry = {
      ...entry,
      dbName: entry.dbName?.trim() || "",
      displayName: entry.displayName?.trim() || "",
      description: entry.description?.trim() || "",
      editable: true,
      deletable: true,
      isActive: true,
    };

    const payload = {
      module: module,
      lookUpList: lookUpList,
      action: "add",
      fields: [cleanEntry],
    };

    try {
      setLoading(true);
      await submitLookupEntry(accessToken, payload);
      toast.current.show({
        severity: "success",
        summary: "Success",
        detail: `Category added successfully`,
        life: 3000,
      });
      onHide?.();
      onSuccess?.(); // trigger refresh
    } catch (error) {
      console.error("Error adding category:", error);
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: error.message || "Failed to add category",
        life: 4000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Toast ref={toast} />
      <Dialog
        header={header}
        visible={visible}
        style={{ width: "30vw" }}
        onHide={() => {
          setEntry({
            dbName: "",
            displayName: "",
            description: "",
            editable: true,
            deletable: true,
            isActive: true,
          });
          onHide();
        }}
        footer={
          <div className="flex justify-content-end gap-2">
            <Button label="Cancel" className="p-button-text" onClick={onHide} disabled={loading} />
            <Button label="Save" icon="pi pi-check" onClick={handleSave} loading={loading} />
          </div>
        }
        modal
      >
        <div className="p-fluid">
          <div className="mb-3">
            <label htmlFor="dbName">DB Name</label>
            <InputText
              id="dbName"
              value={entry.dbName}
              onChange={(e) => setEntry({ ...entry, dbName: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label htmlFor="displayName">Display Name</label>
            <InputText
              id="displayName"
              value={entry.displayName}
              onChange={(e) => setEntry({ ...entry, displayName: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label htmlFor="description">Description</label>
            <InputText
              id="description"
              value={entry.description}
              onChange={(e) => setEntry({ ...entry, description: e.target.value })}
            />
          </div>
        </div>
      </Dialog>
    </>
  );
};

export default AddCategoryModal;
