// import React from "react";
// import { Card } from "primereact/card";
// import { Button } from "primereact/button";
// import "primereact/resources/themes/saga-blue/theme.css";
// import "primereact/resources/primereact.min.css";
// import "primeicons/primeicons.css";
// import { useNavigate } from "react-router-dom";
// import { useSelector } from "react-redux";
// import "./LandingPage.css"; // Assuming you have a CSS file for styles
// const LandingPage = () => {
//   const navigate = useNavigate();
//   const { userId } = useSelector((state) => state.auth);
//   return (
//     <div
//       className="dashboard-container"
//       style={{
//         padding: "0.75rem",
//         display: "flex",
//         flexDirection: "column",
//         gap: "1rem",
//         height: "100%",
//         background: "#f8f9fa",
//       }}
//     >
//       {/* Header */}
//       <div>
//         <h1 style={{ fontSize: "1.5rem", fontWeight: "bold", margin: "0" }}>
//           Dashboard
//         </h1>
//         <p style={{ margin: "0", color: "#555" }}>
//           Welcome back! Here's an overview of your TimeWise Tracker.
//         </p>
//       </div>

//       {/* Summary Cards */}
//       <div className="summary-cards">
//         <div
//           className="card"
//           style={{
//             background: "white",
//             borderRadius: "12px",
//             padding: "1rem",
//             flex: "1",
//             boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
//           }}
//         >
//           <div
//             className="card-header"
//             style={{
//               display: "flex",
//               justifyContent: "space-between",
//               fontWeight: "500",
//               color: "#555",
//               marginBottom: "0.5rem",
//             }}
//           >
//             <span>Hours Logged (Week)</span>
//             <span className="green" style={{ color: "green" }}>
//               +5%
//             </span>
//           </div>
//           <p style={{ fontSize: "1.5rem", fontWeight: "bold", margin: "0" }}>
//             32h 15m
//           </p>
//         </div>
//         <div
//           className="card"
//           style={{
//             background: "white",
//             borderRadius: "12px",
//             padding: "1rem",
//             flex: "1",
//             boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
//           }}
//         >
//           <div
//             className="card-header"
//             style={{
//               display: "flex",
//               justifyContent: "space-between",
//               fontWeight: "500",
//               color: "#555",
//               marginBottom: "0.5rem",
//             }}
//           >
//             <span>Active Projects</span>
//             <span className="blue" style={{ color: "#3b82f6" }}>
//               +1
//             </span>
//           </div>
//           <p style={{ fontSize: "1.5rem", fontWeight: "bold", margin: "0" }}>
//             12
//           </p>
//         </div>
//         <div
//           className="card"
//           style={{
//             background: "white",
//             borderRadius: "12px",
//             padding: "1rem",
//             flex: "1",
//             boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
//           }}
//         >
//           <div
//             className="card-header"
//             style={{
//               display: "flex",
//               justifyContent: "space-between",
//               fontWeight: "500",
//               color: "#555",
//               marginBottom: "0.5rem",
//             }}
//           >
//             <span>Tasks Completed (Week)</span>
//             <span className="green" style={{ color: "green" }}>
//               +10%
//             </span>
//           </div>
//           <p style={{ fontSize: "1.5rem", fontWeight: "bold", margin: "0" }}>
//             27
//           </p>
//         </div>
//         <div
//           className="card"
//           style={{
//             background: "white",
//             borderRadius: "12px",
//             padding: "1rem",
//             flex: "1",
//             boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
//           }}
//         >
//           <div
//             className="card-header"
//             style={{
//               display: "flex",
//               justifyContent: "space-between",
//               fontWeight: "500",
//               color: "#555",
//               marginBottom: "0.5rem",
//             }}
//           >
//             <span>Pending Approvals</span>
//             <span className="orange" style={{ color: "orange" }}>
//               New
//             </span>
//           </div>
//           <p style={{ fontSize: "1.5rem", fontWeight: "bold", margin: "0" }}>
//             3
//           </p>
//         </div>
//       </div>

