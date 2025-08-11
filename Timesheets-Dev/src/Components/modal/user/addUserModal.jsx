import { useState, useEffect, useCallback, useRef } from "react"
import { Dialog } from "primereact/dialog"
import { InputText } from "primereact/inputtext"
import { Button } from "primereact/button"
import { Dropdown } from "primereact/dropdown"
import { Checkbox } from "primereact/checkbox"
import { FloatLabel } from "primereact/floatlabel"
import { useForm, Controller } from "react-hook-form"
import { Toast } from "primereact/toast"
import { classNames } from "primereact/utils"
import "./userModal.css"
import { useSelector } from "react-redux"
import EmployeeFormModal from "../Employee/employeeModal"
import { createEmployee } from "../../../Services/Api_Services"

const PRIVILEGE_HANDLERS = {
  1: {
    label: "Employee",
    "001": "Create",
    "002": "View",
    "003": "Delete",
    "004": "Edit",
  },
  2: {
    label: "User",
    "005": "View",
    "006": "Delete",
    "007": "Edit",
    "008": "Create",
  },
  3: {
    label: "Client",
    "009": "Add",
    "010": "View",
    "011": "Edit",
    "012": "Delete",
  },
  4: {
    label: "Client Contacts",
    "013": "Add",
    "014": "View",
    "015": "Delete",
    "016": "Edit",
  },
  5: {
    label: "Projects",
    "017": "Add",
    "018": "View",
    "019": "Edit",
    "020": "Delete",
  },
  6: {
    label: "Project Assignments",
    "021": "Assign Users",
    "022": "Update Assignments",
    "023": "View Assignments",
    "024": "Delete Assignment",
  },
  7: {
    label: "Time Entries",
    "025": "Submit Time Entry",
    "026": "Delete Time Entry",
    "028": "View Submitted Entries",
    "032": "Raise Approval",
    "037": "Handle other's TimeEntries",
  },
  8: {
    label: "Tasks",
    "029": "Create",
    "030": "Update",
    "031": "Delete",
    "033": "View",
    "042": "Assign Tasks"
  },
  9: {
    label: "Approvals",
    "034": "Approve Time Logs",
    "027": "View Detailed Timesheet",
    "035": "View Approvals",
  },
  10: {
    label: "Lookups",
    "038": "Create",
    "039": "Update",
    "040": "Delete",
    "041": "View"
  }
}

const getAllPermissionIds = () => {
  const allIds = []
  Object.values(PRIVILEGE_HANDLERS).forEach((group) => {
    Object.keys(group).forEach((id) => {
      if (id !== "label" && !allIds.includes(id)) {
        allIds.push(id)
      }
    })
  })
  return allIds
}

const rolePermissions = {
  Admin: getAllPermissionIds(),
  Manager: ["001", "002", "003", "004", "005", "007", "008", "009", "010", "011", "012", "013", "014", "015", "016", "017", "018", "019", "020", "021", "022", "023", "024", "025", "026", "028", "032", "037", "029", "030", "031", "033", "034", "027", "035", "041", "042"],
  User: ["002", "005", "010", "014", "018", "023", "025", "028", "032", "026", "027", "029", "030", "033", "035"],
}

