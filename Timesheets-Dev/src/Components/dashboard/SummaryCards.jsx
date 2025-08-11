
import React from "react";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiXCircle,
  FiGrid,
} from "react-icons/fi";

const summaryItems = [
  {
    label: "Pending",
    key: "pending",
    icon: <FiAlertCircle className="icon-orange" />,
  },
  {
    label: "Approved Today",
    key: "approvedToday",
    icon: <FiCheckCircle className="icon-green" />,
  },
  {
    label: "Approved",
    key: "approved",
    icon: <FiCheckCircle className="icon-green" />,
  },
  {
    label: "Rejected",
    key: "rejected",
    icon: <FiXCircle className="icon-red" />,
  },
  {
    label: "Total Processed",
    key: "totalProcessed",
    icon: <FiGrid className="icon-blue" />,
  },
];

const SummaryCards = ({ summary }) => {
  return (
    <div className="summary-bar">
      {summaryItems.map((item, idx) => (
        <div key={idx} className="summary-item">
          <div className="summary-header">
            {item.icon}
            <span className="summary-label">{item.label}</span>
          </div>
          <div className="summary-value">{summary?.[item.key] ?? 0}</div>
        </div>
      ))}
    </div>
  );
};

export default SummaryCards;
