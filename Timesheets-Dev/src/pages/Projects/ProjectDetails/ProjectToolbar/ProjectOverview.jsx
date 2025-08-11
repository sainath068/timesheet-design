import React from 'react';
import { Card } from 'primereact/card';
import "../../ProjectDetails/ProjectsTabs.css";
import "./ProjectOverview.css";
export default function ProjectOverview() {
  return (
     <Card title="Project Overview" className="card-container">
      <div className="overview-grid grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Totals Section */}
        <Card className="overview-section" title="Totals">
          <div className="totals-grid mb-4">
            <div>
              <strong>Total Hours:</strong> 120
            </div>
            <div>
              <strong>Cost:</strong> $5000
            </div>
          </div>

          <div className="divider my-4 border-t border-gray-300"></div>

          <div className="section-heading text-lg font-semibold mb-2">Details</div>
          <div className="details-list">
            <div className="details-item flex items-center gap-2 mb-2">
              <i className="pi pi-file text-blue-500"></i>
              New File Created
            </div>
            <div className="details-item flex items-center gap-2 mb-2">
              <i className="pi pi-briefcase text-green-500"></i>
              New Task Assigned
            </div>
            <div className="details-item flex items-center gap-2 mb-2">
              <i className="pi pi-calendar text-yellow-500"></i>
              Created At: 2024-04-20
            </div>
          </div>
        </Card>
      </div>
    </Card>
  );
}