const UserFormModal = ({
  visible,
  mode = "add",
  formData,
  setModalMode,
  onHide,
  onSubmit,
  employeeOptions,
  roleOptions,
  statusOptions,
  fetchUnassigned,
  onToggleEdit,
  isSelfSelected,
  hasAddUser,
  hasEditOrView,
  setSelectedRows,
}) => {
  const isViewMode = mode === "view"
  const isAddMode = mode === "add"
  const isEditMode = mode === "edit"
  const toast = useRef(null)
  const [loading, setLoading] = useState(false)
  const [expandedSections, setExpandedSections] = useState({
    userInfo: true,
    permissions: true,
    status: true,
  })
  const [employeeModalVisible, setEmployeeModalVisible] = useState(false)
  const [modalLoading, setModalLoading] = useState(false)
  const [employees, setEmployees] = useState(employeeOptions)
  const hasFullAccess = formData?.permissions?.includes("036") || false
  const hasPermission = hasFullAccess || (isAddMode ? hasAddUser : hasEditOrView)
  const accessToken = useSelector((state) => state.auth.accessToken)
  const privileges = useSelector((state) => state.auth.privileges || [])
  const hasCreateEmployee = privileges.includes("001")
  const didInitialMount = useRef(false)
  const initialPermissionsRef = useRef([]) // Added to store initial permissions
  const currentUserId = useSelector((state) => state.auth.userId)
  

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting, dirtyFields },
    reset,
    setFocus,
    setValue,
    watch,
  } = useForm({
    defaultValues: {
      username: formData?.username || "",
      linkedEmployee: formData?.linkedEmployee || null,
      role: formData?.role || null,
      status: formData?.status || "Active",
      permissions: formData?.permissions || [],
    },
    mode: "onChange",
  })

 
  const selectedRole = watch("role")
  const selectedPermissions = watch("permissions")
  
  const initialRoleRef = useRef(null)
const isSuperAdminRole = watch("role") === "Super Admin"



  // ──────────────── RESET + CAPTURE INITIALS ────────────────
  useEffect(() => {
    if (visible) {
      // normalize linkedEmployee if needed...
      reset({
        username:       formData?.username || "",
        linkedEmployee: formData?.linkedEmployee || null,
        role:           formData?.role || null,
        status:         formData?.status || "Active",
        permissions:    formData?.permissions || [],
      })
      // capture the “starting” role & permissions
      initialRoleRef.current        = formData?.role        || null
      initialPermissionsRef.current = formData?.permissions || []
      setTimeout(() => setFocus("username"), 0)
      didInitialMount.current = true
    } else {
      // cleanup on hide
      didInitialMount.current = false
      initialRoleRef.current = null
      initialPermissionsRef.current = []
      reset({
        username:       "",
        linkedEmployee: null,
        role:           null,
        status:         "Active",
        permissions:    [],
      })
    }
  }, [visible, formData, reset, setFocus])

  // ──────────── RESTORE OR DEFAULT PERMS EFFECT ─────────────
  useEffect(() => {
    if (!didInitialMount.current) return

    const newRole = watch("role")
    if (isAddMode) {
      // always generic defaults in “add” mode
      setValue("permissions", rolePermissions[newRole] || [], {
        shouldValidate: true,
        shouldDirty:   true,
      })
    }
    else if (isEditMode) {
      if (newRole !== initialRoleRef.current) {
        // switched to a different role → load generic defaults
        setValue("permissions", rolePermissions[newRole] || [], {
          shouldValidate: true,
          shouldDirty:   true,
        })
      } else {
        // switched back → restore their original perms
        setValue("permissions", initialPermissionsRef.current, {
          shouldValidate: true,
          shouldDirty:   true,
        })
      }
    }
  }, [
    watch("role"),  // rerun whenever role changes
    isAddMode,
    isEditMode,
    setValue,
  ])



// useEffect(() => {
//   if (visible) {
//     const normalizedLinkedEmployee =
//       employeeOptions.find((option) => option.value === formData?.linkedEmployee)?.value ||
//       formData?.userId || null

//     reset({
//       username: formData?.username || "",
//       linkedEmployee: normalizedLinkedEmployee,
//       role: formData?.role || null,
//       status: formData?.status || "Active",
//       permissions: formData?.permissions || [],
//     })

//     initialRoleRef.current = formData?.role || null
//     initialPermissionsRef.current = formData?.permissions || [] // store initial permissions
//     setTimeout(() => setFocus("username"), 0)
//     didInitialMount.current = true
//   } else {
//     // When modal is closed, reset internal refs
//     didInitialMount.current = false
//     initialRoleRef.current = null
//     initialPermissionsRef.current = []
//     reset({
//       username: "",
//       linkedEmployee: null,
//       role: null,
//       status: "Active",
//       permissions: [],
//     })
//   }
// }, [visible, formData, employeeOptions, reset, setFocus])


