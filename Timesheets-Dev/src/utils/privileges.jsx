// src/utils/privileges.js

export const privilegeGroups = [
  {
    name: "User Privileges",
    permissions: [
      { id: "001", name: "Create Employee", code: "CREATE_EMPLOYEE" },
      { id: "002", name: "Create User", code: "CREATE_USER" },
      { id: "003", name: "Promote Employee", code: "PROMOTE_EMPLOYEE" },
      { id: "004", name: "Delete User", code: "DELETE_USER" },
      { id: "005", name: "View Employees", code: "VIEW_EMPLOYEES" },
      { id: "006", name: "Edit Own Profile", code: "EDIT_OWN_PROFILE" },
      { id: "007", name: "Create or Update Entries", code: "CREATE_OR_UPDATE_ENTRIES" }, // Note: This conflicts with 033, consider renaming or clarifying.
      { id: "008", name: "View Entries", code: "VIEW_ENTRIES" },
      { id: "009", name: "Delete Entries", code: "DELETE_ENTRIES" }, // Note: This conflicts with 034, consider renaming or clarifying.
      { id: "010", name: "Raise Approval", code: "RAISE_APPROVAL" },
      { id: "011", name: "Cancel Approval", code: "CANCEL_APPROVAL" },
      { id: "012", name: "Dashboard View", code: "DASHBOARD_VIEW" },
      { id: "013", name: "User Full Access", code: "USER_FULL_ACCESS" },
    ],
  },
  {
    name: "Client Privileges",
    permissions: [
      { id: "014", name: "Add Clients", code: "ADD_CLIENTS" },
      { id: "015", name: "View Clients", code: "VIEW_CLIENTS" },
      { id: "016", name: "Edit Clients", code: "EDIT_CLIENTS" },
      { id: "017", name: "Delete Clients", code: "DELETE_CLIENTS" },
      { id: "018", name: "Client Full Access", code: "CLIENT_FULL_ACCESS" },
    ],
  },
  {
    name: "Contact Privileges",
    permissions: [
      { id: "019", name: "Add/Edit Client Contacts", code: "ADD_EDIT_CLIENT_CONTACTS" },
      { id: "020", name: "View Client Contacts", code: "VIEW_CLIENT_CONTACTS" },
      { id: "021", name: "Delete Client Contacts", code: "DELETE_CLIENT_CONTACTS" },
      { id: "022", name: "Contact Full Access", code: "CONTACT_FULL_ACCESS" },
    ],
  },
  {
    name: "Project Privileges",
    permissions: [
      { id: "023", name: "Add Projects", code: "ADD_PROJECTS" },
      { id: "024", name: "View Projects", code: "VIEW_PROJECTS" },
      { id: "025", name: "Edit Projects", code: "EDIT_PROJECTS" },
      { id: "026", name: "Delete Projects", code: "DELETE_PROJECTS" },
      { id: "027", name: "Project Full Access", code: "PROJECT_FULL_ACCESS" },
    ],
  },
  {
    name: "Assignment Privileges",
    permissions: [
      { id: "028", name: "Assign Users to Project", code: "ASSIGN_USERS_TO_PROJECT" },
      { id: "029", name: "Update Project Assignments", code: "UPDATE_PROJECT_ASSIGNMENTS" },
      { id: "030", name: "View Project Assignments", code: "VIEW_PROJECT_ASSIGNMENTS" },
      { id: "031", name: "Delete Project Assignments", code: "DELETE_PROJECT_ASSIGNMENTS" },
      { id: "032", name: "Assignment Full Access", code: "ASSIGNMENT_FULL_ACCESS" },
    ],
  },
  {
    name: "Time Entry Privileges",
    permissions: [
      { id: "033", name: "Create or Update Entries", code: "CREATE_OR_UPDATE_ENTRIES" }, // Renamed to avoid id conflict with 007
      { id: "034", name: "Delete Entries", code: "DELETE_ENTRIES" }, // Renamed to avoid id conflict with 009
      { id: "035", name: "View Time Summary", code: "VIEW_TIME_SUMMARY" },
      { id: "036", name: "View Filter Data", code: "VIEW_FILTER_DATA" },
      { id: "037", name: "Time Entry Full Access", code: "TIME_ENTRY_FULL_ACCESS" },
    ],
  },
  {
    name: "Task Privileges",
    permissions: [
      { id: "038", name: "Create Task", code: "CREATE_TASK" },
      { id: "039", name: "Update Task", code: "UPDATE_TASK" },
      { id: "040", name: "Delete Task", code: "DELETE_TASK" },
      { id: "041", name: "View Task", code: "VIEW_TASK" },
      { id: "042", name: "Task Full Access", code: "TASK_FULL_ACCESS" },
    ],
  },
];

export const getAllPermissionIds = () => {
  const allIds = [];
  privilegeGroups.forEach((group) => {
    group.permissions.forEach((permission) => {
      if (!allIds.includes(permission.id)) {
        allIds.push(permission.id);
      }
    });
  });
  return allIds;
};

export const rolePermissions = {
  Admin: getAllPermissionIds(),
  Manager: [
    "005", "006", "007", "008", "009", "010", "011", "012", // User Privileges
    "014", "015", "016", // Client Privileges
    "019", "020", // Contact Privileges
    "023", "024", "025", // Project Privileges
    "027", // Project Full Access (Consider if this implies all individual project perms)
    "032", // Assignment Full Access (Consider if this implies all individual assignment perms)
    "037", // Time Entry Full Access (Consider if this implies all individual time entry perms)
    "039", "040", "041", // Task Privileges (Update, Delete, View)
  ],
  User: [
    "006", "007", "008", "009", "010", "011", "012", // User Privileges (Edit Own Profile, Create/Update/View/Delete Entries, Raise/Cancel Approval, Dashboard)
    "024", "030", // Project (View), Assignment (View)
    "038", "039", "041", // Task (Create, Update, View)
    "033", "034", "035", // Time Entry (Create/Update, Delete, View Summary)
  ],
};

// Map permission IDs to their codes for easier lookup
export const permissionIdToCodeMap = privilegeGroups.reduce((acc, group) => {
  group.permissions.forEach(perm => {
    acc[perm.id] = perm.code;
  });
  return acc;
}, {});

// Map permission codes to their IDs
export const permissionCodeToIdMap = privilegeGroups.reduce((acc, group) => {
  group.permissions.forEach(perm => {
    acc[perm.code] = perm.id;
  });
  return acc;
}, {});

// Utility function to check if a user has a specific permission code
export const hasPermission = (userPermissions, permissionCode) => {
  if (!userPermissions || !Array.isArray(userPermissions)) {
    return false;
  }
  // Convert permission code to ID if needed, or directly check if the code is present
  const permissionId = permissionCodeToIdMap[permissionCode];
  return userPermissions.includes(permissionId);
};