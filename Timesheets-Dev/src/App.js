import React,{useEffect} from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import SignIn1 from "./pages/SignIn/SignIn";
import SetPasswordPage from "./pages/SetPassword/SetPassword";
import ForgotPassword from "./pages/ForgotPassword/ForgotPassword";
import LandingPage from "./pages/LandingPage/LandingPage";
import DashboardLayout from "./pages/layout/DefaultLayout";
import Track from "./pages/Track/Track";
import Client from "./pages/Client/client";
import Detailed from "./pages/Reports/Detailed";
import Timesheets from "./pages/Reports/Timesheets";
import DashBoard from "./pages/Reports/Dashboard";
import ClientTabs from "./pages/Client/ClientTabs";
import Projects from "./pages/Projects/projects";
import ProjectTabs from "./pages/Projects/ProjectDetails/ProjectTabs";
import Users from "./pages/Users/users";
import Employee from "./pages/Employee/Employee";
import ContactTabs from "./pages/contacts/ContactTabs";
import { TokenProvider } from "./Services/TokenContext";
import Contacts from "./pages/contacts/contacts";
import Approvals from "./pages/Approvals/Approvals";
import PrivateRoute from "./Components/PrivateRoute";
import PrivilegeProtectedRoute from "./Components/PrivilegeProtectedRoute"; // Corrected import
import TermsOfUse from "./pages/Legal/TermsOfUse";
import PrivacyPolicy from "./pages/Legal/PrivacyPolicy";
import HelpPage from "./Components/Nav/Help";
import Lookups from "./pages/Lookup/Lookup";
import {refreshPrivileges} from "./Services/Api_Services"
import { setAuthDetails } from "./redux/slices/authSlice";
// PrimeReact styles
import "primereact/resources/themes/lara-light-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import "primeflex/primeflex.css";

// Module Privilege Codes for route protection
const MODULE_PRIV_CODES = {
  1: ["001", "002", "003", "004"],
  2: ["005", "006", "007", "008"],
  3: ["009", "010", "011", "012"],
  4: ["013", "014", "015", "016"],
  5: ["017", "018", "019", "020"],
  6: ["021", "022", "023", "024"],
  7: ["025", "026", "027", "028", "032"],
  8: ["029", "030", "031", "033"],
  9: ["032", "034", "035"],
  10: ["036"],
};

// Route configurations with associated privilege groups and required privileges
const routeConfigs = [
  // {
  //   path: "/dashboard/:userId",
  //   element: <DashBoard />,
  //   privilegeGroup: "7",
  //   requiredPrivileges: ["027"],
  // },
  {
    path: "/track/:userId",
    element: <Track />,
    privilegeGroup: "7",
    requiredPrivileges: ["025"],
  },
  {
    path: "/approvals/:userId",
    element: <Approvals />,
    privilegeGroup: "9",
    requiredPrivileges: ["035"],
  },
  {
    path: "/projects/:userId",
    element: <Projects />,
    privilegeGroup: "5",
    requiredPrivileges: ["018"],
  },
  {
    path: "/clients/:userId",
    element: <Client />,
    privilegeGroup: "3",
    requiredPrivileges: ["010"],
  },
  {
    path: "/contacts/:userId",
    element: <Contacts />,
    privilegeGroup: "4",
    requiredPrivileges: ["014"],
  },
  {
    path: "/employees/:userId",
    element: <Employee />,
    privilegeGroup: "1",
    requiredPrivileges: ["002"],
  },
  // {
  //   path: "/detailed/:userId",
  //   element: <Detailed />,
  //   privilegeGroup: "7",
  //   requiredPrivileges: ["027", "028"],
  // },
  {
    path: "/timesheets/:userId",
    element: <Timesheets />,
    privilegeGroup: "7",
    requiredPrivileges: ["028"],
  },
  {
    path: "/users/:userId",
    element: <Users />,
    privilegeGroup: "2",
    requiredPrivileges: ["005"],
  },
  {
    path: "/lookups/:userId",
    element: <Lookups />,
    // privilegeGroup: "10",
    // requiredPrivileges: ["005"],
  },
];

function App() {
  const moduleAccess = useSelector((state) => state.auth.moduleAccess || {});
  const privileges = useSelector((state) => state.auth.privileges || []);

  const dispatch=useDispatch()
const userID = useSelector((state) => state.auth.userId);
  const accessToken = useSelector((state) => state.auth.accessToken);
  const allowedRoutes = routeConfigs.filter(
    (route) =>
      moduleAccess["10"] === "enabled" ||
      (moduleAccess[route.privilegeGroup] === "enabled" &&
        route.requiredPrivileges.some((p) => privileges.includes(p)))
  );
  const role = useSelector((state) => state.auth.role);
  useEffect(() => {
    const fetchAndUpdatePrivileges = async () => {
      if (!userID || !accessToken) return;

      try {
        const res = await refreshPrivileges(accessToken, userID);
        const { role: newRole, privileges: newPrivileges, moduleAccess: newModuleAccess } = res?.data?.user || {};

        // --- Compare current with new ---
        const addedPrivileges = newPrivileges.filter(p => !privileges.includes(p));
        const removedPrivileges = privileges.filter(p => !newPrivileges.includes(p));
        const roleChanged = role !== newRole;
        const moduleChanged = Object.keys(newModuleAccess).some(
          (key) => newModuleAccess[key] !== moduleAccess[key]
        );
        const privilegesChanged = addedPrivileges.length > 0 || removedPrivileges.length > 0;

        // Dispatch only if anything changed
        if (roleChanged || moduleChanged || privilegesChanged) {
          dispatch(setAuthDetails({
            role: newRole,
            moduleAccess: newModuleAccess,
            privileges: newPrivileges,
          }));

          
          if (moduleChanged) {
            const changedModules = Object.keys(newModuleAccess).filter(
              (key) => newModuleAccess[key] !== moduleAccess[key]
            );
          }
        } else {
        }
      } catch (err) {
        console.error("❌ Failed to refresh privileges:", err);
      }
    };

    fetchAndUpdatePrivileges();
  }, [userID, accessToken, dispatch, role, privileges, moduleAccess]);

  return (
    <TokenProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<SignIn1 />} />
          <Route path="/set-password" element={<SetPasswordPage />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/terms-of-use" element={<TermsOfUse />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/help" element={<HelpPage />} />
          <Route
  element={
    <PrivateRoute>
      <DashboardLayout />
    </PrivateRoute>
  }
>
  <Route path="/landing/:userId" element={<LandingPage />} />
  <Route path="/dashboard/:userId" element={<DashBoard />} />  {/* Now unprivileged */}
  <Route path="/project/:projectId" element={<ProjectTabs />} />
  <Route path="/client-tabs/:clientID" element={<ClientTabs />} />
  <Route path="/contact-tabs/:customerId" element={<ContactTabs />} />
  {allowedRoutes.map((route) => (
    <Route
      key={route.path}
      path={route.path}
      element={
        <PrivilegeProtectedRoute allowedPrivileges={route.requiredPrivileges}>
          {route.element}
        </PrivilegeProtectedRoute>
      }
    />
  ))}
</Route>

          {/* Fallback route for unauthorized access */}
          <Route path="*" element={<SignIn1 />} />
        </Routes>
      </Router>
    </TokenProvider>
  );
}

export default App;
