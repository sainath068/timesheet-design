import React, { useState, useEffect } from "react";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";

const ClientProjectFormModal = ({
  visible,
  mode = "add", // "add", "edit", "view"
  formData,
  setFormData,
  onHide,
  onSubmit,
  setModalMode,
  clientID,
  projectsData, // For reference to existing projects
}) => {
  const isViewMode = mode === "view";
  const isAddMode = mode === "add";
  const isEditMode = mode === "edit";
  const dialogTitle = isAddMode ? "Add Project" : isEditMode ? "Edit Project" : "View Project";

  // Status options
  const statusOptions = [
    { label: "Active", value: "Active" },
    { label: "In Progress", value: "In Progress" },
    { label: "Pending", value: "Pending" },
    { label: "Completed", value: "Completed" },
    { label: "Archived", value: "Archived" },
  ];

  // Team members who can be assigned to projects
  const [teamMembers, setTeamMembers] = useState([]);

  // Load team members (in a real app, this would be an API call)
  useEffect(() => {
    // Simulating team members from existing projects
    if (projectsData && projectsData.length > 0) {
      const members = new Set();
      projectsData.forEach(project => {
        if (project.assignedTo) {
          members.add(project.assignedTo);
        }
      });
      
      // Add some default team members if none exist
      if (members.size === 0) {
        members.add("John Doe");
        members.add("Jane Smith");
        members.add("Michael Brown");
        members.add("Lisa White");
        members.add("David Green");
      }
      
      // Convert to dropdown format
      const teamMemberOptions = Array.from(members).map(member => ({
        label: member,
        value: member
      }));
      
      setTeamMembers(teamMemberOptions);
    } else {
      // Default team members if no projects data
      setTeamMembers([
        { label: "John Doe", value: "John Doe" },
        { label: "Jane Smith", value: "Jane Smith" },
        { label: "Michael Brown", value: "Michael Brown" },
        { label: "Lisa White", value: "Lisa White" },
        { label: "David Green", value: "David Green" }
      ]);
    }
  }, [projectsData]);

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle calendar change
  const handleDateChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Clear form on hide
  useEffect(() => {
    if (!visible) {
      // Reset form if needed when modal is closed
    }
  }, [visible]);

  const renderHeader = () => (
    <div className="dialog-header" style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
      <h4 style={{ margin: 0 }}>
        {isAddMode ? "Add Project" : isEditMode ? "Edit Project" : "Project Details"}
      </h4>
      {isViewMode && (
        <Button
          icon="pi pi-pencil"
          className="p-button-rounded p-button-text p-button-plain"
          onClick={() => setModalMode("edit")}
          tooltip="Edit Project"
          style={{ height: "fit-content", width: "fit-content" }}
          tooltipOptions={{ position: "bottom" }}
        />
      )}
    </div>
  );

  // Footer buttons based on mode
  const renderFooter = () => {
    if (isViewMode) {
      return (
        <div className="flex justify-content-end gap-2">
          <Button
            label="Cancel"
            icon="pi pi-times"
            onClick={onHide}
            className="p-button-text"
          />
        </div>
      );
    }

    return (
      <div>
        <Button
          label="Cancel"
          icon="pi pi-times"
          onClick={onHide}
          className="p-button-text"
        />
        <Button
          label={isAddMode ? "Save" : "Update"}
          icon="pi pi-check"
          onClick={onSubmit}
          autoFocus
        />
      </div>
    );
  };

  return (
    <Dialog
      header={renderHeader}
      visible={visible}
      style={{ width: "50vw" }}
      onHide={onHide}
      footer={renderFooter()}
      modal
      closeOnEscape
      dismissableMask
    >
      <div className="p-fluid">
        <div className="field">
          <label htmlFor="projectID">Project ID*</label>
          <InputText
            id="projectID"
            name="projectID"
            value={formData.projectID || ""}
            onChange={handleChange}
            disabled={isViewMode}
            required
            className={!formData.projectID && "p-invalid"}
          />
          {!formData.projectID && <small className="p-error">Project ID is required</small>}
        </div>

        <div className="field">
          <label htmlFor="name">Project Name*</label>
          <InputText
            id="name"
            name="name"
            value={formData.name || ""}
            onChange={handleChange}
            required
            disabled={isViewMode}
            className={!formData.name && "p-invalid"}
          />
          {!formData.name && <small className="p-error">Project name is required</small>}
        </div>

        <div className="grid">
          <div className="col-6">
            <div className="field">
              <label htmlFor="startDate">Start Date</label>
              <Calendar
                id="startDate"
                value={formData.startDate ? new Date(formData.startDate) : null}
                onChange={(e) => handleDateChange("startDate", e.value)}
                showIcon
                disabled={isViewMode}
                dateFormat="dd/mm/yy"
              />
            </div>
          </div>
          <div className="col-6">
            <div className="field">
              <label htmlFor="endDate">End Date</label>
              <Calendar
                id="endDate"
                value={formData.endDate ? new Date(formData.endDate) : null}
                onChange={(e) => handleDateChange("endDate", e.value)}
                showIcon
                disabled={isViewMode}
                dateFormat="dd/mm/yy"
                minDate={formData.startDate ? new Date(formData.startDate) : null}
              />
            </div>
          </div>
        </div>

        <div className="grid">
          <div className="col-6">
            <div className="field">
              <label htmlFor="status">Status</label>
              <Dropdown
                id="status"
                name="status"
                value={formData.status || "Active"}
                options={statusOptions}
                onChange={handleChange}
                // placeholder="Select Status"
                disabled={isViewMode}
                showClear
              />
            </div>
          </div>
          <div className="col-6">
            <div className="field">
              <label htmlFor="assignedTo">Created By</label>
              <Dropdown
                id="assignedTo"
                name="assignedTo"
                value={formData.assignedTo || ""}
                options={teamMembers}
                onChange={handleChange}
                placeholder="Select Team Member"
                disabled={isViewMode}
                filter
                filterBy="label"
                showClear
              />
            </div>
          </div>
        </div>

        {/* Hidden client ID field - this ensures the project is linked to the client */}
        <input 
          // type="hidden" 
          name="clientID" 
          value={clientID || formData.clientID || ""} 
        />
      </div>
    </Dialog>
  );
};

export default ClientProjectFormModal;