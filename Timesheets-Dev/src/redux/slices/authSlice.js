import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  fullname: "",
  email: "",
  userId: "",
  accessToken: "",
  refreshToken: "",
  role: "",
  privileges: [],
  moduleAccess: {},
  profilePicture: "", // Added to store profile picture URL
  isLoggedIn: false,
  lastLogin : "",
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setAuthDetails: (state, action) => {
      const {
        fullname,
        email,
        userId,
        accessToken,
        refreshToken,
        role,
        privileges,
        moduleAccess,
        profilePicture, // Added to handle profile picture
        isLoggedIn,
        lastLogin,
      } = action.payload;
      // Update only the fields that are provided in the payload
      if (fullname !== undefined) state.fullname = fullname;
      if (email !== undefined) state.email = email;
      if (userId !== undefined) state.userId = userId;
      if (accessToken !== undefined) state.accessToken = accessToken;
      if (refreshToken !== undefined) state.refreshToken = refreshToken;
      if (role !== undefined) state.role = role;
      if (privileges !== undefined) state.privileges = privileges;
      if (moduleAccess !== undefined) state.moduleAccess = moduleAccess;
      if (profilePicture !== undefined) state.profilePicture = profilePicture; // Update profile picture
      if (isLoggedIn !== undefined) {
        state.isLoggedIn = isLoggedIn;
      } else if (accessToken) {
        state.isLoggedIn = true;
      }
      if(lastLogin !== undefined) state.lastLogin = lastLogin;
    },
    logout: (state) => {
      Object.assign(state, initialState); // Reset all
    },
  },
});

export const { setAuthDetails, logout } = authSlice.actions;
export default authSlice.reducer;