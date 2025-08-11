// src/components/ProjectModal.jsx
import React, { useState } from "react";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { FloatLabel } from "primereact/floatlabel";
import { Button } from "primereact/button";

const ProjectModal = ({ visible, onHide, setShowModal = () => {} }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    address: "",
    phone: "",
  });

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    setShowModal(false);
    setFormData({ name: "", email: "", address: "", phone: "" });
  };

  return (
    <Dialog
      header="Add New Project"
      visible={visible}
      style={{ width: "400px" }}
      modal
      breakpoints={{ "960px": "75vw", "641px": "100vw" }}
      className="p-fluid"
      onHide={onHide}
    >
      <div className="p-field">
        <FloatLabel>
          <InputText
            id="name"
            value={formData.name}
            onChange={(e) => handleChange("name", e.target.value)}
          />
          <label htmlFor="name">Project Name</label>
        </FloatLabel>
      </div>

      <div className="p-field">
        <FloatLabel>
          <InputText
            id="email"
            value={formData.email}
            onChange={(e) => handleChange("email", e.target.value)}
          />
          <label htmlFor="email">Email</label>
        </FloatLabel>
      </div>

      <div className="p-field">
        <FloatLabel>
          <InputText
            id="address"
            value={formData.address}
            onChange={(e) => handleChange("address", e.target.value)}
          />
          <label htmlFor="address">Address</label>
        </FloatLabel>
      </div>

      <div className="p-field">
        <FloatLabel>
          <InputText
            id="phone"
            value={formData.phone}
            onChange={(e) => handleChange("phone", e.target.value)}
          />
          <label htmlFor="phone">Mobile Number</label>
        </FloatLabel>
      </div>

      <div
        className="p-field"
        style={{ textAlign: "right", marginTop: "1rem" }}
      >
        <Button label="Add Project" icon="pi pi-check" onClick={handleSubmit} />
      </div>
    </Dialog>
  );
};

export default ProjectModal;
