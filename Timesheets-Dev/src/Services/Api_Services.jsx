// API Services
// Version: 1.0.2
// Updated: May 24, 2025
// Author: Varun Tatireddy
// Description: Handles public API calls and client-related operations.
// --------------------------------------------

import api from "./api";

// ------------------------------
// Sign In API
// ------------------------------
export const login = async (identifier, password) => {
  try {
    const response = await api.post(
      "/user_routes",
      {
        action: "signin",
        identifier,
        password,
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );

    return response.data;
  } catch (error) {
    console.error("Login Error:", error?.response?.data || error.message);
    throw new Error(error?.response?.data?.error || "Login failed");
  }
};

// ------------------------------
// Sign Out API
// ------------------------------
export const logout = async () => {
  try {
    const response = await api.post(
      "/Users_public_routes",
      {
        action: "signout",
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error("Logout Error:", error?.response?.data || error.message);
    throw new Error(error?.response?.data?.error || "Logout failed");
  }
};

// ------------------------------
// Refresh Token API
// ------------------------------
export const refreshToken = async () => {
  try {
    const response = await api.post(
      "/Users_public_routes",
      {
        action: "refresh-token",
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data.accessToken;
  } catch (error) {
    console.error(
      "Refresh Token Error:",
      error?.response?.data || error.message
    );
    throw new Error("Token refresh failed");
  }
};

// ------------------------------
// Forgot Password Request API
// ------------------------------
export const forgotPasswordRequestAPI = async (identifier) => {
  try {
    const response = await api.post(
      "/user_routes",
      {
        action: "forgot-password-request",
        identifier,
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Forgot Password Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Forgot password request failed"
    );
  }
};

// ------------------------------
// Forgot Password Reset API
// ------------------------------
export const changePasswordAPI = async (token, newPassword, purpose) => {
  try {
    const action =
      purpose === "reset" ? "forgot-password-reset" : "set-password-from-token";

    const response = await api.post(
      "/user_routes",
      {
        action, // dynamic based on purpose
        token,
        newPassword,
      },
      {
        withCredentials: true, // important for session cookies
      }
    );

    return response.data;
  } catch (error) {
    console.error(
      "Reset Password Error:",
      error?.response?.data || error.message
    );
    throw new Error(error?.response?.data?.error || "Password reset failed");
  }
};

// ------------------------------
// Dashboard API
// ------------------------------

export const getDashboardData = async (accessToken, startDate, endDate) => {
  try {
    const response = await api.get(
      "/dashboard",
      {
        params: {
          startDate,
          endDate,
        },
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      },
      {
        withCredentials: true, // Enable CORS credentials
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Dashboard Data Fetch Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to fetch dashboard data"
    );
  }
};
// ------------------------------
// Get User Profile API
// ------------------------------
export const getUserProfile = async (accessToken,params) => {
  try {
    const response = await api.get("/user_login",{
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      params: params, // Pass any additional parameters if needed
    }, {
      withCredentials: true, // ← 🔥 this is critical for CORS to succeed
    });
    return response;
  } catch (error) {
    console.error(
      "Get User Profile Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to fetch user profile"
    );
  }
}

// ------------------------------
// Update User Profile API
// ------------------------------
export const updateUserProfile = async (accessToken, payload) => {
  try {
    const response = await api.put("/user_login", payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      withCredentials: true,
    });
    return response;
  } catch (error) {
    console.error(
      "Update User Profile Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to update user profile"
    );
  }
};
// ------------------------------
// Change password API
// ------------------------------
export const changePassword = async (accessToken, payload) => {
  try {
    const response = await api.put("/update-password", payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      withCredentials: true,
    });
    return response;
  } catch (error) {
    console.error(
      "Change Password Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to change password"
    );
  }
};
// ------------------------------
// Get Client Table API
// ------------------------------
export const getClientTable = async (accessToken) => {
  try {
    const response = await api.get(
      "/client_table",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Client Table Fetch Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to fetch client data"
    );
  }
};
// ------------------------------
// Get Client Table API
// ------------------------------
export const getClients = async (accessToken, view) => {
  try {
    const response = await api.get(
      "/client_table",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        params: {
          view: view, // Default to 'all' if no view is specified
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Client Table Fetch Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to fetch client data"
    );
  }
};

// ------------------------------
// Create Client API
// ------------------------------
export const createClient = async (accessToken, clientData) => {
  try {
    const response = await api.post(
      "/client_table",
      {
        action: "create",
        companyName: clientData.name,
        email: clientData.email,
        website: clientData.website,
        phone: clientData.phone,
        category: clientData.category,
        address: {
          street1: clientData.street1,
          street2: clientData.street2,
          city: clientData.city,
          state: clientData.state,
          country: clientData.country,
          zipCode: clientData.zip,
        },
        status: clientData.status,
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Create Client Error:",
      error?.response?.data || error.message
    );
    // Throw the full error object to preserve error and fields
    throw error.response?.data
      ? new Error(JSON.stringify(error.response.data))
      : new Error("Failed to create client");
  }
};

// ------------------------------
// Update Client API
// ------------------------------
export const updateClient = async (accessToken, clientData) => {
  try {
    const response = await api.put(
      "/client_table",
      {
        clientID: clientData.clientID,
        companyName: clientData.name,
        email: clientData.email,
        website: clientData.website,
        phone: clientData.phone,
        category: clientData.category,
        address: {
          street1: clientData.street1,
          street2: clientData.street2,
          city: clientData.city,
          state: clientData.state,
          country: clientData.country,
          zipCode: clientData.zip,
        },
        status: clientData.status,
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Update Client Error:",
      error?.response?.data || error.message
    );
    throw new Error(error?.response?.data?.error || "Failed to update client");
  }
};

// ------------------------------
// Delete Client API
// ------------------------------
export const deleteClient = async (accessToken, clientID) => {
  try {
    const response = await api.delete(
      "/client_table",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        data: {
          action: "delete",
          clientIDs: clientID,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Delete Client Error:",
      error?.response?.data || error.message
    );
    throw new Error(error?.response?.data?.error || "Failed to delete client");
  }
};

// ------------------------------
// Get Projects Table API
// ------------------------------
export const getProjectsTable = async (accessToken) => {
  try {
    const response = await api.get(
      "/projects_table",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Projects Table Fetch Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to fetch projects data"
    );
  }
};

// ------------------------------
// Create Project API
// ------------------------------
export const createProject = async (accessToken, projectData) => {
  try {
    const response = await api.post(
      "/projects_table",
      {
        action: "create",
        projectName: projectData.projectName,
        clientID: projectData.clientID,
        contactID: projectData.contactID,
        startDate: projectData.startDate,
        endDate: projectData.endDate,
        status: projectData.status,
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Create Project Error:",
      error?.response?.data || error.message
    );
    throw new Error(error?.response?.data?.error || "Failed to create project");
  }
};

// ------------------------------
// Update Project API
// ------------------------------
export const updateProject = async (accessToken, projectData) => {
  try {
    const response = await api.put(
      "/projects_table",
      {
        projectID: projectData.projectID,
        projectName: projectData.projectName,
        clientID: projectData.clientID,
        contactID: projectData.contactID,
        startDate: projectData.startDate,
        endDate: projectData.endDate,
        status: projectData.status,
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Update Project Error:",
      error?.response?.data || error.message
    );
    throw new Error(error?.response?.data?.error || "Failed to update project");
  }
};

// ------------------------------
// Delete Project API
// ------------------------------
export const deleteProject = async (accessToken, projectIDs) => {
  try {
    const response = await api.delete(
      "/projects_table",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        data: {
          action: "delete",
          projectIDs: Array.isArray(projectIDs) ? projectIDs : [projectIDs],
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Delete Project Error:",
      error?.response?.data || error.message
    );
    throw new Error(error?.response?.data?.error || "Failed to delete project");
  }
};

// ------------------------------
// Get Project Tasks by ID API
// ------------------------------
export const getProjectTasksByID = async (accessToken, projectID) => {
  console.log("calleddd");
  try {
    const response = await api.get(
      "/tasks",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        params: {
          projectID: projectID,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Get Project Tasks Error:",
      error?.response?.data || error.message
    );
    // throw new Error(
    //   error?.response?.data?.error || "Failed to fetch project tasks"
    // );
    throw error;
  }
};

// ------------------------------
// Create Project Task API
// ------------------------------
export const createProjectTask = async (accessToken, taskData) => {
  try {
    const response = await api.post(
      "/tasks",
      {
        taskName: taskData.taskName,
        projectID: taskData.projectID,
        assignedTo: taskData.userID || taskData.assignedTo,
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response;
  } catch (error) {
    console.error(
      "Create Project Task Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to create project task"
    );
  }
};
//-------------------------------
//Get Project Members by ID API
//-------------------------------
export const fetchUsersInProject = async (accessToken, projectId) => {
  try {
    const response = await api.get(
      `/project_assignment?projectID=${projectId}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.log("error in members api", error);
    console.error(
      "Fetch Users In Project Error:",
      error?.response?.data || error.message
    );
    throw error;
  }
};
//-------------------------------
//Update Project Task API
//-------------------------------
export const updateProjectTask = async (accessToken, taskID, taskData) => {
  try {
    const response = await api.put(
      `/tasks`,
      {
        taskName: taskData.taskName,
        assignedTo: taskData.assignedTo,
        status: taskData.status,
        taskIDs: [taskID],
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Update Project Task Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to update project task"
    );
  }
};
//-------------------------------
//Delete Project Task API
//-------------------------------
export const deleteProjectTasks = async (accessToken, taskIDs) => {
  try {
    const response = await api.delete(
      "/tasks",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        data: {
          taskIDs: taskIDs,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Delete Project Tasks Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to delete project tasks"
    );
  }
};
// ------------------------------
// Add Project Member API
// ------------------------------
export const addProjectMember = async (accessToken, payload) => {
  try {
    const response = await api.post(
      "/project_assignment",
      payload, // Expecting { projectID, userID, role }
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Add Project Member Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to add project member"
    );
  }
};

// ------------------------------
// Update Project Member API
// ------------------------------
export const updateProjectMember = async (
  accessToken,
  assignmentId,
  payload
) => {
  try {
    const response = await api.put(
      "/project_assignment",
      {
        assignmentID: assignmentId,
        status: payload.status,
        role: payload.role,
        userID: payload.userID, // Assuming payload contains userID
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Update Project Member Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to update project member"
    );
  }
};

// ------------------------------
// Delete Project Member API
// ------------------------------
export const deleteProjectMember = async (accessToken, assignmentIds) => {
  try {
    const response = await api.delete(
      "/project_assignment",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        data: {
          assignmentIDs: Array.isArray(assignmentIds)
            ? assignmentIds
            : [assignmentIds],
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Delete Project Member Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to delete project member"
    );
  }
};

// ------------------------------
// Get Contacts Table API
// ------------------------------
export const getContacts = async (accessToken) => {
  try {
    const response = await api.get(
      "/contacts",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Get Contacts Error:",
      error?.response?.data || error.message
    );
    throw new Error(error?.response?.data?.error || "Failed to get contacts");
  }
};

// ------------------------------
// Get Contact by ID API
// ------------------------------
export const getContactByID = async (accessToken, clientId) => {
  try {
    const response = await api.get(
      "/contacts",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        params: {
          clientID: clientId,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Get Contacts Error:",
      error?.response?.data || error.message
    );
    throw new Error(error?.response?.data?.error || "Failed to get contacts");
  }
};

//-------------------------------
// Get Contact Projects
//-------------------------------
export const getContactProjects = async (accessToken, contactID) => {
  try {
    const response = await api.get(
      "/contacts",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        params: {
          contactID: contactID,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response;
  } catch (error) {
    console.error(
      "Get Contacts Error:",
      error?.response?.data || error.message
    );
    throw new Error(error?.response?.data?.error || "Failed to get contacts");
  }
};

//--------------------------------
//Get Client Projects
//--------------------------------
export const getClientProjects = async (accessToken, clientID) => {
  try {
    const response = await api.get(
      "/client_table",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        params: {
          clientID: clientID,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response;
  } catch (error) {
    console.error(
      "Get Contacts Error:",
      error?.response?.data || error.message
    );
    throw new Error(error?.response?.data?.error || "Failed to get contacts");
  }
};


// ------------------------------
// Create Contact API
// ------------------------------
export const createContact = async (accessToken, contactData) => {
  try {
    const response = await api.post(
      "/contacts",
      {
        action: "create",
        ...contactData,
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Create Contact Error:",
      error?.response?.data || error.message
    );
    throw new Error(error?.response?.data?.error || "Failed to create contact");
  }
};

// ------------------------------
// Update Contact API
// ------------------------------
export const updateContact = async (accessToken, contactID, updateData) => {
  try {
    const response = await api.put(
      "/contacts",
      {
        action: "update",
        contactID,
        ...updateData,
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Update Contact Error:",
      error?.response?.data || error.message
    );
    throw new Error(error?.response?.data?.error || "Failed to update contact");
  }
};

// ------------------------------
// Delete Contact API
// ------------------------------
export const deleteContacts = async (contactIDs, accessToken) => {
  try {
    const response = await api.delete(
      "/contacts",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        data: {
          action: "delete",
          contactIDs: Array.isArray(contactIDs) ? contactIDs : [contactIDs],
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Delete Contact Error:",
      error?.response?.data || error.message
    );
    throw new Error(error?.response?.data?.error || "Failed to delete contact");
  }
};

// };

// ------------------------------
// Get Employees
// ------------------------------
export const getEmployees = async (accessToken) => {
  try {
    const response = await api.get(
      "/user_login",
      {
        params: { view: "employees" },
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Get Employees Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to fetch employees"
    );
  }
};

// ------------------------------
// Create Employee
// ------------------------------
export const createEmployee = async (accessToken, employeeData) => {
  try {
    const response = await api.post(
      "/user_login",
      {
        action: "create-employee",
        ...employeeData,
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        withCredentials: true,
      }
    );

    return response.data;
  } catch (error) {
    console.error(
      "Create Employee Error:",
      error?.response?.data || error.message
    );
    
    // 🔥 THROW the actual error object instead of string
    throw error.response?.data || { error: "Failed to create client" };
  }
};


// ------------------------------
// Delete Employee/User
// ------------------------------
export const deleteUserOrEmployee = async (accessToken, userIDs, source) => {
  try {
    const response = await api.delete(
      "/user_login",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        data: {
          userIDs: Array.isArray(userIDs) ? userIDs : [userIDs],
          source: source,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Delete User/Employee Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to delete user or employee"
    );
  }
};

// ------------------------------
// Get Users
// ------------------------------
export const getUsers = async (accessToken) => {
  try {
    const response = await api.get(
      "/user_login",
      {
        params: { view: "users" },
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error("Get Users Error:", error?.response?.data || error.message);
    throw new Error(error?.response?.data?.error || "Failed to fetch Users");
  }
};
// ------------------------------
// Get Unassigned Employees
// ------------------------------
export const getUnassignedEmployees = async (accessToken) => {
  try {
    const response = await api.get(
      "/user_login",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Get Unassigned Employees Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to fetch unassigned employees"
    );
  }
};
// ------------------------------
// Employee to User
// ------------------------------
export const promoteEmployee = async (accessToken, userData) => {
  try {
    const response = await api.post(
      "/user_login",
      {
        action: "promote-employee",
        ...userData,
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );

    return response.data;
  } catch (error) {
    const errData = error?.response?.data;
    console.error(
      "Promote Employee Error:",
      error?.response?.data || error.message
    );
    if (errData?.fields && typeof errData.fields === "object") {
      throw errData.fields;
    }
    throw new Error(errData?.error || "Failed to promote employee to user");
  }
};

// ------------------------------
// Update User/Employee
// ------------------------------
export const updateUserOrEmployee = async (accessToken, data) => {
  try {
    const response = await api.put(
      "/user_login",
      data,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    const errorData = error?.response?.data;
    if (errorData?.fields && typeof errorData.fields === "object") {
      throw errorData.fields; // Throw fields directly if they exist
    }
    // console.error(
    //   "Update User/Employee Error:",
    //   error?.response?.data || error.message
    // );
    throw new Error(errorData?.error || "Failed to update user or employee");
  }
};

// ------------------------------
// Get users for projcect assignment
// ------------------------------

export const getProjectAssignmentUsers = async (accessToken, projectId) => {
  try {
    const response = await api.get("/project_assignment", {
      params: {
        projectID: projectId,
        action: "unassigned",
      },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      credentials: "include", // This replaces `withCredentials: true` in fetch
      withCredentials: true, // Critical for CORS
    });

    return response.data;
  } catch (error) {
    console.error(
      "Error fetching project assignment users:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to fetch project assignment users"
    );
  }
};

//------------------------------
//Get Users in track
//------------------------------

// ------------------------------
// Get TimeEntries Data
// ------------------------------
export const getTimeEntries = async (accessToken, params) => {
  console.log("getTimeEntries called with params:", params);
  try {
    const response = await api.get(
      "/timeentries",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },

        params: params,
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Get Time Entries Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to fetch time entries"
    );
  }
};

export const getApprovals = async (accessToken, params) => {
  try {
    const response = await api.get(
      "/approvals",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        params: params,
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );

    return response;
  } catch (error) {
    console.error(
      "Get Time Entries Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to fetch time entries"
    );
  }
};

export const approveOrRejectTimeEntry = async (accessToken, payload) => {
  try {
    const response = await api.post("/approvals", payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      withCredentials: true,
    });
    return response;
  } catch (error) {
    console.error(
      "Approve/Reject Time Entry Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to process time entry action"
    );
  }
};

// ------------------------------
// Create Time Entry
// ------------------------------
export const createOrUpdateEntry = async (accessToken, payload) => {
  console.log("createOrUpdateEntry called with payload:", payload);
  try {
    const response = await api.post(
      "/timeentries",
      payload,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Create/Update Time Entry Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to create or update time entry"
    );
  }
};
// ------------------------------
// Raise Time Entry
// ------------------------------
// src/Services/Api_Services.js

export const raiseTimeEntries = async (accessToken, payload) => {
  try {
    const response = await api.post(
      "/approvals",
      payload,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // Required for CORS
      }
    );
    return response ;
  } catch (error) {
    console.error(
      "Raise Time Entries Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to raise time entries"
    );
  }
};
//Hi
export const getTimeSummary = async (accessToken, payload) => {
  try {
    const {
      action = "getTimeSummary",
      startDate,
      endDate,
      filters = {},
    } = payload;
    const queryParams = new URLSearchParams({
      action,
      startDate,
      endDate,
      ...filters, // Spread all filters (e.g., userID, clientID, projectID, task, includePending)
    }).toString();

    const response = await api.get(
      `/timeentries?${queryParams}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      {
        withCredentials: true, // ← 🔥 this is critical for CORS to succeed
      }
    );

    return response.data;
  } catch (error) {
    console.error(
      "Get Time Summary Error:",
      error?.response?.data || error.message
    );
    throw new Error(
      error?.response?.data?.error || "Failed to fetch time summary"
    );
  }
};

// ------------------------------
// Get Lookup Tables API
// ------------------------------
export const getLookupTables = async (accessToken, params) => {
  try {
    const response = await api.get(
      "/lookup",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        params: params, // Pass the params directly
      }
    );
    return response;
  } catch (error) {
    console.error("Get Lookup Tables Error:", error?.response?.data || error.message);
    throw new Error(
      error?.response?.data?.error || "Failed to fetch lookup tables"
    );
  }
};

// ------------------------------
//create Lookup
// ------------------------------
export const submitLookupEntry = async (accessToken, payload) => {
  try {
    const response = await api.post("/lookup", payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response;
  } catch (error) {
    console.error("Submit Lookup Entry Error:", error?.response?.data || error.message);
    throw new Error(
      error?.response?.data?.error || "Failed to submit lookup entry"
    );
  }
};

// ------------------------------
//UPDATE Lookup
// ------------------------------
// ✅ Corrected Update Service
export const updateLookupEntry = async (accessToken, payload) => {
  try {
    const response = await api.put(`/lookup`, payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response;
  } catch (error) {
    console.error("Update Lookup Entry Error:", error?.response?.data || error.message);
    throw new Error(
      error?.response?.data?.error || "Failed to update lookup entry"
    );
  }
};

// ------------------------------
//Delete Lookup
// ------------------------------
export const deleteLookupEntry = async (accessToken, payload) => {
  try {
    const response = await api.delete(`/lookup`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      data: payload, // <-- Axios allows this for DELETE
    });
    return response;
  } catch (error) {
    console.error("Delete Lookup Entry Error:", error?.response?.data || error.message);
    throw new Error(
      error?.response?.data?.error || "Failed to delete lookup entry"
    );
  }
};

//---------------------------------
//Privileges refresh
//---------------------------------
export const refreshPrivileges = async (accessToken,userID)=>{
try{
  const response =await api.get("/user_login",{
    headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    params:{
      userID:userID
    },
  })
  return response
}
catch(error){
  console.error("Failed to fetch privileges")
  throw new Error(
      error?.response?.data?.error || "Failed to delete lookup entry"
    );
}
}

//----------------------------------
//Get Project Task assignment
//----------------------------------
export const getProjectTaskAssignments = async (accessToken,projectID,view)=>{
try{
  const response =await api.get("/tasks",{
    headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    params:{
      projectID:projectID,
      view:view
    },
  })
  return response
}
catch(error){
  console.error("Failed to fetch privileges")
  throw new Error(
      error?.response?.data?.error || "Failed to delete lookup entry"
    );
}
}

//----------------------------------
// Delete timeentries
//----------------------------------
export const deleteTimeEntries = async (accessToken, payload) => {
  try {
    const response = await api.delete("/timeentries", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      data: payload, // axios requires `data` field for DELETE body
    });

    return response;
  } catch (error) {
    console.error("Failed to delete time entries");
    throw new Error(
      error?.response?.data?.error || "Failed to delete time entries"
    );
  }
};



// // ------------------------------
// // Get projects specific to time entry
// // ------------------------------
// export const getProjectsForTimeEntry = async (accessToken) => {
//   try {
//     const response = await api.get("/projects_table", {
//       headers: {
//         Authorization: `Bearer ${accessToken}`,
//       },
//     });
//     return response.data;
//   } catch (error) {
//     console.error("Get Projects for Time Entry Error:", error?.response?.data || error.message);
//     throw new Error(error?.response?.data?.error || "Failed to fetch projects for time entry");
//   }
// };
