import React from "react";
import { Dropdown } from "primereact/dropdown";
import { Button } from "primereact/button";

const TaskDropdown = ({ value, options, onChange, disabled, onAddTaskClick }) => (
  <Dropdown
    value={value}
    options={options}
    onChange={onChange}
    disabled={disabled}
    placeholder="Select Task"
    style={{  backgroundColor: disabled ? "#e9ecef" : "#fff" ,width: "100%"}}
    panelFooterTemplate={() => (
      <div
        style={{
          padding: "0.5rem",
          borderTop: "1px solid #ddd",
          textAlign: "center",
        }}
      >
        <Button
          label="Add New Task"
          icon="pi pi-plus"
          className="p-button-text"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onAddTaskClick();
          }}
        />
      </div>
    )}
  />
);

export default TaskDropdown;
