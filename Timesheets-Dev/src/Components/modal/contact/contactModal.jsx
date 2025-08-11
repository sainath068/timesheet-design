import React, { useState, useEffect, useCallback, useRef } from "react";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { FloatLabel } from "primereact/floatlabel";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { InputTextarea } from "primereact/inputtextarea";
import { useForm, Controller } from "react-hook-form";
import { Toast } from "primereact/toast";
import { classNames } from "primereact/utils";
import {
  createContact,
  updateContact,
  getClientTable,
} from "../../../Services/Api_Services";
import AddressForm from "../../addressForm";
import "./contactModal.css";
import { useSelector } from "react-redux";
import { getLookupTables } from "../../../Services/Api_Services";
import AddCategoryModal from "../Lookup/addCategory"; // ✅ Adjust path if needed
import ClientFormModal from "../client/addClientModal"; // Adjust the path if needed

const ContactFormModal = ({
  visible,
  mode = "add",
  initialFormData,
  projectOptions,
  statusOptions,
  contacts,
  onHide,
  onSubmit,
  setModalMode,
  accessToken: propAccessToken,
}) => {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const isAddMode = mode === "add";
  const toast = useRef(null);
  const [loading, setLoading] = useState(false);
  const [clientOptions, setClientOptions] = useState([]);
  const [expandedSections, setExpandedSections] = useState({
    personalInfo: true,
    contactInfo: true,
    clientInfo: true,
    addressInfo: false,
    notes: false,
    status: isEditMode || isViewMode,
  });

  const { privileges, reduxAccessToken } = useSelector((state) => ({
    privileges: state.auth.privileges || [],
    reduxAccessToken: state.auth.accessToken,
  }));

  const accessToken = propAccessToken || reduxAccessToken;

  const hasFullAccess = privileges.includes("036");
  const hasAddContacts = hasFullAccess || privileges.includes("013");
  const hasViewContacts = hasFullAccess || privileges.includes("014");
  const hasEditContacts = hasFullAccess || privileges.includes("016");
const canCreateLookup = hasFullAccess || privileges.includes("038");

  const currentModeAllowed = isAddMode
    ? hasAddContacts
    : isEditMode
    ? hasEditContacts
    : hasViewContacts;
  const [designationOptions, setDesignationOptions] = useState([]);
const [showAddDesignationModal, setShowAddDesignationModal] = useState(false);
const [showAddClientModal, setShowAddClientModal] = useState(false);

const fetchDesignations = useCallback(async () => {
  try {
    const response = await getLookupTables(accessToken, {
      module: "contacts",
      lookUpList: "designation",
    });
    const records = response?.data?.data?.fields || [];
    const options = records.map((item) => ({
      label: item.displayName,
      value: item.displayName,
    }));
    setDesignationOptions(options);
  } catch (err) {
    console.error("Failed to fetch designation options", err);
  }
}, [accessToken]);

useEffect(() => {
  if (visible) {
    fetchDesignations();
  }
}, [visible, fetchDesignations]);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setFocus,
    watch,
    setValue,
    getValues,
  } = useForm({
    defaultValues: {
      contactID: "",
      firstName: "",
      middleName: "",
      lastName: "",
      designation: "",
      officialEmail: "",
      personalEmail: "",
      phoneNumber: "",
      clientID: null,
      project: null,
      status: "Active",
      notes: "",
      street1: "",
      street2: "",
      city: "",
      state: "",
      country: "",
      zip: "",
      createdByName: "",
      createdAt: "",
    },
    mode: "onChange",
  });

  const watchedClientID = watch("clientID");
  const watchedFirstName = watch("firstName");
  const watchedMiddleName = watch("middleName");
  const watchedLastName = watch("lastName");

  const checkDuplicateName = useCallback(
    async (firstName, middleName, lastName) => {
      if (!firstName || !lastName) return false;
      const normalizedMiddleName = middleName?.trim() || "";
      return contacts.some(
        (contact) =>
          contact.firstName?.toLowerCase() === firstName.toLowerCase() &&
          (contact.middleName?.toLowerCase() || "") ===
            normalizedMiddleName.toLowerCase() &&
          contact.lastName?.toLowerCase() === lastName.toLowerCase() &&
          (!isEditMode || contact.contactID !== initialFormData?.contactID)
      );
    },
    [contacts, isEditMode, initialFormData?.contactID]
  );
