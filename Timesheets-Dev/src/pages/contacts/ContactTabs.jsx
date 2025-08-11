import React, { useState } from "react";
import { TabMenu } from "primereact/tabmenu";
//import "./ClientTAbs.css";
import ContactOverview from "./ContactToolbar/ContactOverview";
import ContactProjects from "./ContactToolbar/ContactProjects";
import { useParams } from "react-router-dom";

const ContactTabs = () => {
  const Id = useParams();
  const [activeIndex, setActiveIndex] = useState(0);

  const items = [
    // { label: "Overview", icon: "pi pi-info" },
    { label: "Projects", icon: "pi pi-briefcase" },
  ];

  const renderTabContent = () => {
    switch (activeIndex) {
      // case 0:
      //   return <ContactOverview customerId={customerId} />;
      case 0:
        return <ContactProjects customerId={Id.customerId} />;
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

export default ContactTabs;