//   useEffect(() => {
//     if (!selectedRole || !hasPermission) return

//     if (isAddMode) {
//       setValue("permissions", rolePermissions[selectedRole] || [], { shouldValidate: true })
//     } else if (isEditMode && didInitialMount.current && selectedRole !== initialRoleRef.current) {
// setValue("permissions", rolePermissions[selectedRole] || [], {
//   shouldValidate: true,
//   shouldDirty: true,
// })
//     }
//   }, [selectedRole, isAddMode, isEditMode, setValue, hasPermission])

  const handlePermissionChange = useCallback(
    (permissionId, checked) => {
      let updatedPermissions = checked
        ? [...selectedPermissions, permissionId]
        : selectedPermissions.filter((id) => id !== permissionId)

      const dependencyRules = {
        Employee: { actions: ["001", "003", "004"], view: "002" },
        User: { actions: ["006", "007", "008"], view: "005" },
        Client: { actions: ["009", "011", "012"], view: "010" },
        "Client Contacts": { actions: ["013", "015", "016"], view: "014" },
        Projects: { actions: ["017", "019", "020"], view: "018" },
        "Project Assignments": { actions: ["021", "022", "024"], view: "023" },
        "Time Entries": { actions: ["025", "032", "037"], view: "028" },
        Tasks: {
          actions: ["029", "030", "031", "042"],
          view: "033",
          special: { "042": ["033", "030"] },
        },
        Approvals: { actions: ["034"], view: ["027", "035"] },
        Lookups: { actions: ["038", "039", "040"], view: "041" },
      }

      const flattenViewPermissions = (views) => (Array.isArray(views) ? views : [views])

      const enforceDependencies = () => {
        Object.values(dependencyRules).forEach(({ actions, view, special }) => {
          const viewIds = flattenViewPermissions(view)
          const isAnyActionSelected = actions.some((id) => updatedPermissions.includes(id))

          if (isAnyActionSelected) {
            viewIds.forEach((vid) => {
              if (!updatedPermissions.includes(vid)) updatedPermissions.push(vid)
            })
          } else {
            viewIds.forEach((vid) => {
              const isStillNeeded = Object.values(dependencyRules).some(({ actions: otherActions, view: otherView }) =>
                flattenViewPermissions(otherView).includes(vid) &&
                otherActions.some((aid) => updatedPermissions.includes(aid))
              )
              if (!isStillNeeded && !selectedPermissions.includes(vid) && permissionId !== vid) {
                updatedPermissions = updatedPermissions.filter((id) => id !== vid)
              }
            })
          }

          if (special && permissionId in special) {
            special[permissionId].forEach((dependent) => {
              if (checked && !updatedPermissions.includes(dependent)) {
                updatedPermissions.push(dependent)
              } else if (!checked) {
                const stillRequired = updatedPermissions.some((id) =>
                  actions.filter((a) => a !== permissionId).includes(id)
                )
                if (!stillRequired) {
                  updatedPermissions = updatedPermissions.filter((id) => id !== dependent)
                }
              }
            })
          }
        })
      }

      enforceDependencies()
      const ensure = (id) => {
        if (!updatedPermissions.includes(id)) {
          updatedPermissions.push(id)
        }
      }

      if (["021", "022", "023", "024"].some((id) => updatedPermissions.includes(id))) {
        ensure("018")
      }

      if (updatedPermissions.includes("017") || updatedPermissions.includes("019")) {
        ensure("010")
        ensure("014")
      }

      if (["029", "030", "031", "033", "042"].some((id) => updatedPermissions.includes(id))) {
        ensure("018")
      }

      const addEditPermissions = ["001", "004", "013", "016", "009", "011"]
      const requiresLookupView = updatedPermissions.some((id) => addEditPermissions.includes(id))
      if (requiresLookupView && !updatedPermissions.includes("041")) {
        updatedPermissions.push("041")
      }
      if (!checked && permissionId === "041" && requiresLookupView) {
        toast.current?.show({
          severity: "warn",
          summary: "Permission Required",
          detail: `"View" permission under "Lookups" is required when Add or Edit is selected for Employee, Client, or Contact.`,
          life: 4000,
        })
        return
      }

      setValue("permissions", Array.from(new Set(updatedPermissions)), { shouldValidate: true, shouldDirty: true })
    },
    [selectedPermissions, setValue, toast]
  )

  const toggleSection = useCallback((section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }))
  }, [])

  const handleFormSubmit = async (data) => {
    if (!hasPermission) {
      toast.current.show({
        severity: "error",
        summary: "Permission Denied",
        detail: `You do not have permission to ${isAddMode ? "add" : "edit"} users.`,
        life: 4000,
      })
      return
    }

    // Validate username presence
    if (!data.username) {
      toast.current.show({
        severity: "error",
        summary: "Validation Error",
        detail: "Username is required",
        life: 4000,
      })
      return
    }

    try {
      setLoading(true)
      let payload
      if (isEditMode) {
        // Construct payload with changed fields
        payload = { userID: formData?.uId }
        if (dirtyFields.username && data.username) {
          payload.username = data.username
        }
        if (dirtyFields.linkedEmployee) {
          payload.employeeID = data.linkedEmployee
        }
        if (dirtyFields.role) {
          payload.role = data.role
        }
        if (dirtyFields.status) {
          payload.status = data.status
        }
        if (dirtyFields.permissions && data.permissions && !isSuperAdminRole) {
  const initialPermissions = initialPermissionsRef.current || []
  const currentPermissions = data.permissions || []
  const addedPrivileges = currentPermissions.filter(id => !initialPermissions.includes(id))
  const removedPrivileges = initialPermissions.filter(id => !currentPermissions.includes(id))

  if (addedPrivileges.length > 0 || removedPrivileges.length > 0) {
    payload.privileges = [...addedPrivileges, ...removedPrivileges]
  }
}

      } else {
        // For add mode, send full payload
        payload = {
          username: data.username,
          role: data.role,
          privileges: data.permissions,
          employeeID: data.linkedEmployee,
        }
      }
      console.log("Payload from UserFormModal:", payload)
      await onSubmit(payload)
    } catch (error) {
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: error.message || "Failed to save user",
        life: 4000,
      })
    } finally {
      setLoading(false)
      setSelectedRows(null)
    }
  }

  const handleAddEmployee = async (employeeData) => {
    try {
      setModalLoading(true)
      const response = await createEmployee(accessToken, {
        ...employeeData,
        userID: employeeData.employeeID || undefined,
        doorNo: employeeData.doorNo || "",
        street: employeeData.street1 || "",
        city: employeeData.city || "",
        state: employeeData.state || "",
        country: employeeData.country || "",
        zipCode: employeeData.zip || "",
      })
      toast.current.show({
        severity: "success",
        summary: "Success",
        detail: "Employee created successfully",
        life: 3000,
      })
      if (typeof fetchUnassigned === "function") {
        await fetchUnassigned()
      }
      setEmployeeModalVisible(false)
    } catch (error) {
      toast.current.show({
        severity: "error",
        summary: "Error",
        detail: error.message || "Failed to create employee.",
        life: 3000,
      })
    } finally {
      setModalLoading(false)
    }
  }

  const renderField = useCallback(
    (name, label, type = "text", rules = {}, options = [], tooltip = "", panelFooterTemplate = null) => (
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
                  value={field.value}
                  onChange={(e) => field.onChange(e.value)}
                  options={options}
                  optionLabel="label"
                  optionValue="value"
                  filter
                 disabled={
                     isViewMode ||
                    !hasPermission ||
                    // never allow self-edit of status:
                    (name === "status" && formData.uId === currentUserId) ||
                    (name === "linkedEmployee" && isEditMode) ||
                    (name === "role" && isEditMode && isSelfSelected) ||
                    (name === "status" && isEditMode && watch("status") === "Pending" || isSuperAdminRole) ||
                    (name === "role" && isEditMode && isSuperAdminRole)
                  }
                  className={classNames({ "p-invalid": !!errors[name] })}
                  style={{ width: "100%" }}
                  placeholder={`Select ${label.toLowerCase()}`}
                  showClear={name !== "linkedEmployee" || isAddMode}
                  panelFooterTemplate={panelFooterTemplate}
                />
              ) : (
                <InputText
                  id={name}
                  {...field}
                  type={type}
                  disabled={isViewMode || !hasPermission}
                  className={classNames({ "p-invalid": !!errors[name] })}
                  style={{ width: "100%" }}
                  tooltip={tooltip}
                  tooltipOptions={{ position: "top", event: "focus" }}
                />
              )}
              <label htmlFor={name}>
                {label}
                {rules?.required && <span className="required-indicator">*</span>}
              </label>
            </FloatLabel>
          )}
        />
        {errors[name] && (
          <small className="p-error" style={{ marginTop: "0.25rem", display: "block" }}>
            {errors[name].message}
          </small>
        )}
      </div>
    ),
    [control, errors, isViewMode, isEditMode, hasPermission]
  )

  const renderHeader = () => (
    <div className="dialog-header" style={{ display: "flex", alignItems: "center" }}>
      <i className="pi pi-user" style={{ marginRight: "0.5rem", fontSize: "1.5rem", color: "#007bff" }} />
      <h4 style={{ margin: 0 }}>
        {isAddMode ? "Add User" : isEditMode ? "Update User" : "View User"}
      </h4>
      {isViewMode && hasEditOrView && !isSelfSelected && (
        <Button
          icon="pi pi-pencil"
          className="p-button-rounded p-button-text p-button-primary"
          onClick={onToggleEdit}
          tooltip="Edit User"
          tooltipOptions={{ position: "bottom" }}
          style={{
            marginLeft: "1rem",
            fontSize: "1rem",
            padding: "0.25rem",
            height: "2rem",
            width: "2rem",
          }}
        />
      )}
    </div>
  )

