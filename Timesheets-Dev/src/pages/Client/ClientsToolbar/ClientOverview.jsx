import React from "react";
import clientsData from "../../../assets/dummyData/client_dummy_data.json";
import "./ClientOverview.css"; // Import CSS file

const clientOverview = ({ clientID  }) => {
  const client = clientsData.find((c) => c.clientID  === clientID );

  if (!client)
    return <p className="client-overview__notfound">No client found for Customer ID: {clientID }</p>;

  return (
    <div className="client-overview">
      <div className="client-card">
        <div><h2 className="client-name">{client.clientID }</h2></div>
        <div className="client-details">
          <p><strong>CustomerName:</strong>{client.name}</p>
          <p><strong>Customer Email:</strong> {client.email}</p>
          <p><strong>Website:</strong> {client.website}</p>
          <p><strong>Customer Address:</strong> {client.address}</p>
          <p><strong>Contact:</strong> {client.phone}</p>
          <p><strong>Created Date:</strong> {client.createdOn}</p>
          <p><strong>Status:</strong> {client.status}</p>
          <p><strong>Cretaed By:</strong> {client.createdBy}</p>
        </div>
      </div>
    </div>
  );
};

export default clientOverview;