//       {/* Quick Actions and Recent Activity */}
//       <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
//         {/* Quick Actions */}
//         <div
//           className="card"
//           style={{
//             background: "white",
//             borderRadius: "12px",
//             padding: "1rem",
//             flex: "1",
//             boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
//             minWidth: "300px",
//           }}
//         >
//           <h3
//             style={{
//               fontSize: "1.25rem",
//               fontWeight: "500",
//               margin: "0 0 0.5rem 0",
//             }}
//           >
//             Quick Actions
//           </h3>
//           <p style={{ margin: "0 0 1rem 0", color: "#555" }}>
//             Get started with common tasks.
//           </p>
//           <div
//             style={{
//               display: "grid",
//               gap: "1rem",
//               gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
//             }}
//           >
//             <div
//               style={{
//                 display: "flex",
//                 flexDirection: "column",
//                 alignItems: "center",
//                 padding: "0.5rem",
//                 border: "1px solid #e0e0e0",
//                 borderRadius: "8px",
//                 backgroundColor: "#fff",
//                 transition: "box-shadow 0.2s",
//               }}
//               onMouseEnter={(e) =>
//                 (e.currentTarget.style.boxShadow =
//                   "0 4px 8px rgba(0, 0, 0, 0.1)")
//               }
//               onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
//             >
//               <Button
//                 label="Log Time"
//                 icon="pi pi-clock"
//                 className="p-button-outlined p-button-sm"
//                 style={{
//                   borderRadius: "6px",
//                   width: "100%",
//                   border: "none",
//                   textAlign: "start",
//                 }}
//                 onClick={() => navigate(`/track/${userId}`)}
//               />
//               <p
//                 style={{
//                   fontSize: "0.875rem",
//                   color: "#666",
//                   textAlign: "center",
//                   marginLeft: "2rem",
//                 }}
//               >
//                 Quickly add a new time entry
//               </p>
//             </div>

//             <div
//               style={{
//                 display: "flex",
//                 flexDirection: "column",
//                 alignItems: "center",
//                 padding: "0.5rem",
//                 border: "1px solid #e0e0e0",
//                 borderRadius: "8px",
//                 backgroundColor: "#fff",
//                 transition: "box-shadow 0.2s",
//               }}
//               onMouseEnter={(e) =>
//                 (e.currentTarget.style.boxShadow =
//                   "0 4px 8px rgba(0, 0, 0, 0.1)")
//               }
//               onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
//             >
//               <Button
//                 label="View My Tasks"
//                 icon="pi pi-list"
//                 className="p-button-outlined p-button-sm"
//                 style={{
//                   borderRadius: "6px",
//                   width: "100%",
//                   border: "none",
//                   textAlign: "start",
//                 }}
//               />
//               <p
//                 style={{
//                   fontSize: "0.875rem",
//                   color: "#666",
//                   marginLeft: "2rem",
//                 }}
//               >
//                 See tasks assigned to you
//               </p>
//             </div>

//             <div
//               style={{
//                 display: "flex",
//                 flexDirection: "column",
//                 alignItems: "center",
//                 padding: "0.5rem",
//                 border: "1px solid #e0e0e0",
//                 borderRadius: "8px",
//                 backgroundColor: "#fff",
//                 transition: "box-shadow 0.2s",
//               }}
//               onMouseEnter={(e) =>
//                 (e.currentTarget.style.boxShadow =
//                   "0 4px 8px rgba(0, 0, 0, 0.1)")
//               }
//               onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
//             >
//               <Button
//                 label="Projects"
//                 icon="pi pi-folder"
//                 className="p-button-outlined p-button-sm"
//                 style={{
//                   borderRadius: "6px",
//                   width: "100%",
//                   border: "none",
//                   textAlign: "start",
//                 }}
//               />
//               <p
//                 style={{
//                   fontSize: "0.875rem",
//                   color: "#666",
//                 }}
//               >
//                 View projects
//               </p>
//             </div>

