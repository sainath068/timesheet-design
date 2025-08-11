import React from "react";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";


const ConfirmDialog = ({ visible, onHide, onConfirm,accept, title, message, details }) => {
  return (
    <Dialog
      header={title || "Confirm Action"}
      title="Confirm Timesheet Submission"
      visible={visible}
      style={{ width: "50vw" }}
      footer={
        <div>
          <Button label="No" icon="pi pi-times" onClick={onHide} className="p-button-text" />
          <Button label="Yes" icon="pi pi-check" onClick={accept?accept:onConfirm} autoFocus />
        </div>
      }
      onHide={onHide}
    >
      <div>
        <p>{message}</p>
        {details && (
          <div style={{ marginTop: "1rem", fontWeight: "bold" }}>
            <pre>{JSON.stringify(details, null, 2)}</pre>
          </div>
        )}
      </div>
    </Dialog>
  );
};

export default ConfirmDialog;
