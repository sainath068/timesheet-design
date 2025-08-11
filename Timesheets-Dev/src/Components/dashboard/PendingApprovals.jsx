import React from "react";
import { FiCheck, FiX, FiEye } from "react-icons/fi";

const PendingApprovals = () => {
  return (
    <div className="pending-approvals">
      <h3>Pending Approvals</h3>
      <table>
        <thead>
          <tr>
            <th>Employee</th>
            <th>Time Period</th>
            <th>Hours</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <div className="employee-info">
                <img src="https://i.pravatar.cc/40" alt="Sarah Wilson" />
                <div>
                  <strong>Sarah Wilson</strong>
                  <p>Design Team</p>
                </div>
              </div>
            </td>
            <td>Jan 1 - Jan 15, 2025</td>
            <td>80.5</td>
            <td><span className="status pending">Pending</span></td>
            <td className="actions">
              <FiCheck className="green" />
              <FiX className="red" />
              <FiEye className="blue" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default PendingApprovals;