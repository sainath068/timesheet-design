import React, { useState, useEffect } from "react";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { MultiSelect } from "primereact/multiselect";
import { FloatLabel } from "primereact/floatlabel";
import { Button } from "primereact/button";

// Pass employeeOptions from parent
const UserFormModal = ({
  visible,
  onHide,
  formData,
  setFormData,
  mode,
  setModalMode,
  onSubmit,
  employeeOptions = []
}) => {
  const isViewMode = mode === "view";

  const roleOptions = [
    { label: "Admin", value: "Admin" },
    { label: "Manager", value: "Manager" },
    { label: "Employee", value: "Employee" },
    { label: "Team Lead", value: "TeamLead" }
  ];

  const rolePermissionsMap = {
    Admin: ["Manage Users", "Manage Projects", "Manage Reports", "Full Access"],
    Manager: ["View Projects", "Manage Team", "Approve Timesheets"],
    TeamLead: ["Manage Tasks", "Approve Requests"],
    Employee: ["View Tasks", "Submit Timesheets"]
  };

  const [availablePermissions, setAvailablePermissions] = useState([]);

  useEffect(() => {
    if (formData.role && rolePermissionsMap[formData.role]) {
      setAvailablePermissions(rolePermissionsMap[formData.role]);
    } else {
      setAvailablePermissions([]);
    }
  }, [formData.role]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field === "role" && rolePermissionsMap[value]) {
      setFormData((prev) => ({
        ...prev,
        role: value,
        permissions: rolePermissionsMap[value]
      }));
    }
  };

  const handleSubmit = () => {
    onSubmit();
  };

  return (
    <Dialog
      header={mode === "edit" ? "Edit User" : mode === "view" ? "View User" : "Add User"}
      visible={visible}
      style={{ width: "600px" }}
      modal
      breakpoints={{ "960px": "75vw", "641px": "100vw" }}
      className="p-fluid"
      onHide={onHide}
    >
      <div className="p-grid p-fluid">
        <div className="p-field p-col-12">
          <FloatLabel>
            <InputText
              id="username"
              value={formData.username}
              onChange={(e) => handleChange("username", e.target.value)}
              disabled={isViewMode}
            />
            <label htmlFor="username">Username</label>
          </FloatLabel>
        </div>

        <div className="p-field p-col-12">
          <FloatLabel>
            <Dropdown
              id="linkedEmployee"
              value={formData.linkedEmployee}
              options={employeeOptions}
              onChange={(e) => handleChange("linkedEmployee", e.value)}
              disabled={isViewMode}
              placeholder="Select Employee"
              optionLabel="label"
              optionValue="value"
            />
            <label htmlFor="linkedEmployee">Link to Employee</label>
          </FloatLabel>
        </div>

        <div className="p-field p-col-12">
          <FloatLabel>
            <Dropdown
              id="role"
              value={formData.role}
              options={roleOptions}
              onChange={(e) => handleChange("role", e.value)}
              disabled={isViewMode}
              placeholder="Select Role"
            />
            <label htmlFor="role">Role</label>
          </FloatLabel>
        </div>

        <div className="p-field p-col-12">
          <FloatLabel>
            <MultiSelect
              id="permissions"
              value={formData.permissions || []}
              options={availablePermissions.map(p => ({ label: p, value: p }))}
              onChange={(e) => handleChange("permissions", e.value)}
              disabled={isViewMode}
              placeholder="Select Permissions"
              display="chip"
            />
            <label htmlFor="permissions">Permissions</label>
          </FloatLabel>
        </div>

        {!isViewMode && (
          <div className="p-field p-col-12" style={{ textAlign: "right", marginTop: "1rem" }}>
            <Button label={mode === "edit" ? "Update User" : "Add User"} icon="pi pi-check" onClick={handleSubmit} />
          </div>
        )}
      </div>
    </Dialog>
  );
};

export default UserFormModal;