const renderPermissionGroup = useCallback(
  (group, groupKey, field) => {
    const groupIds = Object.keys(group).filter((id) => id !== "label")
    const isFullySelected = groupIds.every((id) => field.value.includes(id))

    const disablePermissions = isViewMode || !hasPermission || isSelfSelected || isSuperAdminRole || (isEditMode && watch("status") === "Pending")

    return (
      <div key={groupKey} className="permission-group-card">
        <div className="permission-group-header">
          <Checkbox
            inputId={`group_${groupKey}`}
            onChange={() => {
              const updated = isFullySelected
                ? field.value.filter((id) => !groupIds.includes(id))
                : Array.from(new Set([...field.value, ...groupIds]))
              field.onChange(updated)
            }}
            checked={isFullySelected}
            disabled={disablePermissions}
          />
          <label htmlFor={`group_${groupKey}`} className="group-label">
            {group.label || `Group ${groupKey}`}
          </label>
        </div>
        <div className="permission-items-horizontal">
          {Object.entries(group)
            .filter(([key]) => key !== "label")
            .map(([id, name]) => (
              <div key={id} className="permission-item">
                <Checkbox
                  inputId={`perm_${id}`}
                  value={id}
                  onChange={() => handlePermissionChange(id, !selectedPermissions.includes(id))}
                  checked={selectedPermissions.includes(id)}
                  disabled={disablePermissions}
                />
                <label htmlFor={`perm_${id}`} className="permission-label">
                  {name}
                </label>
              </div>
            ))}
        </div>
      </div>
    )
  },
  [isViewMode, hasPermission, handlePermissionChange, isSuperAdminRole, isEditMode, isSelfSelected, watch]
)


  if (!hasPermission) {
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
          <p>You do not have permission to {isAddMode ? "add" : isEditMode ? "edit" : "view"} users.</p>
        </div>
      </Dialog>
    )
  }

  return (
    <Dialog
      header={renderHeader()}
      visible={visible}
      style={{ width: "80vw", maxWidth: "1200px" }}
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
              form="user-form"
              disabled={isSubmitting || loading || !hasPermission}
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
      className="user-form-modal"
    >
      <Toast ref={toast} />
      <form id="user-form" onSubmit={handleSubmit(handleFormSubmit)} className="p-fluid formgrid">
        <div className="section">
          <div className="section-header" onClick={() => toggleSection("userInfo")}>
            <h5>User Information</h5>
            <i className={expandedSections.userInfo ? "pi pi-chevron-down" : "pi pi-chevron-up"} />
          </div>
          {expandedSections.userInfo && (
            <div className="section-content">
              <div className="grid">
                {renderField(
  "username",
  "Username",
  "text",
  {
    required: "Username is required",
    minLength: {
      value: 3,
      message: "Username must be at least 3 characters"
    },
    maxLength: {
      value: 15,
      message: "Username must be at most 15 characters"
    },
    pattern: {
      value: /^[a-zA-Z0-9_ \-]*$/,
      message: "Username can only contain letters, numbers, underscores (_), and hyphens (-)"
    }
  },
  [],
  "Enter the user's username"
)}

                {renderField(
                  "linkedEmployee",
                  "Link to Employee",
                  "dropdown",
                  {
                    required: "Linked Employee is required",
                  },
                  employeeOptions,
                  "Optionally link this user to an employee",
                  () => (
                    hasCreateEmployee &&
                    <div className="text-center p-2">
                      <Button
                        label="Add Employee"
                        icon="pi pi-plus"
                        className="p-button-text p-button-sm"
                        onClick={() => setEmployeeModalVisible(true)}
                      />
                    </div>
                  )
                )}
                {renderField(
                      "role",
                      "Role",
                      "dropdown",
                      { required: "Role is required" },
                      isEditMode && formData?.role === "Super Admin"
                        ? [...roleOptions, { label: "Super Admin", value: "Super Admin" }]
                        : roleOptions,
                      "Select the user's role"
                    )}

               {!isAddMode && renderField(
                      "status",
                      "Status",
                      "dropdown",
                      {},
                    isEditMode && formData?.status === "Pending"
                        ? [...statusOptions, { label: "Pending", value: "Pending" }]
                        : statusOptions,  "Select the user's status",

                    )}

              </div>
            </div>
          )}
        </div>

        <div className="section">
          <div className="section-header" onClick={() => toggleSection("permissions")}>
            <h5>Permissions</h5>
            <i className={expandedSections.permissions ? "pi pi-chevron-down" : "pi pi-chevron-up"} />
          </div>
          {expandedSections.permissions && (
            <div className="section-content">
              <div className="permissions-container-horizontal">
                <Controller
                  name="permissions"
                  control={control}
                  render={({ field }) => (
                    <div className="permissions-grid">
                      {Object.entries(PRIVILEGE_HANDLERS).map(([groupKey, group]) =>
                        renderPermissionGroup(group, groupKey, field),
                      )}
                    </div>
                  )}
                />
              </div>
            </div>
          )}
        </div>
      </form>
      {employeeModalVisible && (
        <EmployeeFormModal
          visible={employeeModalVisible}
          mode="add"
          formData={{}}
          employeeData={employees}
          setFormData={() => {}}
          setModalMode={() => {}}
          onHide={() => setEmployeeModalVisible(false)}
          onSubmit={handleAddEmployee}
          modalLoading={modalLoading}
          setModalLoading={setModalLoading}
        />
      )}
    </Dialog>
  )
}

export default UserFormModal