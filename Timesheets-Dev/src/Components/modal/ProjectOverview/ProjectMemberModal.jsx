import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { MultiSelect } from "primereact/multiselect";
import { Dropdown } from "primereact/dropdown";
import { Toast } from "primereact/toast";
import { useForm, Controller } from "react-hook-form";
import { getProjectAssignmentUsers, addProjectMember, updateProjectMember } from "../../../Services/Api_Services";
import { useParams } from "react-router-dom";
import { InputText } from "primereact/inputtext";
import "./ProjectMemberModal.css";

const PRIVILEGES = {
  FULL_ACCESS: "036",
  ADD_MEMBERS: "021",
  VIEW_MEMBERS: "023",
  EDIT_MEMBERS: "022",
  DELETE_MEMBERS: "024",
};

const ProjectMemberModal = ({
  visible,
  mode = "add",
  onHide,
  formData,
  setFormData,
  setModalMode,
  accessToken,
  projectid,
  privileges = [],
  fetchMembers, // Added to refresh member list after submission
}) => {
  const isViewMode = useMemo(() => mode === "view", [mode]);
  const isAddMode = useMemo(() => mode === "add", [mode]);
  const isEditMode = useMemo(() => mode === "edit", [mode]);

  const label = isEditMode
    ? "Update Member"
    : isViewMode
    ? "View Member"
    : "Add Members";

  const { projectId: paramProjectId } = useParams();
  const effectiveProjectId = projectid || paramProjectId;

  const toast = useRef(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
  } = useForm({
    defaultValues: {
      userIds: [],
      status: "pending",
      assignmentId: "",
      role: isEditMode || isViewMode ? formData?.role || "" : "",
    },
    mode: "onChange",
  });

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState([]);

  const hasFullAccess = useMemo(() => privileges.includes(PRIVILEGES.FULL_ACCESS), [privileges]);
  const hasAddMembers = useMemo(() => hasFullAccess || privileges.includes(PRIVILEGES.ADD_MEMBERS), [
    hasFullAccess,
    privileges,
  ]);
  const hasViewMembers = useMemo(() => hasFullAccess || privileges.includes(PRIVILEGES.VIEW_MEMBERS), [
    hasFullAccess,
    privileges,
  ]);
  const hasEditMembers = useMemo(() => hasFullAccess || privileges.includes(PRIVILEGES.EDIT_MEMBERS), [
    hasFullAccess,
    privileges,
  ]);

  const statusOptions = [
    { label: "Active", value: "Active" },
    { label: "Inactive", value: "Inactive" },
    { label: "Pending", value: "Pending" },
    { label: "On Hold", value: "On Hold" },
  ];

  const roleOptions = [
    { label: "Admin", value: "Admin" },
    { label: "Manager", value: "Manager" },
    { label: "User", value: "User" },
    { label: "Contact", value: "Contact" },
  ];

  const hasPermission = useCallback(() => {
    if (isViewMode && !hasViewMembers) return false;
    if (isEditMode && !hasEditMembers) return false;
    if (isAddMode && !hasAddMembers) return false;
    return true;
  }, [isViewMode, isEditMode, isAddMode, hasViewMembers, hasEditMembers, hasAddMembers]);

  const handleEditClick = useCallback(() => {
    if (setModalMode && typeof setModalMode === "function") {
      setModalMode("edit");
    }
  }, [setModalMode]);

  useEffect(() => {
    const fetchUsers = async () => {
      if (!visible || !accessToken || !isAddMode || !hasAddMembers || !effectiveProjectId) {
        console.log("Skipping fetchUsers:", {
          visible,
          accessToken: !!accessToken,
          isAddMode,
          hasAddMembers,
          effectiveProjectId,
        });
        return;
      }
      setLoading(true);
      try {
        console.log("Fetching users for project:", effectiveProjectId);
        const response = await getProjectAssignmentUsers(accessToken, effectiveProjectId, "unassigned");
        const userOptions = (response.unassignedMembers || [])
          .filter((user) => user.role !== "Contact")
          .map((user) => ({
            label: `${user.username} (${user.role})`,
            value: user.userID,
            displayId: user.displayID,
            username: user.username,
            email: user.email || "",
            role: user.role || "",
          }));
        setUsers(userOptions.sort((a, b) => a.label.localeCompare(b.label)));
        console.log("Fetched users:", userOptions);
      } catch (error) {
        console.error("Error fetching users:", error);
        toast.current?.show({
          severity: "error",
          summary: "Error",
          detail: "Failed to fetch users",
          life: 3000,
        });
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [visible, accessToken, effectiveProjectId, isAddMode, hasAddMembers]);

  useEffect(() => {
    if (visible && hasPermission()) {
      console.log("Resetting form with formData:", formData);
      reset({
        userIds: isEditMode || isViewMode ? [formData?.userId] || [] : [],
        status: formData?.status || "pending",
        assignmentId: formData?.assignmentId || "",
        role: isEditMode || isViewMode ? formData?.role || "" : "",
      });
      setSelectedUsers(
        isEditMode || isViewMode
          ? [
              {
                value: formData?.userId,
                label: formData?.username,
                displayId: formData?.displayID,
                username: formData?.username,
                email: formData?.email || "",
                role: formData?.role || "",
              },
            ]
          : []
      );
    }
  }, [visible, formData, reset, isEditMode, isViewMode, hasPermission]);

  const onFormSubmit = useCallback(
    async (data) => {
      console.log("onFormSubmit called with data:", data);
      console.log("Selected users:", selectedUsers);
      console.log("Effective project ID:", effectiveProjectId);

      if (isViewMode || !hasPermission()) {
        console.log("Submission blocked: View mode or no permission");
        return;
      }

      if (isAddMode && selectedUsers.length === 0) {
        console.log("Validation failed: No users selected");
        toast.current?.show({
          severity: "warn",
          summary: "Validation",
          detail: "Please select at least one user.",
          life: 3000,
        });
        return;
      }

      try {
        const submitData = {
          projectID: effectiveProjectId,
          assignments: selectedUsers.map((user) => ({
            userID: user.value,
            role: isEditMode ? data.role : user.role || "User",
          })),
        };
        console.log("Submitting data:", submitData);

        // Update formData to reflect changes
        setFormData({
          ...formData,
          userIds: selectedUsers.map((user) => user.value),
          usernames: selectedUsers.map((user) => user.label),
          role: isEditMode ? data.role : selectedUsers[0]?.role || "",
          status: data.status,
          assignmentId: data.assignmentId,
        });

        if (isEditMode) {
          const updatePayload = {
            userId: data.userIds[0],
            status: data.status,
            role: data.role,
          };
          await updateProjectMember(accessToken, data.assignmentId, updatePayload);
          toast.current.show({
            severity: "success",
            summary: "Member Updated",
            detail: `Member ${selectedUsers[0]?.username || "updated"} updated`,
            life: 3000,
          });
        } else if (isAddMode) {
          if (!submitData.assignments.length) {
            toast.current.show({
              severity: "warn",
              summary: "Warning",
              detail: "Please select at least one user to add as a member",
              life: 3000,
            });
            return;
          }
          await addProjectMember(accessToken, submitData);
          toast.current.show({
            severity: "success",
            summary: "Member Added",
            detail: `Member${submitData.assignments.length > 1 ? "s" : ""} added`,
            life: 3000,
          });
        }

        // Refresh member list
        if (fetchMembers) {
          await fetchMembers();
        }

        // Close modal
        onHide();
      } catch (error) {
        console.error("Error in onFormSubmit:", error);
        toast.current?.show({
          severity: "error",
          summary: "Error",
          detail: error.message || "Failed to save members",
          life: 3000,
        });
      }
    },
    [
      isViewMode,
      hasPermission,
      isAddMode,
      isEditMode,
      selectedUsers,
      effectiveProjectId,
      setFormData,
      formData,
      accessToken,
      fetchMembers,
      onHide,
    ]
  );

  const dialogHeader = (
    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      <i className="pi pi-users" style={{ fontSize: "1.5rem", color: "#007bff" }} />
      <span>{label}</span>
      {isViewMode && hasEditMembers && (
        <Button
          icon="pi pi-pencil"
          className="p-button-text p-button-rounded p-button-plain"
          onClick={handleEditClick}
          tooltip="Edit Member"
          tooltipOptions={{ position: "top" }}
          style={{ fontSize: "0.8rem", width: "1.5rem", height: "1.5rem" }}
        />
      )}
    </div>
  );

  const renderFooter = useCallback(
    () => (
      <div style={{ textAlign: "right" }}>
        <Button
          label="Cancel"
          icon="pi pi-times"
          className="p-button-text p-button-secondary"
          onClick={onHide}
          disabled={isSubmitting}
        />
        {!isViewMode && (isAddMode ? hasAddMembers : hasEditMembers) && (
          <Button
            label={isAddMode ? "Add" : "Save"}
            icon="pi pi-check"
            type="submit"
            form="member-form"
            disabled={isSubmitting || (isAddMode && loading)}
            loading={isSubmitting}
            className="p-button-primary"
          />
        )}
      </div>
    ),
    [isViewMode, isAddMode, hasAddMembers, hasEditMembers, isSubmitting, loading, onHide]
  );

  if (!hasPermission()) {
    return (
      <Dialog
        header={label}
        visible={visible}
        style={{ width: "500px" }}
        modal
        draggable={false}
        footer={() => (
          <div style={{ textAlign: "right" }}>
            <Button
              label="Close"
              icon="pi pi-times"
              className="p-button-text p-button-secondary"
              onClick={onHide}
            />
          </div>
        )}
        onHide={onHide}
      >
        <Toast ref={toast} />
        <p>
          You do not have permission to {isViewMode ? "view" : isEditMode ? "edit" : "add"} members.
        </p>
      </Dialog>
    );
  }

  return (
    <Dialog
      header={dialogHeader}
      visible={visible}
      style={{ width: "500px" }}
      modal
      draggable={false}
      breakpoints={{ "960px": "75vw", "641px": "100vw" }}
      className="p-fluid"
      footer={renderFooter}
      onHide={onHide}
    >
      <Toast ref={toast} />
      {!effectiveProjectId && (
        <p className="p-error">No project selected. Please select a project.</p>
      )}
      <form id="member-form" onSubmit={handleSubmit(onFormSubmit)} className="p-fluid">
        {(isEditMode || isViewMode) && (
          <>
            <div className="p-field" style={{ marginBottom: "1rem" }}>
              <label htmlFor="username" style={{ display: "block", marginBottom: "0.5rem" }}>
                Username
              </label>
              <InputText
  id="username"
  value={formData?.username || ""}
  disabled
  className="p-inputtext-sm full-width-important"
/>
            </div>
            <div className="p-field" style={{ marginBottom: "1rem" }}>
              <Controller
                name="status"
                control={control}
                rules={isEditMode ? { required: "Status is required" } : {}}
                render={({ field }) => (
                  <>
                    <label htmlFor="status" style={{ display: "block", marginBottom: "0.5rem" }}>
                      Status
                    </label>
                    <Dropdown
                      id="status"
                      value={field.value}
                      options={statusOptions}
                      optionLabel="label"
                      optionValue="value"
                      showClear
                      disabled={isViewMode || !hasEditMembers}
                      onChange={(e) => field.onChange(e.value)}
                      className={errors.status ? "p-invalid" : ""}
                    />
                    {errors.status && <small className="p-error">{errors.status.message}</small>}
                  </>
                )}
              />
            </div>
            {/* <div className="p-field" style={{ marginBottom: "1rem" }}>
              <Controller
                name="role"
                control={control}
                rules={isEditMode ? { required: "Role is required" } : {}}
                render={({ field }) => (
                  <>
                    <label htmlFor="role" style={{ display: "block", marginBottom: "0.5rem" }}>
                      Role
                    </label>
                    <Dropdown
                      id="role"
                      value={field.value}
                      options={roleOptions}
                      optionLabel="label"
                      optionValue="value"
                      disabled={isViewMode || !hasEditMembers}
                      onChange={(e) => field.onChange(e.value)}
                      className={errors.role ? "p-invalid" : ""}
                    />
                    {errors.role && <small className="p-error">{errors.role.message}</small>}
                  </>
                )}
              />
            </div> */}
          </>
        )}
        {isAddMode && (
          <div className="p-field" style={{ marginBottom: "1rem" }}>
            <Controller
              name="userIds"
              control={control}
              rules={{ required: "Please select at least one user." }}
              render={({ field }) => (
                <>
                  <label htmlFor="userIds" style={{ marginBottom: "0.5rem", display: "block" }}>
                    Select Users
                  </label>
                  <MultiSelect
                    id="userIds"
                    value={field.value}
                    options={users}
                    optionLabel="label"
                    optionValue="value"
                    filter
                    placeholder={loading ? "Loading users..." : "Select users"}
                    disabled={!hasAddMembers || loading}
                    className={errors.userIds ? "p-invalid" : ""}
                    display="chip"
                    onChange={(e) => {
                      const selectedUserIds = e.value;
                      const selectedUserObjects = users.filter((u) => selectedUserIds.includes(u.value));
                      setSelectedUsers(selectedUserObjects);
                      setValue("userIds", selectedUserIds);
                      console.log("Selected users updated:", selectedUserObjects);
                    }}
                    itemTemplate={(option) => (
                      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.2 }}>
                        <div>
                          <strong>{option.username}</strong> ({option.role})
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "#888" }}>{option.email}</div>
                      </div>
                    )}
                    style={{ width: "100%" }}
                  />
                  {errors.userIds && <small className="p-error">{errors.userIds.message}</small>}
                </>
              )}
            />
          </div>
        )}
      </form>
    </Dialog>
  );
};

export default ProjectMemberModal;