import React, { useState, useEffect, useRef } from "react";
import { TabMenu } from "primereact/tabmenu";
import "./ProjectsTabs.css";
import ProjectTasksCard from "./ProjectToolbar/ProjectTasksCard";
import ProjectOverview from "./ProjectToolbar/ProjectOverview";
import ProjectMembers from "./ProjectToolbar/ProjectMembers";
import { MdGridView } from "react-icons/md";

const ProjectTabs = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);

  useEffect(() => {
    setMembers([]);
  }, []);

  const items = [
    // { label: "Overview", icon: <MdGridView size={20} /> },
    {
      label: `Tasks${tasks.length > 0 ? ` (${tasks.length})` : ""}`,
      icon: "pi pi-list",
    },
    {
      label: `Members${members.length > 0 ? ` (${members.length})` : ""}`,
      icon: "pi pi-users",
    },
  ];

  const renderTabContent = () => {
    switch (activeIndex) {
      case 0:
        return <ProjectTasksCard></ProjectTasksCard>;

      case 1:
        return <ProjectMembers></ProjectMembers>;

      default:
        return null;
    }
  };

  return (
    <div className="project-tabs-container">
      <TabMenu
        model={items}
        activeIndex={activeIndex}
        onTabChange={(e) => setActiveIndex(e.index)}
      />
      <div className="tab-content">{renderTabContent()}</div>
    </div>
  );
};

export default ProjectTabs;
