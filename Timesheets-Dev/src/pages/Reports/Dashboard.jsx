import React, { useState, useEffect, useRef } from "react";
import { Card } from "primereact/card";
import { Button } from "primereact/button";
import { Tooltip } from "primereact/tooltip";
import { Dialog } from "primereact/dialog";
import { Paginator } from "primereact/paginator";
import "primereact/resources/themes/saga-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { getDashboardData } from "../../Services/Api_Services";
import "../../styles/global.css";
import "./Dashboard.css";
import Loading from "../../Components/Loading";

const Dashboard = () => {
  const navigate = useNavigate();
  const { userId, accessToken, fullname, role } = useSelector((state) => state.auth);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(10);
  const hasFetchedRef = useRef(false);

  const getCurrentMonthRange = () => {
    const today = new Date();
    const startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    const endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return {
      startDate: startDate.toISOString().split("T")[0],
      endDate: endDate.toISOString().split("T")[0],
    };
  };

  const { startDate, endDate } = getCurrentMonthRange();

  const fetchDashboard = async () => {
    if (!accessToken) {
      setError("No access token available. Please log in again.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await getDashboardData(accessToken, startDate, endDate);
      setDashboardData({
        totalTasks: response.data.completedTaskCount || 0,
        totalClients: response.data.totalClients || 0,
        totalProjects: response.data.activeProjectCount || 0,
        totalLogs: response.data.totalTrackedHours
          ? Math.round(response.data.totalTrackedHours)
          : 0,
        totalApprovals: response.data.pendingApprovalCount || 0,
        totalContacts: response.data.totalContacts || 0,
        totalEmployees: response.data.totalEmployees || 0,
        recentUsers: response.data.recentUsers || [],
        recentProjects: response.data.recentProjects || [],
        recentEmployees: response.data.recentEmployees || [],
        pendingApprovals: response.data.pendingApprovals || [],
        pendingTasks: response.data.pendingTasks || [], // Added for user role
        projectStatusBreakdown: response.data.projectStatusBreakdown || {
          Active: 0,
          Inactive: 0,
          Other: response.data.activeProjectCount || 1,
        },
        userRoleDistribution: response.data.userRoleDistribution || {
          Admin: 2,
          Manager: 3,
          User: 7,
        },
        weeklyLogTrends: response.data.weeklyLogTrends || [],
      });
    } catch (err) {
      setError(err.message || "Failed to load dashboard data");
      setDashboardData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchDashboard();
    }
  }, [accessToken, startDate, endDate]);

  const formatNumber = (num) => {
    if (num == null) return "0";
    if (typeof num === "number" && !Number.isInteger(num)) {
      return num.toFixed(2).toLocaleString();
    }
    return num.toLocaleString();
  };

  const getRelativeTime = (date) => {
    const now = new Date();
    const created = new Date(date);
    const diffMs = now - created;
    const diffMins = Math.round(diffMs / 60000);
    if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? "s" : ""} ago`;
    const diffHours = Math.round(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? "s" : ""} ago`;
    const diffDays = Math.round(diffHours / 24);
    return `${diffDays} day${diffDays !== 1 ? "s" : ""} ago`;
  };

  // Modified to handle both pendingTasks and pendingApprovals based on role
  const recentActivities = dashboardData
    ? role.toLowerCase() === "user"
      ? dashboardData.pendingTasks?.map((task) => ({
          message: `Pending task: ${task.TaskName}`,
          time: getRelativeTime(task.AssignedAt),
          icon: "📋",
        })) || []
      : dashboardData.pendingApprovals?.map((approval) => ({
          message: `Pending approval for Task: ${approval.TaskName}`,
          time: getRelativeTime(approval.CreatedAt),
          icon: "⏳",
        })) || []
    : [];

  const onPageChange = (event) => {
    setFirst(event.first);
    setRows(event.rows);
  };

  const paginatedActivities = recentActivities.slice(first, first + rows);

  if (loading) {
    return <Loading />;
  }

  if (error) {
    return (
      <div>
        Error: {error}
        {error.includes("log in") && (
          <Button
            label="Log In"
            onClick={() => (window.location.href = "/login")}
            aria-label="Log In"
          />
        )}
      </div>
    );
  }

  if (!dashboardData) {
    return <div>No dashboard data available.</div>;
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>{fullname}</h1>
        <p>Welcome back! Here's an overview of your TimeWise Tracker.</p>
      </div>

      <div className="summary-cards">
        {[
          {
            title: "Total Hours",
            value: dashboardData.totalLogs,
            change: `+${dashboardData.totalLogs}`,
            color: "green",
          },
          {
            title: "Active Projects",
            value: dashboardData.totalProjects,
            change: `+${dashboardData.totalProjects}`,
            color: "#3b82f6",
          },
          {
            title: "Pending Approvals",
            value: dashboardData.totalApprovals,
            change: dashboardData.totalApprovals > 0 ? "New" : "None",
            color: "orange",
          },
          {
            title: "Total Tasks",
            value: dashboardData.totalTasks,
            change: `+${dashboardData.totalTasks}`,
            color: "#3b82f6",
          },
        ].map((card, index) => (
          <div
            key={index}
            className="card"
            style={{
              background: "white",
              borderRadius: "12px",
              padding: "1rem",
              flex: "1",
              boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
              minWidth: "200px",
              transition: "transform 0.3s ease, box-shadow 0.3s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-4px)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "0 1px 4px rgba(0,0,0,0.06)";
            }}
          >
            <div
              className="card-header"
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontWeight: "500",
                color: "#6b7280",
                marginBottom: "0.5rem",
                fontSize: "0.875rem",
              }}
            >
              <span>{card.title}</span>
              <span style={{ color: card.color }}>{card.change}</span>
            </div>
            <p style={{ fontSize: "1.5rem", fontWeight: "bold", margin: "0" }}>
              {formatNumber(card.value)}
            </p>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
        <div
          className="card"
          style={{
            background: "white",
            borderRadius: "12px",
            padding: "1rem",
            flex: "1",
            boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
            minWidth: "300px",
            transition: "transform 0.3s ease, box-shadow 0.3s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-4px)";
            e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = "0 1px 4px rgba(0,0,0,0.06)";
          }}
        >
          <h3
            style={{
              fontSize: "1.25rem",
              fontWeight: "500",
              margin: "0 0 0.5rem 0",
              color: "#1f2937",
            }}
          >
            Quick Actions
          </h3>
          <p
            style={{
              margin: "0 0 1rem 0",
              color: "#6b7280",
              fontSize: "0.875rem",
            }}
          >
            Get started with common tasks.
          </p>
          <div
            style={{
              display: "grid",
              gap: "1rem",
              gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
            }}
          >
            {[
              {
                label: "Log Time",
                icon: "pi pi-clock",
                className: "log-time-button",
                tooltip: "Track your work hours",
                description: "Quickly add a new time entry",
                getPath: () => `/track/${userId}`,
              },
              {
                label: "Approvals",
                icon: "pi pi-list",
                className: "view-tasks-button",
                tooltip: "View approval requests",
                description: "View approval requests",
                getPath: () => `/approvals/${userId}`,
              },
              {
                label: "Project",
                icon: "pi pi-folder",
                className: "create-project-button",
                tooltip: "View project",
                description: "View project",
                getPath: () => `/projects/${userId}`,
              },
              {
                label: "View Report",
                icon: "pi pi-file",
                className: "report-button",
                tooltip: "View detailed reports",
                description: "View project and time reports",
                getPath: () => `/timesheets/${userId}`,
              },
            ].map((action, index) => (
              <div
                key={index}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  padding: "0.5rem",
                  border: "1px solid #e0e0e0",
                  borderRadius: "8px",
                  backgroundColor: "#fff",
                  transition: "box-shadow 0.3s ease, transform 0.3s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow =
                    "0 4px 12px rgba(0,0,0,0.1)";
                  e.currentTarget.style.transform = "translateY(-2px)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = "none";
                  e.currentTarget.style.transform = "translateY(0)";
                }}
              >
                <Button
                  label={action.label}
                  icon={action.icon}
                  className={`p-button-outlined p-button-sm ${action.className}`}
                  style={{
                    borderRadius: "6px",
                    width: "100%",
                    border: "none",
                    textAlign: "start",
                    fontSize: "0.875rem",
                  }}
                  onClick={() => navigate(action.getPath())}
                  aria-label={action.label}
                />
                <Tooltip
                  target={`.${action.className}`}
                  content={action.tooltip}
                  position="top"
                />
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "#6b7280",
                    textAlign: "center",
                    margin: "0.5rem 0 0 0",
                  }}
                >
                  {action.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div
          className="recent-activity"
          style={{
            background: "white",
            borderRadius: "12px",
            padding: "1rem",
            flex: "1",
            boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
            minWidth: "300px",
            transition: "transform 0.3s ease, box-shadow 0.3s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-4px)";
            e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = "0 1px 4px rgba(0,0,0,0.06)";
          }}
        >
          <h3
            style={{
              fontSize: "1.25rem",
              fontWeight: "500",
              margin: "0 0 0.5rem 0",
              color: "#1f2937",
            }}
          >
            {role.toLowerCase() === "user" ? "Pending Tasks" : "Pending Approvals"}
          </h3>
          <ul style={{ listStyle: "none", padding: "0", margin: "0" }}>
            {recentActivities.slice(0, 5).map((activity, index) => (
              <li
                key={index}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "0.75rem",
                  marginBottom: "1rem",
                  fontSize: "0.875rem",
                  transition: "background-color 0.2s ease",
                  padding: "0.5rem",
                  borderRadius: "4px",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#f9fafb";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "transparent";
                }}
              >
                <span
                  style={{
                    fontSize: "1.2rem",
                    flexShrink: "0",
                    color: "#3b82f6",
                  }}
                >
                  {activity.icon}
                </span>
                <div>
                  <span style={{ fontWeight: "500" }}>{activity.message}</span>
                  <span
                    style={{
                      color: "#6b7280",
                      fontSize: "0.75rem",
                      marginTop: "0.25rem",
                      display: "block",
                    }}
                  >
                    {activity.time}
                  </span>
                </div>
              </li>
            ))}
            {!recentActivities.length && (
              <li style={{ color: "#6b7280", fontSize: "0.875rem" }}>
                No recent activities.
              </li>
            )}
          </ul>
          <div style={{ textAlign: "center", marginTop: "1rem" }}>
            <Button
              label={role.toLowerCase() === "user" ? "View All Tasks" : "View All Approvals"}
              className="p-button-text p-button-sm"
              style={{
                color: "#3b82f6",
                borderRadius: "6px",
                border: "1px solid #3b82f6",
                transition: "background-color 0.2s ease, color 0.2s ease",
              }}
              onClick={() => {
                if (role.toLowerCase() === "user") {
                  setDialogVisible(true);
                } else {
                  navigate(`/approvals/${userId}`);
                }
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#3b82f6";
                e.currentTarget.style.color = "white";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
                e.currentTarget.style.color = "#3b82f6";
              }}
              aria-label={role.toLowerCase() === "user" ? "View All Tasks" : "View All Approvals"}
            />
          </div>
        </div>

        <Dialog
          className="recent-activity-dialog"
          header="All Recent Activities"
          visible={dialogVisible}
          style={{ width: "90%", maxWidth: "600px" }}
          onHide={() => setDialogVisible(false)}
          draggable={false}
          modal
          headerStyle={{
            background: "white",
            borderBottom: "1px solid #e0e0e0",
            padding: "1rem",
            fontSize: "1.25rem",
            fontWeight: "500",
            color: "#1f2937",
          }}
          contentStyle={{
            background: "white",
            padding: "1rem",
            borderRadius: "0 0 12px 12px",
          }}
        >
          <ul style={{ listStyle: "none", padding: "0", margin: "0" }}>
            {paginatedActivities.map((activity, index) => (
              <li
                key={index}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "0.75rem",
                  marginBottom: "1rem",
                  fontSize: "0.875rem",
                  color: "#1f2937",
                  padding: "0.5rem",
                  borderRadius: "4px",
                  transition: "background-color 0.2s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#f9fafb";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "transparent";
                }}
              >
                <span
                  style={{
                    fontSize: "1.2rem",
                    flexShrink: "0",
                    color: "#3b82f6",
                  }}
                >
                  {activity.icon}
                </span>
                <div>
                  <span style={{ fontWeight: "500" }}>{activity.message}</span>
                  <span
                    style={{
                      color: "#6b7280",
                      fontSize: "0.75rem",
                      marginTop: "0.25rem",
                      display: "block",
                    }}
                  >
                    {activity.time}
                  </span>
                </div>
              </li>
            ))}
            {!paginatedActivities.length && (
              <li style={{ color: "#6b7280", fontSize: "0.875rem" }}>
                No activities to display.
              </li>
            )}
          </ul>
          <Paginator
            first={first}
            rows={rows}
            totalRecords={recentActivities.length}
            rowsPerPageOptions={[5, 10, 20]}
            onPageChange={onPageChange}
            style={{ marginTop: "1rem" }}
          />
        </Dialog>
      </div>

      {/* <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
        {[
          {
            title: "Project Status Breakdown",
            description: "Distribution of project statuses.",
            data: dashboardData.projectStatusBreakdown,
            colors: { Active: "#3b82f6", Inactive: "#ff9800", Other: "#888" },
          },
          {
            title: "User Role Distribution",
            description: "Breakdown of user roles.",
            data: dashboardData.userRoleDistribution,
            colors: { Admin: "#f44336", Manager: "#4caf50", User: "#2196f3" },
          },
        ].map((section, index) => (
          <div
            key={index}
            className="card"
            style={{
              background: "white",
              borderRadius: "12px",
              padding: "1rem",
              flex: "1",
              boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
              minWidth: "300px",
              transition: "transform 0.3s ease, box-shadow 0.3s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-4px)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "0 1px 4px rgba(0,0,0,0.06)";
            }}
          >
            <h3
              style={{
                fontSize: "1.25rem",
                fontWeight: "500",
                margin: "0 0 0.5rem 0",
                color: "#1f2937",
              }}
            >
              {section.title}
            </h3>
            <p
              style={{
                margin: "0 0 1rem 0",
                color: "#6b7280",
                fontSize: "0.875rem",
              }}
            >
              {section.description}
            </p>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.5rem",
              }}
            >
              {Object.entries(section.data).map(([key, count]) => {
                const maxCount = Math.max(...Object.values(section.data));
                const width = maxCount ? (count / maxCount) * 100 : 0;
                return (
                  <div
                    key={key}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                    }}
                  >
                    <span
                      style={{
                        width: "100px",
                        color: "#6b7280",
                        fontSize: "0.875rem",
                      }}
                    >
                      {key}
                    </span>
                    <div
                      style={{
                        flex: "1",
                        background: "#e0e0e0",
                        borderRadius: "4px",
                        height: "20px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${width}%`,
                          background: section.colors[key] || "#888",
                          height: "100%",
                          transition: "width 0.5s ease-in-out",
                        }}
                      />
                    </div>
                    <span
                      style={{
                        width: "40px",
                        textAlign: "right",
                        fontSize: "0.875rem",
                      }}
                    >
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div> */}
    </div>
  );
};

export default Dashboard;