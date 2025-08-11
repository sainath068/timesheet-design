import React, { useState, useRef } from "react";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { Toast } from "primereact/toast";

const TaskModal = ({ visible, onHide, onSave, selectedUserID, currentUserID }) => {
  const [taskName, setTaskName] = useState("");
  const toast = useRef(null);
  // const hasAssignTasks
  const handleAdd = () => {
    if (!taskName.trim()) {
      toast.current?.show({
        severity: "error",
        summary: "Invalid Input",
        detail: "Task name cannot be empty.",
        life: 3000,
      });
      return;
    }

    // Determine assignedTo based on selectedUserID or currentUserID
    const assignedTo = selectedUserID || currentUserID;
    onSave({ taskName: taskName.trim(), assignedTo });
    setTaskName("");
    onHide();
  };

  const footer = (
    <div>
      <Button label="Cancel" icon="pi pi-times" onClick={onHide} className="p-button-text" />
      <Button
        label="Add Task"
        icon="pi pi-check"
        onClick={handleAdd}
        disabled={!taskName.trim()}
      />
    </div>
  );

  return (
    <Dialog
      header="Add New Task"
      visible={visible}
      style={{ width: "400px" }}
      modal
      className="p-fluid"
      footer={footer}
      onHide={onHide}
    >
      <div className="p-field" style={{ marginTop: "0px", padding: "0",display: "flex", flexDirection: "column" }}>
        <label htmlFor="taskName">Task Name</label>
        <InputText
          id="taskName"
          value={taskName}
          onChange={(e) => setTaskName(e.target.value)}
          placeholder="Enter task name"
        />
      </div>
      <Toast ref={toast} />
    </Dialog>
  );
};

export default TaskModal;