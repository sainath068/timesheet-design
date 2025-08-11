// --------------------------------------------
// Axios Instance Configuration
// Version: 1.0.0
// Updated: May 14, 2025
// Author: Varun Tatireddy
// Description: Configures Axios with baseURL, credentials, and headers for secure API communication
// --------------------------------------------

import axios from "axios";

const api = axios.create({
  baseURL: "https://8vts5bnw97.execute-api.ap-south-1.amazonaws.com/dev",
  withCredentials: true, // Send HttpOnly cookies
  headers: {
    "Content-Type": "application/json",
  },
});

export default api; 
