import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSelector } from "react-redux";
import { useForm, Controller } from "react-hook-form";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { FloatLabel } from "primereact/floatlabel";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { InputTextarea } from "primereact/inputtextarea";
import { Toast } from "primereact/toast";
import { classNames } from "primereact/utils";
import {
  createProject,
  updateProject,
  getClientTable,
  getContactByID,
} from "../../../Services/Api_Services";
import "./projectModal.css";
import ContactFormModal from "../contact/contactModal";
import ClientFormModal from "../client/addClientModal";

// Constants for privilege codes
const PRIVILEGES = {
  FULL_ACCESS: "036",
  ADD_PROJECTS: "017",
  VIEW_PROJECTS: "018",
  EDIT_PROJECTS: "019",
};

// Default form values
const DEFAULT_FORM_VALUES = {
  projectID: "",
  projectName: "",
  clientID: "",
  clientName: "",
  contactID: "",
  startDate: null,
  endDate: null,
  status: "Active",
  createdByName: "",
  description: "",
};

// Validation rules
const VALIDATION_RULES = {
  projectName: {
    required: "Project name is required",
    pattern: {
      value: /^[a-zA-Z0-9\s\-_]*$/,
      message: "Project name cannot contain special characters (e.g., !@#$%^&*)",
    },
  },
  clientID: { required: "Client is required" },
  contactID: { required: "Contact is required" },
  status: { required: "Status is required" },
};

const getOptionsWithClear = (options, hasValue) => {
  if (!hasValue || !options.length) return options;
  return [
    { label: "✖ Clear Selection", value: "" },
    ...options
  ];
};
// Status options
const STATUS_OPTIONS = [
  { label: "Active", value: "Active" },
  { label: "In Progress", value: "In Progress" },
  { label: "Pending", value: "Pending" },
  { label: "Completed", value: "Completed" },
  { label: "Archived", value: "Archived" },
];

