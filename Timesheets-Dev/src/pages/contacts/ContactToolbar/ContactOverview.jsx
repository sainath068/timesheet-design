
import React from "react";
import contactsData from "../../../assets/dummyData/contact_dummy_data.json";
import "./ContactOverview.css"; // Import CSS file

const ContactOverview = ({ customerId }) => {
  const contact = contactsData.find((c) => c.customerId === customerId);

  if (!contact)
    return <p className="contact-overview__notfound">No contact found for Customer ID: {customerId}</p>;

  return (
    <div className="contact-overview">
      <div className="contact-card">
        <div><h2 className="contact-name">{contact.customerId}</h2></div>
        <div className="contact-details">
          <p><strong>ContactName:</strong>{contact.contactName}</p>
          <p><strong>Official Email:</strong> {contact.officialEmail}</p>
          <p><strong>Personal Email:</strong> {contact.personalEmail}</p>
          <p><strong>Client Name:</strong> {contact.clientName}</p>
          <p><strong>Designation:</strong> {contact.designation}</p>
          <p><strong>Phone No:</strong> {contact.phoneNo}</p>
          <p><strong>Project:</strong> {contact.project}</p>
          <p><strong>Created By:</strong> {contact.createdBy}</p>
          <p><strong>Cretaed At:</strong> {contact.createdAt}</p>
          <p><strong>Status:</strong> {contact.status}</p>
        </div>
      </div>
    </div>
  );
};

export default ContactOverview;
