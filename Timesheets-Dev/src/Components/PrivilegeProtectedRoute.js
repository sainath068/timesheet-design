import React from "react";
import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

const PrivilegeProtectedRoute = ({ allowedPrivileges, children }) => {
  const privileges = useSelector((state) => state.auth.privileges || []);
  const moduleAccess = useSelector((state) => state.auth.moduleAccess || {});
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const userId = useSelector((state) => state.auth.userId);
  

  const hasAccess = moduleAccess["10"] === "enabled" || allowedPrivileges.some((p) => privileges.includes(p));
 
  if (!isLoggedIn) {
    return <Navigate to="/" replace />;
  }

  if (!userId) {
    return <Navigate to="/" replace />;
  }

  if (!hasAccess) {
    return <Navigate to={`/landing/${userId}`} replace />;
  }

  return children;
};

export default PrivilegeProtectedRoute;