const ProjectFormModal = ({
  visible,
  mode = "add",
  formData,
  setFormData,
  onHide,
  onSubmit,
  setModalMode,
  projectsData,
  clientID,
  showClientIDField = false,
  clientData = [],
  contactData = [],
  onDataUpdate,
}) => {
  // Modal mode flags
  const isViewMode = mode === "view";
  const isAddMode = mode === "add";
  const isEditMode = mode === "edit";

  // State and refs
  const toast = useRef(null);
  
  const [loading, setLoading] = useState(false);
  const [clientOptions, setClientOptions] = useState([]);
  const [contactOptions, setContactOptions] = useState([]);
  const [expandedSections, setExpandedSections] = useState({
    projectInfo: true,
    clientInfo: true,
    dates: true,
    additionalInfo: false,
    status: isEditMode || isViewMode,
  });
  const [showClientModal, setShowClientModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  // Redux selectors
  const accessToken = useSelector((state) => state.auth.accessToken);
  const privileges = useSelector((state) => state.auth.privileges || []);

  // Permission checks
  const hasFullAccess = privileges.includes(PRIVILEGES.FULL_ACCESS);
  const hasAddProjects =
    hasFullAccess || privileges.includes(PRIVILEGES.ADD_PROJECTS);
  const hasViewProjects =
    hasFullAccess || privileges.includes(PRIVILEGES.VIEW_PROJECTS);
  const hasEditProjects =
    hasFullAccess || privileges.includes(PRIVILEGES.EDIT_PROJECTS);
  const hasPermissionForMode = isAddMode
    ? hasAddProjects
    : isEditMode
    ? hasEditProjects
    : hasViewProjects;

  // Form setup
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setFocus,
    setValue,
    watch,
  } = useForm({
    defaultValues: DEFAULT_FORM_VALUES,
    mode: "onChange",
  });
  const watchedClientID = watch("clientID");

  // Validate project name uniqueness
  const validateProjectName = useCallback(
    (value) => {
      if (!value) return true;
      const normalizedValue = value.trim().toLowerCase();
      const isDuplicate = projectsData.some((project) => {
        const projectName = (project.projectName || project.name || "")
          .trim()
          .toLowerCase();
        return isEditMode
          ? projectName === normalizedValue &&
              project.projectID !== formData?.projectID
          : projectName === normalizedValue;
      });
      return isDuplicate ? "Project name already exists" : true;
    },
    [projectsData, isEditMode, formData?.projectID]
  );

  // Fetch client options
  useEffect(() => {
    let isMounted = true;

    const fetchClients = async () => {
      if (!hasViewProjects) return;
      try {
        const data = await getClientTable(accessToken);
        if (isMounted) {
          const clientDropdown = data.clients.map((client) => ({
            label: client.companyName,
            value: client.clientID,
          }));
          setClientOptions(clientDropdown);
        }
      } catch (err) {
        if (isMounted && toast.current) {
          console.error("Failed to load clients:", err.message);
          toast.current.show({
            severity: "error",
            summary: "Error",
            detail: "Failed to load clients",
            life: 3000,
          });
        }
      }
    };

    fetchClients();

    return () => {
      isMounted = false;
    };
  }, [accessToken, hasViewProjects]);

  // Fetch contacts when clientID changes
  useEffect(() => {
    const fetchContacts = async () => {
      if (watchedClientID && hasViewProjects) {
        try {
          const contactRes = await getContactByID(accessToken, watchedClientID);
          const contactDropdown = contactRes.contacts.map((contact) => ({
            label: `${contact.firstName} ${contact.middleName || ""} ${
              contact.lastName
            }`.trim(),
            value: contact.contactID,
          }));
          setContactOptions(contactDropdown);
          const selectedClient = clientOptions.find(
            (client) => client.value === watchedClientID
          );
          if (selectedClient) {
            setValue("clientName", selectedClient.label);
          }
        } catch (err) {
          console.error("Failed to load contacts:", err.message);
          setContactOptions([]);
          toast.current.show({
            severity: "error",
            summary: "Error",
            detail: "Failed to load contacts",
            life: 3000,
          });
        }
      } else {
        setContactOptions([]);
        setValue("contactID", "");
        setValue("clientName", "");
      }
    };
    fetchContacts();
  }, [watchedClientID, accessToken, setValue, hasViewProjects]);

  // Reset form when modal opens
  useEffect(() => {
    if (visible) {
      reset({
        ...DEFAULT_FORM_VALUES,
        projectID: formData?.projectID || "",
        displayID: formData?.displayID || "",
        projectName: formData?.projectName || "",
        clientID: formData?.clientID || clientID || "",
        clientName: formData?.clientName || "",
        contactName: formData?.contactName || "",
        contactID: formData?.contactID || "",
        startDate: formData?.startDate ? new Date(formData.startDate) : null,
        endDate: formData?.endDate ? new Date(formData.endDate) : null,
        status: formData?.status || "Active",
        createdByName: formData?.createdByName || "",
        description: formData?.description || "",
      });
      setTimeout(() => setFocus("projectName"), 0);
    }
  }, [visible, formData, clientID, reset, setFocus]);

  // Toggle section visibility
  const toggleSection = (section) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  // Format date for API submission
  const formatDate = (date) => {
    if (!date) return undefined;
    const dateObj = date instanceof Date ? date : new Date(date);
    if (isNaN(dateObj.getTime())) return undefined;
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const handleFormSubmit = async (data) => {
    if (!hasPermissionForMode) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: `You do not have permission to ${
          isAddMode ? "add" : "edit"
        } projects.`,
        life: 4000,
      });
      return;
    }

    try {
      setLoading(true);
      if (!accessToken)
        throw new Error("No access token found. Please log in.");
      const formattedData = {
        ...data,
        projectID: formData?.projectID || undefined,
        startDate: data.startDate ? formatDate(data.startDate) : undefined,
        endDate: data.endDate ? formatDate(data.endDate) : undefined,
        clientName: data.clientName || "",
        contactName: data.contactName || "",
      };
      let response;
      if (isAddMode) {
        response = await createProject(accessToken, formattedData);
        toast.current.show({
          severity: "success",
          summary: "Success",
          detail: "Project created successfully",
          life: 3000,
        });
      } else if (isEditMode) {
        if (!formData?.projectID)
          throw new Error("Missing project ID for update");
        response = await updateProject(accessToken, formattedData);
        toast.current.show({
          severity: "success",
          summary: "Success",
          detail: "Project updated successfully",
          life: 3000,
        });
      }
      onHide();
      Promise.all([
        onSubmit(response).catch((error) => {
          console.error("Error in onSubmit:", error);
          toast.current.show({
            severity: "warn",
            summary: "Warning",
            detail: "Project saved, but failed to refresh data",
            life: 3000,
          });
        }),
        onDataUpdate
          ? onDataUpdate().catch((error) => {
              console.error("Error in onDataUpdate:", error);
              toast.current.show({
                severity: "warn",
                summary: "Warning",
                detail: "Project saved, but failed to update data",
                life: 3000,
              });
            })
          : Promise.resolve(),
      ]);
    } catch (error) {
      console.error("Error saving project:", error);
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: error.message || "Failed to save project",
        life: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  // Render form field
  const renderField = useCallback(
    ({
      name,
      label,
      type = "text",
      rules = {},
      options = [],
      tooltip = null,
    }) => (
      <div className="field col-12 md:col-6" key={name} style={{marginTop:0}}>
        <Controller
          name={name}
          control={control}
          rules={
            name === "projectName"
              ? { ...rules, validate: validateProjectName }
              : rules
          }
          render={({ field }) => (
            <FloatLabel>
              {type === "dropdown" ? (
                <Dropdown
  id={name}
 
  {...field}
  options={options}
  showClear
  filter
  optionLabel="label"
  optionValue="value"
  
  disabled={
    isViewMode ||
    !hasPermissionForMode ||
    (name === "contactID" && !watchedClientID)
  }
  className={classNames({ "p-invalid": !!errors[name] })}
  style={{ width: "100%" }}
  placeholder={
    name === "contactID" && !watchedClientID
      ? "Select a client first"
      : `Select ${label.toLowerCase()}`
  }
  panelFooterTemplate={
    name === "clientID"
      ? () => (
          <div style={{  textAlign: "center" }}>
            <Button
              label="Add New Client"
              icon="pi pi-plus"
              className="p-button-text p-button-sm"
              onClick={() => setShowClientModal(true)}
            />
          </div>
        )
      : name === "contactID"
      ? () => (
          <div style={{  textAlign: "center" }}>
            <Button
              label="Add New Contact"
              icon="pi pi-plus"
              className="p-button-text p-button-sm"
              onClick={() => setShowContactModal(true)}
              disabled={!watchedClientID}
            />
          </div>
        )
      : null
  }
/>

              ) : type === "calendar" ? (
                <Calendar
                  id={name}
                  {...field}
                  showIcon
                  disabled={isViewMode || !hasPermissionForMode}
                  dateFormat="dd/mm/yy"
                  className={classNames({ "p-invalid": !!errors[name] })}
                  style={{ width: "100%" }}
                />
              ) : type === "textarea" ? (
                <InputTextarea
                  id={name}
                  {...field}
                  rows={5}
                  disabled={isViewMode || !hasPermissionForMode}
                  className={classNames({ "p-invalid": !!errors[name] })}
                  style={{ width: "100%" }}
                />
              ) : (
                <InputText
                  id={name}
                  {...field}
                  type={type}
                  disabled={
                    isViewMode ||
                    !hasPermissionForMode ||
                    (name === "projectID" && !isAddMode) ||
                    (isEditMode && (name === "projectID" || name === "displayID")) ||
                    (name === "createdByName" && !isAddMode)
                  }
                  className={classNames({ "p-invalid": !!errors[name] })}
                  style={{ width: "100%" }}
                  tooltip={tooltip}
                  tooltipOptions={{ position: "top", event: "focus" }}
                />
              )}
              <label htmlFor={name}>
                {label}
                {rules?.required && (
                  <span className="required-indicator">*</span>
                )}
              </label>
            </FloatLabel>
          )}
        />
        {errors[name] && (
          <small
            className="p-error"
            style={{ display: "block", marginTop: "0.3rem" }}
          >
            {errors[name].message}
          </small>
        )}
      </div>
    ),
    [
      control,
      errors,
      isViewMode,
      hasPermissionForMode,
      watchedClientID,
      validateProjectName,
    ]
  );

  // Render dialog header
  const renderHeader = () => (
    <div
      className="dialog-header"
      style={{ display: "flex", alignItems: "center" }}
    >
      <i
        className="pi pi-folder"
        style={{ marginRight: "0.5rem", fontSize: "1.5rem", color: "#007bff" }}
      />
      <h4 style={{ margin: 0 }}>
        {isAddMode
          ? "Add Project"
          : isEditMode
          ? "Update Project"
          : "View Project"}
      </h4>
      {isViewMode && hasEditProjects && (
        <Button
          icon="pi pi-pencil"
          className="p-button-rounded p-button-text p-button-primary"
          onClick={() => setModalMode("edit")}
          tooltip="Edit Project"
          tooltipOptions={{ position: "bottom" }}
          style={{
            marginLeft: "1rem",
            fontSize: "1.2rem",
            height: "1.5rem",
            width: "1.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        />
      )}
    </div>
  );

  // Render section
  const renderSection = (sectionKey, title, content) => (
    <div className="section p-mb-3">
      <div
        className="section-header"
        onClick={() => toggleSection(sectionKey)}
        style={{
          cursor: "pointer",
          padding: "1rem",
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <h5 style={{ margin: 0 }}>{title}</h5>
        <i
          className={classNames(
            "pi",
            expandedSections[sectionKey] ? "pi-chevron-down" : "pi-chevron-up"
          )}
          style={{ fontSize: "1rem" }}
        />
      </div>
      <div
        className="section-content"
        style={{ display: expandedSections[sectionKey] ? "block" : "none" }}
      >
        <div className="grid">
          {content}
        </div>
      </div>
    </div>
  );

  // Handle permission denied case
  if (!hasPermissionForMode) {
    return (
      <Dialog
        header={renderHeader()}
        visible={visible}
        style={{ width: "60vw", maxWidth: "700px" }}
        onHide={onHide}
        modal
        draggable={false}
        resizable={false}
        className="project-form-modal"
      >
        <div style={{ padding: "1rem" }}>
          <p>
            You do not have permission to{" "}
            {isAddMode ? "add" : isEditMode ? "edit" : "view"} projects.
          </p>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      visible={visible}
      style={{ width: "60vw", maxWidth: "700px" }}
      header={renderHeader}
      footer={
        <div className="footer-buttons">
          <Button
            label="Cancel"
            icon="pi pi-times"
            className="p-button-text p-button-secondary"
            onClick={onHide}
            disabled={loading}
          />
          {!isViewMode && (
            <Button
              label={isAddMode ? "Add" : "Save"}
              icon="pi pi-check"
              type="submit"
              form="project-form"
              disabled={isSubmitting || loading || !hasPermissionForMode}
              loading={loading}
              className="p-button-primary"
            />
          )}
        </div>
      }
      onHide={onHide}
      modal
      draggable={false}
      resizable={false}
      className="project-form-modal"
    >
      <Toast ref={toast} />
      <form
        id="project-form"
        onSubmit={handleSubmit(handleFormSubmit)}
        className="p-fluid formgrid"
        
      >
        {renderSection(
          "projectInfo",
          "Project Information",
          <>
            {!isAddMode &&
              renderField({
                name: "displayID",
                label: "Project ID",
                tooltip: "Unique identifier for the project",
              })}
            {renderField({
              name: "projectName",
              label: "Project Name",
              rules: VALIDATION_RULES.projectName,
              tooltip: "Enter the project name",
            })}
          </>
        )}

        {renderSection(
          "clientInfo",
          "Client Information",
          <>
            {renderField({
              name: "clientID",
              label: "Client Name",
              type: "dropdown",
              rules: VALIDATION_RULES.clientID,
              options: clientOptions,
              tooltip: "Select the client for this project",
            })}
            {renderField({
              name: "contactID",
              label: "Contact Name",
              type: "dropdown",
              rules: VALIDATION_RULES.contactID,
              options: contactOptions,
              tooltip: "Select the contact person for the client",
            })}
            {showClientIDField &&
              renderField({
                name: "clientIDText",
                label: "Client ID",
                tooltip: "Client ID for reference",
              })}
          </>
        )}

        {renderSection(
          "dates",
          "Project Dates",
          <>
            {renderField({
              name: "startDate",
              label: "Start Date",
              type: "calendar",
              tooltip: "Select the project start date",
            })}
            {renderField({
              name: "endDate",
              label: "End Date",
              type: "calendar",
              tooltip: "Select the project end date",
            })}
          </>
        )}

        {renderSection(
          "additionalInfo",
          "Additional Information",
          renderField({
            name: "description",
            label: "Description",
            type: "textarea",
            tooltip: "Enter a description of the project",
          })
        )}

        {(isEditMode || isViewMode) &&
          renderSection(
            "status",
            "Project Metadata",
            <>
              {renderField({
                name: "status",
                label: "Project Status",
                type: "dropdown",
                rules: VALIDATION_RULES.status,
                options: STATUS_OPTIONS,
                tooltip: "Select the current status of the project",
              })}
              {!isAddMode &&
                renderField({
                  name: "createdByName",
                  label: "Created By",
                  tooltip: "User who created the project",
                })}
            </>
          )}

      </form>
      <ClientFormModal
        visible={showClientModal}
        mode="add"
        clientsData={[]}
        onHide={() => setShowClientModal(false)}
        onSubmit={async () => {
          setShowClientModal(false);
          const data = await getClientTable(accessToken);
          const clientDropdown = data.clients.map((client) => ({
            label: client.companyName,
            value: client.clientID,
          }));
          setClientOptions(clientDropdown);
        }}
        setModalMode={() => {}}
      />

      <ContactFormModal
        visible={showContactModal}
        mode="add"
        contacts={[]}
        onHide={() => setShowContactModal(false)}
        onSubmit={async () => {
          setShowContactModal(false);
          if (watchedClientID) {
            const contactRes = await getContactByID(accessToken, watchedClientID);
            const contactDropdown = contactRes.contacts.map((contact) => ({
              label: `${contact.firstName} ${contact.middleName || ""} ${contact.lastName}`.trim(),
              value: contact.contactID,
            }));
            setContactOptions(contactDropdown);
          }
        }}
        setModalMode={() => {}}
        accessToken={accessToken}
      />
    </Dialog>
  );
};

export default ProjectFormModal;