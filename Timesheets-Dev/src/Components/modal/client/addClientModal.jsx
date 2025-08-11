import React, { useState, useEffect, useCallback } from "react";
import { useSelector } from "react-redux";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { FloatLabel } from "primereact/floatlabel";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { useForm, Controller } from "react-hook-form";
import { Toast } from "primereact/toast";
import { classNames } from "primereact/utils";
import { createClient, getLookupTables, updateClient } from "../../../Services/Api_Services";
import AddressForm from "../../addressForm";
import "./addClientModal.css";
import AddCategoryModal from "../Lookup/addCategory";
const VALIDATION_RULES = {
  name: {
    required: "Business name is required",
    pattern: {
      value: /^[a-zA-Z0-9\s\-_]*$/,
      message: "Business name cannot contain special characters (e.g., !@#$%^&*)",
    },
  },
  category: {
    required: "Category is required",
  },
  website: {
    pattern: {
      value: /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w-./?%&=]*)?$|^[\w-]+\.[\w-]+$/,
      message: "Invalid URL (e.g., https://example.com or terms.co)",
    },
  },
  email: {
    required: "Email is required",
    pattern: {
      value: /\S+@\S+\.\S+/,
      message: "Invalid email format",
    },
  },
  phone: {
    required: "Phone Number is required",
    pattern: {
      value: /^[0-9\s()+-]*$/,
      message: "Invalid phone number format",
    },
    maxLength: {
      value: 10,
      message: "Phone number cannot exceed 10 digits",
    },
    validate: (value) =>
      value.length <= 10 || "Phone number must be at most 10 digits",
  },
  status: {
    required: "Status is required",
  },
};

const ClientFormModal = ({ visible, mode = "add", clientsData, onHide, formData, onSubmit, setModalMode }) => {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const isAddMode = mode === "add";
  const toast = React.useRef(null);
  const [loading, setLoading] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    business: true,
    contact: true,
    address: false,
    status: isEditMode || isViewMode,
  });
  console.log(formData)
  const accessToken = useSelector((state) => state.auth.accessToken);
  const privileges = useSelector((state) => state.auth.privileges || []);
  const hasEditClients = privileges.includes("036") || privileges.includes("011");
  const [categoryOptions, setCategoryOptions] = useState([]);
const [showCategoryModal, setShowCategoryModal] = useState(false);

const canAddCategory = privileges.includes("038");

