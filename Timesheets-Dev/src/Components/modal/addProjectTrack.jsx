import React, { useState, useEffect } from "react";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { getClientTable, getContactByID, createProject } from "../../Services/Api_Services";
import { Toast } from "primereact/toast";
import { useSelector } from "react-redux";

const ProjectModal = ({ visible, onHide, onSubmit }) => {
  const [clientOptions, setClientOptions] = useState([]);
  const [contactOptions, setContactOptions] = useState([]);
  const [formData, setFormData] = useState({
    clientID: null,
    contactID: null,
    projectName: "",
    description: "",
  });
  const toast = React.useRef(null);
  const accessToken = useSelector((state) => state.auth.accessToken);
  const privileges = useSelector((state) => state.auth.privileges || []);
  const hasFullAccess = privileges.includes("036"); // FULL_ACCESS
  const hasViewProjects = hasFullAccess || privileges.includes("018"); // VIEW_PROJECTS
  const hasCreateProjects = hasFullAccess || privileges.includes("019"); // CREATE_PROJECTS

  useEffect(() => {
    console.log("ProjectModal useEffect triggered", { visible, hasViewProjects, accessToken });
    if (visible && hasViewProjects) {
      if (!accessToken) {
        console.error("No access token available");
        toast.current?.show({
          severity: "error",
          summary: "Authentication Error",
          detail: "No access token found. Please log in again.",
          life: 3000,
        });
        return;
      }
      console.log("Fetching clients...");
      fetchClients();
    } else if (visible && !hasViewProjects) {
      console.warn("User lacks VIEW_PROJECTS permission (018 or 036)", { privileges });
      toast.current?.show({
        severity: "warn",
        summary: "Permission Denied",
        detail: "You do not have permission to view clients.",
        life: 3000,
      });
    }
  }, [visible, hasViewProjects, accessToken]);

  const fetchClients = async () => {
    try {
      console.log("Calling getClientTable with accessToken:", accessToken);
      const data = await getClientTable(accessToken);
      console.log("getClientTable response:", data);
      if (data.clients && Array.isArray(data.clients)) {
        const clientDropdown = data.clients.map((client) => ({
          label: client.companyName,
          value: client.clientID,
        }));
        setClientOptions(clientDropdown);
      } else {
        throw new Error(data.message || "No clients found");
      }
    } catch (err) {
      console.error("Failed to load clients:", err.message);
      toast.current?.show({
        severity: "error",
        summary: "Error",
        detail: err.message || "Failed to load clients",
        life: 3000,
      });
      setClientOptions([]);
    }
  };

  const fetchContacts = async (clientID) => {
    if (!clientID || !hasViewProjects) {
      setContactOptions([]);
      setFormData((prev) => ({ ...prev, contactID: null }));
      return;
    }
    try {
      console.log("Calling getContactByID with clientID:", clientID);
      const response = await getContactByID(accessToken, clientID);
      console.log("getContactByID response:", response);
      if (response.contacts && Array.isArray(response.contacts) && response.contacts.length > 0) {
        const contacts = response.contacts.map((contact) => ({
          label: `${contact.firstName} ${contact.lastName}`.trim(),
          value: contact.contactID,
        }));
        setContactOptions(contacts);
      } else {
        throw new Error(response.message || "No contacts found");
      }
    } catch (error) {
      console.error("Failed to load contacts:", error.message);
      toast.current?.show({
        severity: "error",
        summary: "Error",
        detail: error.message || "Failed to load contacts",
        life: 3000,
      });
      setContactOptions([]);
    }
  };

  const handleFormSubmit = async () => {
    if (!hasCreateProjects) {
      toast.current?.show({
        severity: "error",
        summary: "Permission Denied",
        detail: "You do not have permission to create projects.",
        life: 3000,
      });
      return;
    }

    if (!formData.clientID || !formData.contactID || !formData.projectName) {
      toast.current?.show({
        severity: "error",
        summary: "Invalid Input",
        detail: "Please fill in all required fields.",
        life: 3000,
      });
      return;
    }

    try {
      console.log("Submitting project with payload:", formData);
      const payload = {
        clientID: formData.clientID,
        contactID: formData.contactID,
        projectName: formData.projectName,
        description: formData.description,
      };
      const response = await createProject(accessToken, payload);
      console.log("createProject response:", response);
      if ((response.success && response.projectID)||response.displayID&&response.projectID)  {
        const formattedResponse = {
          data: {
            projectID: response.projectID,
            projectName: formData.projectName,
            displayID: response.displayID,
          },
        };
        onSubmit(formattedResponse);
        onHide();
        setFormData({ clientID: null, contactID: null, projectName: "", description: "" });
        setContactOptions([]);
        toast.current?.show({
          severity: "success",
          summary: "Success",
          detail: "Project created successfully",
          life: 3000,
        });
      } else {
        throw new Error(response.message || "Failed to create project");
      }
    } catch (error) {
      console.error("Failed to create project:", error.message);
      toast.current?.show({
        severity: "error",
        summary: "Error",
        detail: error.message || "Failed to create project.",
        life: 3000,
      });
    }
  };

  return (
    <Dialog
      header="Add New Project"
      visible={visible}
      onHide={onHide}
      style={{ width: "30rem" }}
      modal
    >
      <Toast ref={toast} />
      <div className="p-fluid">
        <div className="p-field" style={{ marginBottom: "1rem" }}>
          <label htmlFor="client">Client</label>
          <Dropdown
            id="client"
            value={formData.clientID}
            options={clientOptions}
            onChange={(e) => {
              console.log("Client selected:", e.value);
              setFormData({ ...formData, clientID: e.value, contactID: null });
              fetchContacts(e.value);
            }}
            placeholder="Select a client"
            disabled={!hasViewProjects}
          />
        </div>
        <div className="p-field" style={{ marginBottom: "1rem" }}>
          <label htmlFor="contact">Contact</label>
          <Dropdown
            id="contact"
            value={formData.contactID}
            options={contactOptions}
            onChange={(e) => {
              console.log("Contact selected:", e.value);
              setFormData({ ...formData, contactID: e.value });
            }}
            placeholder="Select a contact"
            disabled={!formData.clientID || !hasViewProjects}
          />
        </div>
        <div className="p-field" style={{ marginBottom: "1rem" }}>
          <label htmlFor="projectName">Project Name</label>
          <InputText
            id="projectName"
            value={formData.projectName}
            onChange={(e) => setFormData({ ...formData, projectName: e.target.value })}
            placeholder="Enter project name"
            disabled={!hasCreateProjects}
          />
        </div>
        <div className="p-field" style={{ marginBottom: "1rem" }}>
          <label htmlFor="description">Description</label>
          <InputText
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Enter description"
            disabled={!hasCreateProjects}
          />
        </div>
        <Button
          label="Submit"
          onClick={handleFormSubmit}
          disabled={
            !hasCreateProjects ||
            !formData.clientID ||
            !formData.contactID ||
            !formData.projectName
          }
        />
      </div>
    </Dialog>
  );
};

export default ProjectModal;