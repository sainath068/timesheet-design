import React, { useEffect, useRef } from "react";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { FloatLabel } from "primereact/floatlabel";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { Toast } from "primereact/toast";
import { useForm, Controller } from "react-hook-form";
import { classNames } from "primereact/utils";

// Privilege Constants
const PRIVILEGES = {
  CREATE: "029",
  UPDATE: "030",
  VIEW: "033",
  ASSIGN: "042",
};

// Constants
const DEFAULT_FORM_VALUES = {
  taskID: "",
  displayID: "",
  taskName: "",
  assignedTo: "",
  status: "Pending",
};
const getOptionsWithClear = (options, hasValue) => {
  if (!hasValue || !options.length) return options;
  return [{ label: "✖ Clear Selection", value: "" }, ...options];
};

const VALIDATION_RULES = {
  taskName: { required: "Task Name is required" },
};

const STATUS_OPTIONS = [
  { label: "Active", value: "Active" },
  { label: "Completed", value: "Completed" },
  { label: "Pending", value: "Pending" },
];

const ProjectTaskFormModal = ({
  visible,
  mode = "add",
  onHide,
  formData,
  setFormData,
  onSubmit,
  setModalMode,
  employees,
  projectID,
  accessToken,
  privileges = [], // New prop to receive privileges from parent
}) => {
  // Modal mode flags
  const isViewMode = mode === "view";
  const isAddMode = mode === "add";
  const isEditMode = mode === "edit";

  // Privilege checks
  const hasCreateAccess = privileges.includes(PRIVILEGES.CREATE);
  const hasUpdateAccess = privileges.includes(PRIVILEGES.UPDATE);
  const hasViewAccess = privileges.includes(PRIVILEGES.VIEW);
  const hasAssignAccess = privileges.includes(PRIVILEGES.ASSIGN); // 👈 New check


  // Toast ref
  const toast = useRef(null);

  // Form setup
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setFocus,
  } = useForm({
    defaultValues: DEFAULT_FORM_VALUES,
    mode: "onChange",
  });

  // Reset form when modal opens
  useEffect(() => {
    if (visible) {
      reset({
        taskID: formData?.taskID || "",
        displayID: formData?.displayID || "",
        taskName: formData?.taskName || "",
        assignedTo: formData?.assignedTo || "",
        status: formData?.status || "Pending",
      });
      setTimeout(() => setFocus("taskName"), 0);
    }
  }, [visible, formData, reset, setFocus]);

  // Handle form submission
  const onFormSubmit = async (data) => {
    if (isViewMode) return;

    // Privilege checks before submission
    if (isAddMode && !hasCreateAccess) {
      toast.current.show({
        severity: "warn",
        summary: "Unauthorized",
        detail: "You do not have permission to create tasks.",
        life: 3000,
      });
      return;
    }
    if (isEditMode && !hasUpdateAccess) {
      toast.current.show({
        severity: "warn",
        summary: "Unauthorized",
        detail: "You do not have permission to update tasks.",
        life: 3000,
      });
      return;
    }

    try {
      setFormData(data);
      await onSubmit(data);
    } catch (error) {
      console.error("Form Submission Error:", error.message);
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: error.message || "Failed to save task",
        life: 3000,
      });
    }
  };

  // Dialog header
  // const renderHeader = () => (
  //   <div style={{ display: "flex", alignItems: "center" }}>
  //     <i
  //       className="pi pi-check-square"
  //       style={{ marginRight: "0.5rem", fontSize: "1.5rem", color: "#007bff" }}
  //     />
  //     <span>{isAddMode ? "Add Task" : isEditMode ? "Update Task" : "View Task Details"}</span>
  //   </div>
  // );

  const renderHeader = () => (
    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      
     
         <i
        className="pi pi-check-square"
        style={{ fontSize: "1.5rem", color: "#007bff" }}
      />
  
      
     
      <span>{isAddMode ? "Add Task" : isEditMode ? "Update Task" : "View Task Details"}</span>
      {isViewMode && hasUpdateAccess && (
        <Button
          icon="pi pi-pencil"
          className="p-button-text p-button-rounded p-button-plain"
          onClick={() => setModalMode("edit")}
          tooltip="Edit Task"
          tooltipOptions={{ position: "top" }}
          style={{ fontSize: "0.8rem", width: "1.5rem", height: "1.5rem" }} // Smaller icon
        />
      )}
    </div>
  );

  // Form fields configuration
  const fields = [
    ...(isEditMode || isViewMode
      ? [
          {
            name: "displayID",
            label: "Task ID",
            type: "text",
            disabled: true,
          },
        ]
      : []),
    {
      name: "taskName",
      label: "Task Name",
      type: "text",
      rules: VALIDATION_RULES.taskName,
      disabled: (isEditMode && !hasUpdateAccess) || isViewMode,
    },
   {
  name: "assignedTo",
  label: "Assigned To",
  type: "dropdown",
  options: employees || [],
  placeholder: employees?.length ? "Select an employee" : "No employees available",
  disabled:
    (isEditMode && (!hasUpdateAccess || !hasAssignAccess)) || // 👈 added !hasAssignAccess
    isViewMode ||
    !employees?.length,
},

    ...(isEditMode || isViewMode
      ? [
          {
            name: "status",
            label: "Status",
            type: "dropdown",
            options: STATUS_OPTIONS,
            placeholder: "Select a status",
            disabled: (isEditMode && !hasUpdateAccess) || isViewMode,
          },
        ]
      : []),
  ];

  // Render form field
  const renderField = ({ name, label, type, disabled, rules, options, placeholder }) => (
    <div key={name} className="col-12" style={{ marginBottom: "1rem" }}>
      <Controller
        name={name}
        control={control}
        rules={rules}
        render={({ field }) => (
          <FloatLabel>
            {type === "dropdown" ? (
              <Dropdown
                id={field.name}
                {...field}
                //options={options}
                options={getOptionsWithClear(options, field.value)}
                optionLabel="label"
                optionValue="value"
                disabled={disabled}
                className={classNames({ "p-invalid": errors[name] })}
                placeholder={placeholder}
                style={{ width: "100%" }}
                //showClear
              />
            ) : (
              <InputText
                id={field.name}
                {...field}
                disabled={disabled}
                className={classNames({ "p-invalid": errors[name] })}
                style={{ width: "100%" }}
              />
            )}
            <label htmlFor={field.name}>
              {label}
              {rules?.required && <span className="required-indicator">*</span>}
            </label>
          </FloatLabel>
        )}
      />
      {errors[name] && (
        <small className="p-error" style={{ display: "block", marginTop: "0.3rem" }}>
          {errors[name].message}
        </small>
      )}
    </div>
  );

  // Dialog footer
  const renderFooter = () => (
    <div style={{ textAlign: "right" }}>
      <Button
        label="Cancel"
        icon="pi pi-times"
        className="p-button-text p-button-secondary"
        onClick={onHide}
        disabled={isSubmitting}
      />
      {!isViewMode && (
        <Button
          label={isAddMode ? "Add" : "Save"}
          icon="pi pi-check"
          type="submit"
          form="task-form"
          disabled={
            isSubmitting ||
            (isAddMode && !hasCreateAccess) ||
            (isEditMode && !hasUpdateAccess)
          }
          loading={isSubmitting}
          className="p-button-primary"
        />
      )}
      {/* {isViewMode && hasUpdateAccess && (
        <Button
          label="Edit Task"
          icon="pi pi-pencil"
          onClick={() => setModalMode("edit")}
          className="p-button-primary"
          disabled={isSubmitting}
        />
      )} */}
    </div>
  );

  // Check if user has permission to view the modal
  if (visible && !hasViewAccess && !hasCreateAccess && !hasUpdateAccess) {
    toast.current?.show({
      severity: "warn",
      summary: "Unauthorized",
      detail: "You do not have permission to access this form.",
      life: 3000,
    });
    onHide();
    return null;
  }

  return (
    <Dialog
      header={renderHeader}
      visible={visible}
      style={{ width: "500px" }}
      modal
      draggable={false}
      breakpoints={{ "960px": "75vw", "641px": "100vw" }}
      className="p-fluid task-form-modal"
      footer={renderFooter}
      onHide={onHide}
    >
      <Toast ref={toast} />
      <form id="task-form" onSubmit={handleSubmit(onFormSubmit)} className="p-fluid">
        <div className="grid">{fields.map(renderField)}</div>
      </form>
    </Dialog>
  );
};

export default ProjectTaskFormModal;