const fetchCategoryOptions = useCallback(async () => {
  try {
    const response = await getLookupTables(accessToken, {
      module: "customers",
      lookUpList: "category",
    });

    const records = response?.data?.data?.fields || [];
    const options = records.map((item) => ({
      label: item.displayName,
      value: item.displayName,
    }));

    setCategoryOptions(options);
  } catch (err) {
    console.error("Failed to load category lookup", err);
  }
}, [accessToken]);
useEffect(() => {
  if (visible) {
    fetchCategoryOptions();
  }
}, [visible, fetchCategoryOptions]);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setFocus,
    setValue,
  } = useForm({
    defaultValues: {
      name: "",
      email: "",
      website: "",
      phone: "",
      category: "",
      street1: "",
      street2: "",
      city: "",
      state: "",
      country: "",
      zip: "",
      status: "Active",
      ...formData,
    },
    mode: "onChange",
  });

  // Validate business name uniqueness
  const validateBusinessName = useCallback(
    (value) => {
      if (!value) return true;
      const normalizedValue = value.trim().toLowerCase();
      const isDuplicate = clientsData.some((client) => {
        const clientName = (client.name || client.companyName || "").trim().toLowerCase();
        return isEditMode
          ? clientName === normalizedValue && client.clientID !== formData?.clientID
          : clientName === normalizedValue;
      });
      return isDuplicate ? "Business name already exists" : true;
    },
    [clientsData, isEditMode, formData?.clientID]
  );

  useEffect(() => {
    if (visible) {
      reset({
        name: formData?.name || "",
        email: formData?.email || "",
        website: formData?.website || "",
        phone: formData?.phone || "",
        category: formData?.category || "",
        street1: formData?.street1 || "",
        street2: formData?.street2 || "",
        city: formData?.city || "",
        state: formData?.state || "",
        country: formData?.country || "",
        zip: formData?.zip || "",
        status: formData?.status || "Active",
      });
      // setTimeout(() => setFocus("name"), 100);
    }
  }, [visible, formData, reset, setFocus]);

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleFormSubmit = async (data) => {
    try {
      setLoading(true);
      if (!accessToken) throw new Error("No access token found. Please log in.");
      let response;
      if (isAddMode) {
        response = await createClient(accessToken, data);
        toast.current.show({
          severity: "success",
          summary: "Success",
          detail: "Customer created successfully",
          life: 3000,
        });
      } else if (isEditMode) {
        if (!formData?.clientID) throw new Error("Missing client ID for update");
        response = await updateClient(accessToken, { ...data, clientID: formData.clientID });
        toast.current.show({
          severity: "success",
          summary: "Success",
          detail: "Customer updated successfully",
          life: 3000,
        });
      }
      await onSubmit(response);
      onHide();
    } catch (error) {
      console.error("Error saving client:", error);
      let errorMessage = "Failed to save customer";
      let fieldErrors = null;

      try {
        const parsedError = JSON.parse(error.message);
        if (parsedError.error) {
          errorMessage = parsedError.error;
          fieldErrors = parsedError.fields || null;
        }
      } catch (e) {
        errorMessage = error.message || "Failed to save customer";
      }

      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: errorMessage,
        life: 3000,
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
    } finally {
      setLoading(false);
    }
  };

  const renderField = useCallback(
    (name, label, type = "text", rules = {}, options = [], tooltip = null) => (
      <div className="field" key={name}>
        <Controller
          name={name}
          control={control}
          rules={name === "name" ? { ...rules, validate: validateBusinessName } : rules}
          render={({ field }) => (
            <FloatLabel>
              {type === "dropdown" ? (
  <Dropdown
    id={name}
    {...field}
    options={options}
    showClear
    optionLabel="label"
    optionValue="value"
    filter
    disabled={isViewMode}
    className={classNames({ "p-invalid": !!errors[name] })}
    style={{ width: "100%" }}
    placeholder={`Select ${label.toLowerCase()}`}
    appendTo={typeof window !== 'undefined' ? document.body : undefined}
    panelFooterTemplate={
      name === "category" && canAddCategory
        ? () => (
            <div
              style={{
                textAlign: "center",
              }}
            >
              <Button
                            label="Add Category"
                            icon="pi pi-plus"
                            className="p-button-text p-button-sm"
              onClick={() => setShowCategoryModal(true)}
                          />
            </div>
          )
        : null
    }
  />
) : (
                <InputText
                  id={name}
                  {...field}
                  type={type}
                  disabled={isViewMode}
                  placeholder=""
                  className={classNames({ "p-invalid": !!errors[name] })}
                  style={{ width: "100%" }}
                  tooltip={tooltip}
                  tooltipOptions={{ position: "top", event: "focus" }}
                  aria-labelledby={`${name}-label`}
                />
              )}
              <label id={`${name}-label`} htmlFor={name}>
                {label}
                {rules?.required && <span className="required-indicator">*</span>}
              </label>
            </FloatLabel>
          )}
        />
        {errors[name] && (
          <small className="p-error" style={{ display: "block", marginTop: "0.25rem" }}>
            {errors[name].message}
          </small>
        )}
      </div>
    ),
    [control, errors, isViewMode, validateBusinessName]
  );


  const statusOptions = [
    { label: "Active", value: "Active" },
    { label: "Inactive", value: "Inactive" },
    { label: "Pending", value: "Pending" },
    { label: "Archived", value: "Archived" },
  ];

  const label = isEditMode ? "Update Client" : isViewMode ? "View Client" : "Add Client";

  return (
    <Dialog
      header={
        <div className="dialog-header">
          <i className="pi pi-user" style={{ marginRight: "0.5rem", fontSize: "1.5rem", color: "#007bff" }} />
          <h4 style={{ margin: 0, display: "inline-block" }}>{label}</h4>
          {isViewMode && (
            <Button
              icon="pi pi-pencil"
              className="p-button-rounded p-button-text p-button-primary"
              onClick={() => setModalMode("edit")}
              tooltip="Edit Client"
              tooltipOptions={{ position: "bottom" }}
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
              disabled={!hasEditClients}
            />
          )}
        </div>
      }
      visible={visible}
      style={{ width: "65vw" }}
      footer={
        <div className="flex justify-content-end gap-2">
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
              form="client-form"
              disabled={isSubmitting || loading}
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
      className="client-form-modal"
      contentStyle={{ overflow: "visible" }}
    >
      <Toast ref={toast} />
      <form id="client-form" onSubmit={handleSubmit(handleFormSubmit)} className="p-fluid">
        <div className="grid" >
          <div className="col-12">
            <div className="section p-mb-3">
              <div className="section-header" onClick={() => toggleSection("business")} style={{ cursor: "pointer" }}>
                <h5 className="m-0">Business Details</h5>
                <i className={expandedSections.business ? "pi pi-chevron-down" : "pi pi-chevron-up"} style={{ fontSize: "1rem" }} />
              </div>
              {expandedSections.business && (
                <div className="section-content grid p-4" style={{ padding: "1.5rem",columnGap:"0" }}>
                  <div className="col-12 md:col-6">
                    {renderField(
                      "name",
                      "Business Name",
                      "text",
                      VALIDATION_RULES.name,
                      [],
                      "Enter the full business name"
                    )}
                  </div>
                  <div className="col-12 md:col-6">
                    {renderField(
                      "category",
                      "Category",
                      "dropdown",
                      VALIDATION_RULES.category,
                      categoryOptions,
                      "Select the industry or type"
                    )}
                  </div>
                  <div className="col-12 md:col-6">
                    {renderField(
                      "website",
                      "Website",
                      "text",
                      VALIDATION_RULES.website,
                      [],
                      "Enter the business website URL"
                    )}
                  </div>
                   {(isEditMode || isViewMode) && (
                  <div className="col-12 md:col-6">
                    {renderField(
                        "status",
                        "Status",
                        "dropdown",
                        VALIDATION_RULES.status,
                        statusOptions,
                        "Select the client status"
                      )}
                  </div>
                   )}
                </div>
              )}
            </div>

            <div className="section p-mb-3">
              <div className="section-header" onClick={() => toggleSection("contact")} style={{ cursor: "pointer" }}>
                <h5 className="m-0">Contact Info</h5>
                <i className={expandedSections.contact ? "pi pi-chevron-down" : "pi pi-chevron-up"} style={{ fontSize: "1rem" }} />
              </div>
              {expandedSections.contact && (
                <div className="section-content grid p-3">
                  <div className="col-12 md:col-6">
                    {renderField(
                      "email",
                      "Email",
                      "email",
                      VALIDATION_RULES.email,
                      [],
                      "Enter a valid email address"
                    )}
                  </div>
                  <div className="col-12 md:col-6">
                    {renderField(
                      "phone",
                      "Phone",
                      "tel",
                      VALIDATION_RULES.phone,
                      [],
                      "Enter phone number"
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="section p-mb-3">
              <div className="section-header" onClick={() => toggleSection("address")} style={{ cursor: "pointer" }}>
                <h5 className="m-0">Address</h5>
                <i className={expandedSections.address ? "pi pi-chevron-down" : "pi pi-chevron-up"} style={{ fontSize: "1rem" }} />
              </div>
              {expandedSections.address && (
                <div className="section-content p-3">
                  <AddressForm
                    control={control}
                    errors={errors}
                    isDisabled={isViewMode}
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
              )}
            </div>

            {/* {(isEditMode || isViewMode) && (
              <div className="section p-mb-3">
                <div className="section-header" onClick={() => toggleSection("status")} style={{ cursor: "pointer" }}>
                  <h5 className="m-0">Status</h5>
                  <i className={expandedSections.status ? "pi pi-chevron-down" : "pi pi-chevron-up"} style={{ fontSize: "1rem" }} />
                </div>
                {expandedSections.status && (
                  <div className="section-content grid p-3">
                    <div className="col-12 md:col-6">
                      {renderField(
                        "status",
                        "Status",
                        "dropdown",
                        VALIDATION_RULES.status,
                        statusOptions,
                        "Select the customer status"
                      )}
                    </div>
                  </div>
                )}
              </div>
            )} */}
          </div>
        </div>
      </form>
      {showCategoryModal && (
 <AddCategoryModal
  visible={showCategoryModal}
  onHide={() => setShowCategoryModal(false)}
  header={`Add Category`}

  onSuccess={fetchCategoryOptions}
   module="customers"
    lookUpList="category"
/>
)}

    </Dialog>
  );
};

export default ClientFormModal;