//             <div
//               style={{
//                 display: "flex",
//                 flexDirection: "column",
//                 alignItems: "center",
//                 padding: "0.5rem",
//                 border: "1px solid #e0e0e0",
//                 borderRadius: "8px",
//                 backgroundColor: "#fff",
//                 transition: "box-shadow 0.2s",
//               }}
//               onMouseEnter={(e) =>
//                 (e.currentTarget.style.boxShadow =
//                   "0 4px 8px rgba(0, 0, 0, 0.1)")
//               }
//               onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
//             >
//               <Button
//                 label="Generate Report"
//                 icon="pi pi-file"
//                 className="p-button-outlined p-button-sm"
//                 style={{
//                   borderRadius: "6px",
//                   width: "100%",
//                   border: "none",
//                   textAlign: "start",
//                 }}
//               />
//               <p
//                 style={{
//                   fontSize: "0.875rem",
//                   color: "#666",
//                   marginLeft: "2rem",
//                 }}
//               >
//                 View project and time reports
//               </p>
//             </div>
//           </div>
//         </div>

//         {/* Recent Activity */}
//         <div
//           className="recent-activity"
//           style={{
//             background: "white",
//             borderRadius: "12px",
//             padding: "1rem",
//             flex: "1",
//             boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
//             minWidth: "300px",
//           }}
//         >
//           <h3
//             style={{
//               fontSize: "1.25rem",
//               fontWeight: "500",
//               margin: "0 0 0.5rem 0",
//             }}
//           >
//             Recent Activity
//           </h3>
//           <p style={{ margin: "0 0 1rem 0", color: "#555" }}>
//             Latest updates and activities.
//           </p>
//           <ul style={{ listStyle: "none", padding: "0", margin: "0" }}>
//             <li
//               style={{
//                 display: "flex",
//                 alignItems: "flex-start",
//                 gap: "0.75rem",
//                 marginBottom: "1rem",
//                 fontSize: "0.875rem",
//               }}
//             >
//               <span style={{ fontSize: "1.2rem", flexShrink: "0" }}>👤</span>
//               <div>
//                 Alice logged 4h on 'UI Design'
//                 <span
//                   style={{
//                     color: "#888",
//                     fontSize: "0.75rem",
//                     marginTop: "0.25rem",
//                     display: "block",
//                   }}
//                 >
//                   2m ago
//                 </span>
//               </div>
//             </li>
//             <li
//               style={{
//                 display: "flex",
//                 alignItems: "flex-start",
//                 gap: "0.75rem",
//                 marginBottom: "1rem",
//                 fontSize: "0.875rem",
//               }}
//             >
//               <span style={{ fontSize: "1.2rem", flexShrink: "0" }}>👤</span>
//               <div>
//                 Bob completed task 'API Integration'
//                 <span
//                   style={{
//                     color: "#888",
//                     fontSize: "0.75rem",
//                     marginTop: "0.25rem",
//                     display: "block",
//                   }}
//                 >
//                   15m ago
//                 </span>
//               </div>
//             </li>
//             <li
//               style={{
//                 display: "flex",
//                 alignItems: "flex-start",
//                 gap: "0.75rem",
//                 marginBottom: "1rem",
//                 fontSize: "0.875rem",
//               }}
//             >
//               <span style={{ fontSize: "1.2rem", flexShrink: "0" }}>👤</span>
//               <div>
//                 Carol created new project 'Mobile App v2'
//                 <span
//                   style={{
//                     color: "#888",
//                     fontSize: "0.75rem",
//                     marginTop: "0.25rem",
//                     display: "block",
//                   }}
//                 >
//                   1h ago
//                 </span>
//               </div>
//             </li>
//           </ul>
//           <div style={{ textAlign: "center" }}>
//             <Button
//               label="View All Activity"
//               className="p-button-text p-button-sm"
//               style={{
//                 color: "#3b82f6",
//                 borderRadius: "6px",
//                 border: "1px solid",
//               }}
//             />
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default LandingPage;
