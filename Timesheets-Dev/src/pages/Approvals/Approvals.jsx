import React, { useState, useRef } from "react";
import SummaryCards from "../../Components/dashboard/SummaryCards";
import "./Approvals.css";
import TableComponent from "./TableComponent";
//prime-react

const Approvals = () => {
  const [summary, setSummary] = useState(); 
  //creating a state here to get summary data from tablecomponent
  return (
    <div className="dashboard-container">
      <SummaryCards summary={summary} />
      <TableComponent 
      summary = {summary}
      setSummary={setSummary} />
      {/* <RecentActivity />  */}
    </div>
  );
};

export default Approvals;
