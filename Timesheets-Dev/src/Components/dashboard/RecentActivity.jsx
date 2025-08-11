import React from "react";
import { FiCheckCircle, FiXCircle, FiEdit3 } from "react-icons/fi";

const activities = [
  { icon: <FiCheckCircle className="green" />, text: "Timesheet approved for John Doe", time: "2 hours ago" },
  { icon: <FiXCircle className="red" />, text: "Timesheet rejected for Alice Brown", time: "4 hours ago" },
  { icon: <FiEdit3 className="blue" />, text: "New timesheet submitted by Mike Johnson", time: "5 hours ago" }
];

const RecentActivity = () => {
  return (
    <div className="recent-activity">
      <h3>Recent Activity</h3>
      <ul>
        {activities.map((activity, idx) => (
          <li key={idx}>
            {activity.icon}
            <div>
              <p>{activity.text}</p>
              <span>{activity.time}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default RecentActivity;