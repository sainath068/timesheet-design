import React, { useState, useEffect, useCallback, useRef } from "react";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { FloatLabel } from "primereact/floatlabel";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { useForm, Controller } from "react-hook-form";
import { Toast } from "primereact/toast";
import { Tooltip } from "primereact/tooltip";
import { classNames } from "primereact/utils";
import AddressForm from "../../addressForm"; // Adjust the import path as needed
import "./employeeModal.css";
import { useSelector } from "react-redux";
import { getLookupTables } from "../../../Services/Api_Services";
import AddCategoryModal from "../Lookup/addCategory"; // ✅ Default export
import { getClientTable } from "../../../Services/Api_Services"; // Assuming same function can be reused
import ClientFormModal from "../client/addClientModal"; // Reuse the existing client modal

// Define privilege handlers for Employee-related actions
const PRIVILEGE_HANDLERS = {
  1: {
    label: "Employee",
    "001": "CREATE_EMPLOYEE",
    "002": "VIEW_EMPLOYEES",
    "003": "DELETE_EMPLOYEE",
    "004": "EDIT_OWN_PROFILE",
  },
};
const getOptionsWithClear = (options, hasValue) => {
  if (!hasValue || !options.length) return options;
  return [{ label: "✖ Clear Selection", value: "" }, ...options];
};
const validationRules = {
  firstName: {
    required: "First name is required",
    pattern: {
      value: /^[a-zA-Z\s_]*$/,
      message: "First name can only contain letters, spaces, or underscores",
    },
  },
  lastName: {
    pattern: {
      value: /^[a-zA-Z\s_]*$/,
      message: "Last name can only contain letters, spaces, or underscores",
    },
  },
  officialEmail: {
    required: "Official email is required",
    pattern: {
      value: /\S+@\S+\.\S+/,
      message: "Invalid email format (e.g., user@domain.com)",
    },
  },
  secondaryEmail: {
    pattern: {
      value: /\S+@\S+\.\S+/,
      message: "Invalid email format (e.g., user@domain.com)",
    },
  },
  mobileNumber: {
    pattern: {
      value: /^[0-9]{10}$/,
      message: "Enter a 10-digit mobile number (e.g., 1234567890)",
    },
  },
  phoneNumber: {
    pattern: {
      value: /^[0-9]{10}$/,
      message: "Enter a 10-digit phone number (e.g., 1234567890)",
    },
  },
};

