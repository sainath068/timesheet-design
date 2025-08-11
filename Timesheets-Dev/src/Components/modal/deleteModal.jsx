import React from "react";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import "./modal.css"
const DeleteConfirmationModal = ({
  visible,
  onHide,
  onConfirm,
  message = "Are you sure you want to delete this item?",
  header = "Confirm Delete"
}) => {
  return (
    <Dialog
      header={header}
      visible={visible}
      style={{ width: "400px" }}
      modal
      onHide={onHide}
      draggable={false}
      breakpoints={{ "960px": "75vw", "641px": "100vw" }}
    >
      <div style={{ padding: "1rem 0" }}>{message}</div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: "1rem" }}>
        <Button label="Cancel" icon="pi pi-times" onClick={onHide} className="p-button-text" />
        <Button label="Delete" icon="pi pi-trash" onClick={onConfirm} severity="danger" />
      </div>
    </Dialog>
  );
};

export default DeleteConfirmationModal;
