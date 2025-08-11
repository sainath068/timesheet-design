import React, { useState } from "react";
import { TabMenu } from "primereact/tabmenu";
import "./ClientTAbs.css";
import ClientOverview from "./ClientsToolbar/ClientOverview";
import ClientProjects from "./ClientsToolbar/ClientProjects";
import { useParams } from "react-router-dom";

const ClientTabs = () => {
  const { clientID } = useParams();
  const [activeIndex, setActiveIndex] = useState(0);

  const items = [
    // { label: "Overview", icon: "pi pi-info" },
    { label: "Projects", icon: "pi pi-briefcase" },
  ];

  const renderTabContent = () => {
    switch (activeIndex) {
      // case 0:
      //   return <ClientOverview clientID={clientID} />;
      case 0:
        return <ClientProjects clientID={clientID} />;
      default:
        return null;
    }
  };

  return (
    <div className="client-tabs-container">
      <TabMenu
        model={items}
        activeIndex={activeIndex}
        onTabChange={(e) => setActiveIndex(e.index)}
      />
      <div className="tab-content">{renderTabContent()}</div>
    </div>
  );
};

export default ClientTabs;