const EmployeeFormModal = ({
  visible,
  mode = "add",
  onHide,
  formData,
  setFormData,
  onSubmit,
  setModalMode,
  employeeData,
  modalLoading,
  setModalLoading,
}) => {
  console.log("formdata in employee formmodal", formData);

  const isViewMode = mode === "view";
  const isAddMode = mode === "add";
  const isEditMode = mode === "edit";
  const toast = useRef(null);
  const [expandedSections, setExpandedSections] = useState({
    personalInfo: true,
    contactInfo: true,
    employmentDetails: true,
    addressInfo: false,
  });
  const [lastChangedField, setLastChangedField] = useState(null);

  const privileges = useSelector((state) => state.auth.privileges || []);

  const hasCreateEmployee = privileges.includes("001");
  const hasViewEmployees = privileges.includes("002");
  const hasDeleteEmployee = privileges.includes("003");
  const hasEditEmployee =
    privileges.includes("004") && privileges.includes("001");
  const hasFullAccess = privileges.includes("036");
  const canCreateLookup = privileges.includes("038");
  let hasPermissionForMode = false;
  if (isAddMode) {
    hasPermissionForMode = hasFullAccess || hasCreateEmployee;
  } else if (isEditMode) {
    hasPermissionForMode = hasFullAccess || hasEditEmployee;
  } else if (isViewMode) {
    hasPermissionForMode = hasFullAccess || hasViewEmployees;
  }

  const [designationOptions, setDesignationOptions] = useState([]);
  const [departmentOptions, setDepartmentOptions] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [labourCategoryOptions, setLabourCategoryOptions] = useState([]);

  const [showAddModal, setShowAddModal] = useState({
    type: null,
    visible: false,
  });

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setFocus,
    setValue,
    setError,
    clearErrors,
    watch,
  } = useForm({
    defaultValues: {
      userID: formData?.empId || "",
      firstName: formData?.firstName || "",
      middleName: formData?.middleName || "",
      lastName: formData?.lastName || "",
      officialEmail: formData?.officialEmail || "",
      secondaryEmail: formData?.secondaryEmail || "",
      mobileNumber: formData?.mobileNumber || "",
      phoneNumber: formData?.phoneNumber || "",
      designation: formData?.designation || "",
      department: formData?.department || "",
      empStatus: formData?.empStatus || "Active",
      company: formData?.company || "",
      category: formData?.category || "",
      labourCategory: formData?.labourCategory || "",
      street1: formData?.street1 || "",
      street2: formData?.street2 || "",
      city: formData?.city || "",
      state: formData?.state || "",
      country: formData?.country || "",
      zip: formData?.zip || "",
    },
    mode: "onChange",
  });

  const firstName = watch("firstName");
  const lastName = watch("lastName");

 useEffect(() => {
  if (isViewMode) {
    clearErrors(["firstName", "lastName"]);
    return;
  }

  if (firstName && employeeData.length > 0) {
    const exists = employeeData.some(emp => {
      const sameFirst = emp.firstName.toLowerCase() === firstName.toLowerCase();
      const sameLast  = lastName
        ? emp.lastName.toLowerCase() === lastName.toLowerCase()
        : (!emp.lastName || emp.lastName.trim() === "");
      const isOther   = isEditMode ? emp.empId !== formData?.empId : true;
      return sameFirst && sameLast && isOther;
    });

    if (exists) {
      const msg = "This first name and last name combination already exists.";
      if (lastChangedField === "firstName") {
        setError("lastName", { type: "manual", message: msg });
        clearErrors("firstName");
      } else {
        setError("firstName", { type: "manual", message: msg });
        clearErrors("lastName");
      }
    } else {
      clearErrors(["firstName", "lastName"]);
    }
  } else {
    clearErrors(["firstName", "lastName"]);
  }
}, [
  firstName,
  lastName,
  lastChangedField,
  employeeData,
  setError,
  clearErrors,
  isEditMode,
  isViewMode,
  formData?.empId,
]);

 
  useEffect(() => {
    if (visible) {
      reset({
        userID: formData?.empId || "",
        firstName: formData?.firstName || "",
        middleName: formData?.middleName || "",
        lastName: formData?.lastName || "",
        officialEmail: formData?.officialEmail || "",
        secondaryEmail: formData?.secondaryEmail || "",
        mobileNumber: formData?.mobileNumber || "",
        phoneNumber: formData?.phoneNumber || "",
        designation: formData?.designation || "",
        department: formData?.department || "",
        empStatus: formData?.empStatus || "Active",
        company: formData?.company || "",
        category: formData?.category || "",
        labourCategory: formData?.labourCategory || "",
        street1: formData?.street1 || "",
        street2: formData?.street2 || "",
        city: formData?.city || "",
        state: formData?.state || "",
        country: formData?.country || "",
        zip: formData?.zip || "",
      });
      setTimeout(() => {
        setFocus("firstName");
      }, 0);
    }
  }, [visible, formData, reset, setFocus]);

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleFormSubmit = async (data) => {
    if (!hasPermissionForMode) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: `You do not have permission to ${
          isAddMode ? "add" : "edit"
        } employees.`,
        life: 4000,
      });
      return;
    }
    console.log(data);
    try {
      const payload = {
        ...data,
        userID: data.userID,
        empId: data.userID,
      };
      console.log("payload on submitting formdata", payload);

      await onSubmit(payload);
    } catch (error) {
      console.error("Error saving employee:", error);
      let errorMessage = "Failed to save employee";
      let fieldErrors = null;

      try {
        const parsedError = JSON.parse(error.message);
        if (parsedError.error) {
          errorMessage = parsedError.error;
          fieldErrors = parsedError.fields || null;
        }
      } catch (e) {
        errorMessage = error.message || "Failed to save employee";
      }

      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: errorMessage,
        life: 4000,
      });

      if (fieldErrors) {
        Object.entries(fieldErrors).forEach(([field, message]) => {
          toast.current.show({
            severity: "error",
            summary: "Validation Error",
            detail: `${field}: ${message}`,
            life: 3000,
          });
        });
      }
    }
  };

  const empStatusOptions = [
    { label: "Active", value: "Active" },
    { label: "Inactive", value: "Inactive" },
    { label: "Terminated", value: "Terminated" },
  ];

  const { accessToken } = useSelector((state) => state.auth);

  const fetchDesignationOptions = useCallback(async () => {
    try {
      const response = await getLookupTables(accessToken, {
        module: "employee",
        lookUpList: "designation",
      });
      const options =
        response?.data?.data?.fields?.map((item) => ({
          label: item.displayName || item.dbName,
          value: item.displayName || item.dbName,
        })) || [];
      setDesignationOptions(options);
    } catch (err) {
      console.error("Failed to fetch designation options", err);
    }
  }, [accessToken]);

  const fetchDepartmentOptions = useCallback(async () => {
    try {
      const response = await getLookupTables(accessToken, {
        module: "employee",
        lookUpList: "department",
      });
      const options =
        response?.data?.data?.fields?.map((item) => ({
          label: item.displayName || item.dbName,
          value: item.displayName || item.dbName,
        })) || [];
      setDepartmentOptions(options);
    } catch (err) {
      console.error("Failed to fetch department options", err);
    }
  }, [accessToken]);

  const fetchCategoryOptions = useCallback(async () => {
    try {
      const response = await getLookupTables(accessToken, {
        module: "employee",
        lookUpList: "category",
      });
      const options =
        response?.data?.data?.fields?.map((item) => ({
          label: item.displayName || item.dbName,
          value: item.displayName || item.dbName ,
        })) || [];
      setCategoryOptions(options);
    } catch (err) {
      console.error("Failed to fetch category options", err);
    }
  }, [accessToken]);

  const fetchLabourCategoryOptions = useCallback(async () => {
    try {
      const response = await getLookupTables(accessToken, {
        module: "employee",
        lookUpList: "employmentType",
      });
      const options =
        response?.data?.data?.fields?.map((item) => ({
          label: item.displayName || item.dbName,
          value: item.displayName || item.dbName,
        })) || [];
      setLabourCategoryOptions(options);
    } catch (err) {
      console.error("Failed to fetch labour category options", err);
    }
  }, [accessToken]);

  const [companyOptions, setCompanyOptions] = useState([]);
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false);
  const fetchCompanies = useCallback(async () => {
    try {
      const result = await getClientTable(accessToken); // Reusing getClientTable
      const options = result.clients.map((client) => ({
        label: client.companyName,
        value: client.companyName, // Assuming employee uses name instead of clientID
      }));
      setCompanyOptions(options);
    } catch (error) {
      console.error("Failed to load companies:", error);
    }
  }, [accessToken]);

  useEffect(() => {
    if (visible) {
      fetchDesignationOptions();
      fetchDepartmentOptions();
      fetchCategoryOptions();
      fetchLabourCategoryOptions();
      fetchCompanies(); // 👈 Add this line
    }
  }, [
    visible,
    fetchDesignationOptions,
    fetchDepartmentOptions,
    fetchCategoryOptions,
    fetchLabourCategoryOptions,
    fetchCompanies,
  ]);

  const renderField = useCallback(
    (
      name,
      label,
      type = "text",
      rules = {},
      options = [],
      tooltip = null,
      panelFooterTemplate = null
    ) => {
      return (
        <div className="field col-12 md:col-6" key={name}>
          <Controller
            name={name}
            control={control}
            rules={rules}
            render={({ field }) => (
              <FloatLabel>
                {type === "dropdown" ? (
                  <Dropdown
                    id={name}
                    {...field}
                    // options={options}
                    options={getOptionsWithClear(options, !!field.value)}
                    optionLabel="label"
                    optionValue="value"
                    filter
                    disabled={
                      isViewMode || !hasPermissionForMode || modalLoading
                    }
                    // className={classNames({ "p-invalid": !!errors[name] })}
                    style={{ width: "100%" }}
                    placeholder={`Select ${label.toLowerCase()}`}
                    //showClear
                    onChange={(e) => field.onChange(e.value)} //  explicitly handle clearing
                    panelFooterTemplate={panelFooterTemplate}
                  />
                ) : (
                  <InputText
                    id={name}
                    {...field}
                    type={type}
                    disabled={
                      isViewMode || !hasPermissionForMode || modalLoading
                    }
                    className={classNames({ "p-invalid": !!errors[name] })}
                    style={{ width: "100%" }}
                    tooltip={tooltip}
                    tooltipOptions={{ position: "top", event: "focus" }}
                    onChange={(e) => {
                      field.onChange(e);
                      if (name === "firstName" || name === "lastName") {
                        setLastChangedField(name);
                      }
                    }}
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
              style={{ display: "block", marginTop: "0.25rem" }}
            >
              {errors[name].message}
            </small>
          )}
        </div>
      );
    },
    [control, errors, isViewMode, hasPermissionForMode, modalLoading]
  );

  const renderHeader = () => (
    <div className="dialog-header">
      <i
        className="pi pi-user"
        style={{ marginRight: "0.5rem", fontSize: "1.5rem", color: "#007bff" }}
      />
      <h4 style={{ margin: 0, display: "inline-block" }}>
        {isAddMode
          ? "Add Employee"
          : isEditMode
          ? "Update Employee"
          : "View Employee"}
      </h4>
      {isViewMode && (hasFullAccess || hasEditEmployee) && (
        <Button
          icon="pi pi-pencil"
          className="p-button-rounded p-button-text p-button-primary"
          onClick={() => setModalMode("edit")}
          tooltip="Edit Employee"
          tooltipOptions={{ position: "bottom" }}
          disabled={modalLoading}
          style={{
            marginLeft: "1rem",
            fontSize: "1.5rem",
            padding: "0",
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

  if (!hasPermissionForMode) {
    return (
      <Dialog
        header={renderHeader()}
        visible={visible}
        style={{ width: "60vw", maxWidth: "800px" }}
        onHide={onHide}
        modal
        draggable={false}
        resizable={false}
      >
        <div style={{ padding: "1rem" }}>
          <p>
            You do not have permission to{" "}
            {isAddMode ? "add" : isEditMode ? "edit" : "view"} employees.
          </p>
        </div>
      </Dialog>
    );
  }

  return (
    <>
      <Dialog
        header={renderHeader}
        visible={visible}
        style={{ width: "75vw" }}
        footer={
          <div className="footer-buttons">
            <Button
              label="Cancel"
              icon="pi pi-times"
              className="p-button-text p-button-secondary p-mr-2"
              onClick={onHide}
              disabled={modalLoading}
            />
            {!isViewMode && (
              <Button
                label={isAddMode ? "Add" : "Save"}
                icon="pi pi-check"
                type="submit"
                form="employee-form"
                disabled={isSubmitting || modalLoading || !hasPermissionForMode}
                loading={modalLoading}
                className="p-button-primary"
              />
            )}
          </div>
        }
        onHide={onHide}
        modal
        draggable={false}
        resizable={false}
        className="employee-form-modal"
      >
        <Toast ref={toast} />
        <form
          id="employee-form"
          onSubmit={handleSubmit(handleFormSubmit)}
          className="p-fluid formgrid"
        >
          <div className="section p-mb-3">
            <div
              className="section-header"
              onClick={() => toggleSection("personalInfo")}
              style={{ cursor: "pointer", padding: "1rem" }}
            >
              <h5 className="m-0">Personal Information</h5>
              <i
                className={
                  expandedSections.personalInfo
                    ? "pi pi-chevron-down"
                    : "pi pi-chevron-up"
                }
                style={{ fontSize: "1rem" }}
              />
            </div>
            <div
              className="section-content"
              style={{
                display: expandedSections.personalInfo ? "block" : "none",
              }}
            >
              <div className="grid">
                {renderField(
                  "firstName",
                  "First Name",
                  "text",
                  validationRules.firstName,
                  [],
                  "Enter the employee's first name"
                )}
                {renderField(
                  "middleName",
                  "Middle Name",
                  "text",
                  {},
                  [],
                  "Optional: Enter the employee's middle name"
                )}
                {renderField(
                  "lastName",
                  "Last Name",
                  "text",
                  validationRules.lastName,
                  [],
                  "Enter the employee's last name"
                )}
              </div>
            </div>
          </div>

          <div className="section p-mb-3">
            <div
              className="section-header"
              onClick={() => toggleSection("contactInfo")}
              style={{ cursor: "pointer", padding: "1rem" }}
            >
              <h5 className="m-0">Contact Information</h5>
              <i
                className={
                  expandedSections.contactInfo
                    ? "pi pi-chevron-down"
                    : "pi pi-chevron-up"
                }
                style={{ fontSize: "1rem" }}
              />
            </div>
            <div
              className="section-content"
              style={{
                display: expandedSections.contactInfo ? "block" : "none",
              }}
            >
              <div className="grid">
                {renderField(
                  "officialEmail",
                  "Official Email",
                  "email",
                  validationRules.officialEmail,
                  [],
                  "Enter the employee's official email address"
                )}
                {renderField(
                  "secondaryEmail",
                  "Personal Email",
                  "email",
                  validationRules.secondaryEmail,
                  [],
                  "Optional: Enter the employee's personal email address"
                )}
                {renderField(
                  "mobileNumber",
                  "Mobile Number",
                  "tel",
                  validationRules.mobileNumber,
                  [],
                  "Optional: Enter a 10-digit mobile number"
                )}
                {renderField(
                  "phoneNumber",
                  "Office Phone",
                  "tel",
                  validationRules.phoneNumber,
                  [],
                  "Optional: Enter a 10-digit office phone number"
                )}
              </div>
            </div>
          </div>

          <div className="section p-mb-3">
            <div
              className="section-header"
              onClick={() => toggleSection("employmentDetails")}
              style={{ cursor: "pointer", padding: "1rem" }}
            >
              <h5 className="m-0">Employment Details</h5>
              <i
                className={
                  expandedSections.employmentDetails
                    ? "pi pi-chevron-down"
                    : "pi pi-chevron-up"
                }
                style={{ fontSize: "1rem" }}
              />
            </div>
            <div
              className="section-content"
              style={{
                display: expandedSections.employmentDetails ? "block" : "none",
              }}
            >
              <div className="grid">
                {renderField(
                  "designation",
                  "Designation",
                  "dropdown",
                  {},
                  designationOptions,
                  "Select designation",
                  canCreateLookup
                    ? () => (
                        <div className="text-center">
                          <Button
                            label="Add Designation"
                            icon="pi pi-plus"
                            className="p-button-text p-button-sm"
                            onClick={() =>
                              setShowAddModal({
                                type: "designation",
                                visible: true,
                              })
                            }
                          />
                        </div>
                      )
                    : null
                )}
                {renderField(
                  "department",
                  "Department",
                  "dropdown",
                  {},
                  departmentOptions,
                  "Select the employee's department",
                  canCreateLookup
                    ? () => (
                        <div className="text-center">
                          <Button
                            label="Add Department"
                            icon="pi pi-plus"
                            className="p-button-text p-button-sm"
                            onClick={() =>
                              setShowAddModal({
                                type: "department",
                                visible: true,
                              })
                            }
                          />
                        </div>
                      )
                    : null
                )}
                {renderField(
                  "empStatus",
                  "Employment Status",
                  "dropdown",
                  {},
                  empStatusOptions,
                  "Select the employee's current status"
                )}
                {renderField(
                  "company",
                  "Company",
                  "dropdown",
                  {},
                  companyOptions,
                  "Select the employee's company or branch",
                  canCreateLookup
                    ? () => (
                        <div className="text-center">
                          <Button
                            label="Add Company"
                            icon="pi pi-plus"
                            className="p-button-text p-button-sm"
                            onClick={() => setShowAddCompanyModal(true)}
                          />
                        </div>
                      )
                    : null
                )}

                {renderField(
                  "category",
                  "Category",
                  "dropdown",
                  {},
                  categoryOptions,
                  "Select the employment category",
                  canCreateLookup
                    ? () => (
                        <div className="text-center">
                          <Button
                            label="Add Category"
                            icon="pi pi-plus"
                            className="p-button-text p-button-sm"
                            onClick={() =>
                              setShowAddModal({
                                type: "category",
                                visible: true,
                              })
                            }
                          />
                        </div>
                      )
                    : null
                )}
                {renderField(
                  "labourCategory",
                  "Labour Category",
                  "dropdown",
                  {},
                  labourCategoryOptions,
                  "Select the labour category",
                  canCreateLookup
                    ? () => (
                        <div className="text-center">
                          <Button
                            label="Add Labour Category"
                            icon="pi pi-plus"
                            className="p-button-text p-button-sm"
                            onClick={() =>
                              setShowAddModal({
                                type: "employmentType",
                                visible: true,
                              })
                            }
                          />
                        </div>
                      )
                    : null
                )}
              </div>
            </div>
          </div>

          <div className="section p-mb-3">
            <div
              className="section-header"
              onClick={() => toggleSection("addressInfo")}
              style={{ cursor: "pointer", padding: "1rem" }}
            >
              <h5 className="m-0">Address Information</h5>
              <i
                className={
                  expandedSections.addressInfo
                    ? "pi pi-chevron-down"
                    : "pi pi-chevron-up"
                }
                style={{ fontSize: "1rem" }}
              />
            </div>
            <div
              className="section-content"
              style={{
                display: expandedSections.addressInfo ? "block" : "none",
              }}
            >
              <AddressForm
                control={control}
                errors={errors}
                isDisabled={isViewMode || !hasPermissionForMode || modalLoading}
                setValue={setValue}
                initialValues={{
                  street1: formData?.street1 || "",
                  street2: formData?.street2 || "",
                  city: formData?.city || "",
                  state: formData?.state || "",
                  country: formData?.country || "",
                  zip: formData?.zip || "",
                }}
              />
            </div>
          </div>
        </form>
        {showAddModal.visible && (
          <AddCategoryModal
            visible={showAddModal.visible}
            onHide={() => setShowAddModal({ type: null, visible: false })}
            module="employee"
            lookUpList={showAddModal.type}
            header={`Add ${
              showAddModal.type.charAt(0).toUpperCase() +
              showAddModal.type.slice(1)
            }`}
            onSuccess={() => {
              setShowAddModal({ type: null, visible: false });
              if (showAddModal.type === "designation")
                fetchDesignationOptions();
              else if (showAddModal.type === "department")
                fetchDepartmentOptions();
              else if (showAddModal.type === "category") fetchCategoryOptions();
              else if (showAddModal.type === "employmentType")
                fetchLabourCategoryOptions();
            }}
          />
        )}
        {showAddCompanyModal && (
          <ClientFormModal
            visible={showAddCompanyModal}
            onHide={() => setShowAddCompanyModal(false)}
            mode="add"
            clientsData={[]} // Optional: pass existing if needed
            onSubmit={() => {
              fetchCompanies();
              setShowAddCompanyModal(false);
            }}
          />
        )}
      </Dialog>
    </>
  );
};

export default EmployeeFormModal;