const fetchClients = useCallback(async () => {
  try {
    if (!accessToken) {
      console.warn("No access token available for fetching clients.");
      return;
    }

    const result = await getClientTable(accessToken);
    const options = result.clients.map((client) => ({
      label: client.companyName,
      value: client.clientID,
    }));
    setClientOptions(options);
  } catch (error) {
    console.error("Failed to load clients:", error);
    toast.current?.show({
      severity: "error",
      summary: "Client Load Error",
      detail: "Could not load client options.",
    });
  }
}, [accessToken]);
useEffect(() => {
  if (visible) {
    fetchClients();
  }
}, [visible, fetchClients]);

  useEffect(() => {
    if (visible) {
      reset({
        contactID: initialFormData?.contactID || "",
        firstName: initialFormData?.firstName || "",
        middleName: initialFormData?.middleName || "",
        lastName: initialFormData?.lastName || "",
        designation: initialFormData?.designation || "",
        officialEmail: initialFormData?.officialEmail || "",
        personalEmail: initialFormData?.personalEmail || "",
        phoneNumber: initialFormData?.phoneNumber || "",
        clientID: initialFormData?.clientID || null,
        project: initialFormData?.project || null,
        status: initialFormData?.status || "Active",
        notes: initialFormData?.notes || "",
        street1: initialFormData?.street1 || "",
        street2: initialFormData?.street2 || "",
        city: initialFormData?.city || "",
        state: initialFormData?.state || "",
        country: initialFormData?.country || "",
        zip: initialFormData?.zip || "",
        createdByName: initialFormData?.createdByName || "",
        createdAt: initialFormData?.createdAt || "",
      });

      if (!isViewMode && currentModeAllowed) {
        setTimeout(() => setFocus("firstName"), 0);
      }
    }
  }, [
    visible,
    initialFormData,
    reset,
    setFocus,
    isViewMode,
    currentModeAllowed,
  ]);

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleFormSubmitInternal = async (data) => {
    if ((isAddMode && !hasAddContacts) || (isEditMode && !hasEditContacts)) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: `You do not have permission to ${
          isAddMode ? "add" : "edit"
        } contacts.`,
        life: 4000,
      });
      return;
    }

    try {
      setLoading(true);
      if (!accessToken)
        throw new Error("No access token found. Please log in.");

      const isDuplicate = await checkDuplicateName(
        data.firstName,
        data.middleName,
        data.lastName
      );
      if (isDuplicate) {
        toast.current.show({
          severity: "error",
          summary: "Duplicate Contact",
          detail: "A contact with the same first, middle, and last name already exists.",
          life: 4000,
        });
        return;
      }

      let response;
      const submissionData = {
        ...data,
        secondaryEmail: data.personalEmail,
        projectID: data.project,
      };

      if (isAddMode) {
        response = await createContact(accessToken, submissionData);
      } else if (isEditMode) {
        if (!initialFormData?.contactID)
          throw new Error("Missing contact ID for update");
        response = await updateContact(
          accessToken,
          initialFormData.contactID,
          submissionData
        );
      }

      if (onSubmit) {
        await onSubmit({ ...submissionData, ...response });
      }
      onHide();
    } catch (error) {
      console.error("Error saving contact:", error);
      toast.current.show({
        severity: "error",
        summary: "Save Error",
        detail:
          error.response?.data?.message ||
          error.message ||
          "Failed to save contact.",
        life: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  const fieldDisabledState = (fieldName = "") => {
    if (isViewMode) return true;
    if (isAddMode && !hasAddContacts) return true;
    if (isEditMode && !hasEditContacts) return true;
    if (fieldName === "contactID" && (isEditMode || isViewMode)) return true;
    if (fieldName === "createdByName" || fieldName === "createdAt") return true;
    return false;
  };

  const nameValidationRules = {
    required: "This field is required",
    pattern: {
      value: /^[A-Za-z\s'-]+$/,
      message: "Only letters, spaces, hyphens, and apostrophes are allowed",
    },
    validate: async (value, formValues) => {
      if (value || formValues.middleName) {
        const isDuplicate = await checkDuplicateName(
          formValues.firstName,
          formValues.middleName,
          formValues.lastName
        );
        return !isDuplicate || "A contact with this name combination already exists";
      }
      return true;
    },
  };

const renderField = useCallback(
  (
    name,
    label,
    type = "text",
    rules = {},
    options = [],
    tooltip = null,
    style = {},
    showFilter = false,
    filterPlaceholder = "",
    panelFooterTemplate = null // ✅ Add this line
  ) => {

      const isDisabled = fieldDisabledState(name);
      return (
        <div className="field col-12 md:col-6" key={name}>
          <Controller
            name={name}
            control={control}
            rules={rules}
            render={({ field, fieldState }) => (
              <FloatLabel>
                {type === "dropdown" ? (
                  <Dropdown
  id={field.name}
  value={field.value}
  onChange={(e) => field.onChange(e.value)}
  options={options}
  showClear
  optionLabel="label"
  optionValue="value"
  filter={true}
  filterPlaceholder={filterPlaceholder || "Search..."}
  placeholder={tooltip || "Select..."}
  disabled={isDisabled}
  className={classNames({ "p-invalid": fieldState.invalid })}
  style={{ width: "100%", ...style }}
  appendTo={document.body}
  panelFooterTemplate={panelFooterTemplate}
/>


                ) : type === "textarea" ? (
                  <InputTextarea
                    id={field.name}
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    rows={3}
                    disabled={isDisabled}
                    className={classNames({ "p-invalid": fieldState.invalid })}
                    style={{ width: "100%", ...style }}
                  />
                ) : (
                  <InputText
                    id={field.name}
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    type={type}
                    disabled={isDisabled}
                    placeholder=""
                    className={classNames({ "p-invalid": fieldState.invalid })}
                    style={{ width: "100%", ...style }}
                    tooltip={tooltip}
                    tooltipOptions={{ position: "top", event: "focus" }}
                  />
                )}
                <label htmlFor={field.name}>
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
    [
      control,
      errors,
      isViewMode,
      watchedClientID,
      hasAddContacts,
      hasEditContacts,
    ]
  );

  const renderHeader = () => (
    <div className="dialog-header">
      <i
        className="pi pi-user"
        style={{ marginRight: "0.5rem", fontSize: "1.5rem", color: "#007bff" }}
      />
      <h4 style={{ margin: 0, display: "inline-block" }}>
        {isAddMode
          ? "Add Contact"
          : isEditMode
          ? "Update Contact"
          : "View Contact"}
      </h4>
      {isViewMode && hasEditContacts && setModalMode && (
        <Button
          icon="pi pi-pencil"
          className="p-button-rounded p-button-text p-button-primary"
          onClick={() => setModalMode("edit")}
          tooltip="Edit Contact"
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
        />
      )}
    </div>
  );

  if (visible && !currentModeAllowed && !isViewMode) {
    return (
      <Dialog
        header={renderHeader()}
        visible={visible}
        style={{ width: "75vw" }}
        onHide={onHide}
        modal
        draggable={false}
        resizable={false}
        className="contact-form-modal"
      >
        <Toast ref={toast} />
        <div className="p-4">
          <p>You do not have permission to {mode} contacts.</p>
          <div className="flex justify-content-end mt-3">
            <Button
              label="Close"
              icon="pi pi-times"
              className="p-button-text"
              onClick={onHide}
            />
          </div>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      header={renderHeader()}
      visible={visible}
      style={{ width: "75vw" }}
      onHide={onHide}
      modal
      draggable={false}
      resizable={false}
      className="contact-form-modal"
      footer={
        <div className="footer-buttons">
          <Button
            label="Cancel"
            icon="pi pi-times"
            className="p-button-text p-button-secondary p-mr-2"
            onClick={onHide}
            disabled={loading}
          />
          {!isViewMode && (
            <Button
              label={isAddMode ? "Add" : "Save"}
              icon="pi pi-check"
              type="submit"
              form="contact-form"
              disabled={
                isSubmitting ||
                loading ||
                (isAddMode && !hasAddContacts) ||
                (isEditMode && !hasEditContacts)
              }
              loading={loading}
              className="p-button-primary"
            />
          )}
        </div>
      }
    >
      <Toast ref={toast} />
      <form
        id="contact-form"
        onSubmit={handleSubmit(handleFormSubmitInternal)}
        className="p-fluid formgrid grid"
      >
        <div className="col-12">
          <div className="section p-mb-3">
            <div
              className="section-header"
              onClick={() => toggleSection("personalInfo")}
              style={{ cursor: "pointer", padding: "1rem" }}
            >
              <h5 className="m-0">Personal Information</h5>
              <i
                className={classNames(
                  "pi",
                  expandedSections.personalInfo
                    ? "pi-chevron-down"
                    : "pi-chevron-up"
                )}
                style={{ fontSize: "1rem" }}
              />
            </div>
            {expandedSections.personalInfo && (
              <div className="section-content">
                <div className="grid">
                  {renderField(
                    "firstName",
                    "First Name",
                    "text",
                    nameValidationRules,
                    [],
                    "Enter the contact's first name"
                  )}
                  {renderField(
                    "middleName",
                    "Middle Name",
                    "text",
                    {
                      pattern: {
                        value: /^[A-Za-z\s'-]*$/,
                        message: "Only letters, spaces, hyphens, and apostrophes are allowed",
                      },
                      validate: async (value) => {
                        if (!value) return true;
                        const isDuplicate = await checkDuplicateName(
                          watchedFirstName,
                          value,
                          watchedLastName
                        );
                        return !isDuplicate || "A contact with this name combination already exists";
                      },
                    },
                    [],
                    "Optional: Enter the contact's middle name"
                  )}
                  {renderField(
                    "lastName",
                    "Last Name",
                    "text",
                    nameValidationRules,
                    [],
                    "Enter the contact's last name"
                  )}
{renderField(
  "designation",
  "Designation",
  "dropdown",
  {},
  designationOptions,
  "Select designation",     // <-- placeholder
  {},                       // <-- style
  true,                     // <-- showFilter
  "Search designation...",  // <-- filterPlaceholder
  canCreateLookup
    ? () => (
        <div style={{ textAlign: "center" }}>
          <Button
            label="Add Designation"
            icon="pi pi-plus"
            className="p-button-text p-button-sm"
            onClick={() => setShowAddDesignationModal(true)}
          />
        </div>
      )
    : null
)}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="col-12">
          <div className="section p-mb-3">
            <div
              className="section-header"
              onClick={() => toggleSection("contactInfo")}
              style={{ cursor: "pointer", padding: "1rem" }}
            >
              <h5 className="m-0">Contact Information</h5>
              <i
                className={classNames(
                  "pi",
                  expandedSections.contactInfo
                    ? "pi-chevron-down"
                    : "pi-chevron-up"
                )}
                style={{ fontSize: "1rem" }}
              />
            </div>
            {expandedSections.contactInfo && (
              <div className="section-content">
                <div className="grid">
                  {renderField(
                    "officialEmail",
                    "Official Email",
                    "email",
                    {
                      required: "Official email is required",
                      pattern: {
                        value: /\S+@\S+\.\S+/,
                        message: "Invalid email format",
                      },
                    },
                    [],
                    "Enter official email"
                  )}
                  {renderField(
                    "personalEmail",
                    "Personal Email",
                    "email",
                    {
                      pattern: {
                        value: /\S+@\S+\.\S+/,
                        message: "Invalid email format",
                      },
                    },
                    [],
                    "Optional: Enter personal email"
                  )}
                  {renderField(
                    "phoneNumber",
                    "Phone Number",
                    "tel",
                    {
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
                    [],
                    "Optional: Enter phone number"
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="col-12">
          <div className="section p-mb-3">
            <div
              className="section-header"
              onClick={() => toggleSection("clientInfo")}
              style={{ cursor: "pointer", padding: "1rem" }}
            >
              <h5 className="m-0">Customer Information</h5>
              <i
                className={classNames(
                  "pi",
                  expandedSections.clientInfo
                    ? "pi-chevron-down"
                    : "pi-chevron-up"
                )}
                style={{ fontSize: "1rem" }}
              />
            </div>
            {expandedSections.clientInfo && (
              <div className="section-content">
                <div className="grid">
                  {renderField(
  "clientID",
  "Customer Company",
  "dropdown",
  { required: "Customer company is required" },
  clientOptions,
  "Select customer",
  {},
  true,
  "Search clients...",
  canCreateLookup
    ? () => (
        <div style={{ textAlign: "center" }}>
          <Button
            label="Add Customer"
            icon="pi pi-plus"
            className="p-button-text p-button-sm"
            onClick={() => setShowAddClientModal(true)}
          />
        </div>
      )
    : null
)}

                  {/* {renderField(
                    "project",
                    "Project",
                    "dropdown",
                    {},
                    projectOptions,
                    "Select project",
                    {},
                    true,
                    "Search projects..."
                  )} */}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="col-12">
          <div className="section p-mb-3">
            <div
              className="section-header"
              onClick={() => toggleSection("notes")}
              style={{ cursor: "pointer", padding: "1rem" }}
            >
              <h5 className="m-0">Notes</h5>
              <i
                className={classNames(
                  "pi",
                  expandedSections.notes ? "pi-chevron-down" : "pi-chevron-up"
                )}
                style={{ fontSize: "1rem" }}
              />
            </div>
            {expandedSections.notes && (
              <div className="section-content">
                <div className="">
                  {renderField(
                    "notes",
                    "Notes",
                    "textarea",
                    {},
                    [],
                    "Optional: Add notes"
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="col-12">
          <div className="section p-mb-3">
            <div
              className="section-header"
              onClick={() => toggleSection("addressInfo")}
              style={{ cursor: "pointer", padding: "1rem" }}
            >
              <h5 className="m-0">Address Information</h5>
              <i
                className={classNames(
                  "pi",
                  expandedSections.addressInfo
                    ? "pi-chevron-down"
                    : "pi-chevron-up"
                )}
                style={{ fontSize: "1rem" }}
              />
            </div>
            {expandedSections.addressInfo && (
              <div className="section-content">
                <AddressForm
                  control={control}
                  errors={errors}
                  isDisabled={fieldDisabledState()}
                  setValue={setValue}
                  initialValues={{
                    street1: initialFormData?.street1 || "",
                    street2: initialFormData?.street2 || "",
                    city: initialFormData?.city || "",
                    state: initialFormData?.state || "",
                    country: initialFormData?.country || "",
                    zip: initialFormData?.zip || "",
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {(isEditMode || isViewMode) && (
          <div className="col-12">
            <div className="section p-mb-3">
              <div
                className="section-header"
                onClick={() => toggleSection("status")}
                style={{ cursor: "pointer", padding: "1rem" }}
              >
                <h5 className="m-0">Status & Metadata</h5>
                <i
                  className={classNames(
                    "pi",
                    expandedSections.status
                      ? "pi-chevron-down"
                      : "pi-chevron-up"
                  )}
                  style={{ fontSize: "1rem" }}
                />
              </div>
              {expandedSections.status && (
                <div className="section-content">
                  <div className="grid">
                    {renderField(
                      "status",
                      "Status",
                      "dropdown",
                      {},
                      statusOptions
                    )}
                    {initialFormData?.createdByName &&
                      renderField(
                        "createdByName",
                        "Created By",
                        "text",
                        {},
                        [],
                        "User who created"
                      )}
                    {/* {initialFormData?.createdAt &&
                      renderField(
                        "createdAt",
                        "Created At",
                        "text",
                        {},
                        [],
                        "Creation date"
                      )} */}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </form>
      {showAddClientModal && (
  <ClientFormModal
    visible={showAddClientModal}
    onHide={() => setShowAddClientModal(false)}
    mode="add"
    clientsData={[]} // or existing list if you have it
    onSubmit={() => {
      fetchClients(); // Refresh client options
      setShowAddClientModal(false);
    }}
  />
)}

{showAddDesignationModal && (
  <AddCategoryModal
    visible={showAddDesignationModal}
    onHide={() => setShowAddDesignationModal(false)}
    header={`Add Designation`}
    module="contacts"
    lookUpList="designation"
    onSuccess={() => {
      fetchDesignations();
      setShowAddDesignationModal(false);
    }}
  />
)}

    </Dialog>
  );
};

export default ContactFormModal;