import { configureStore, combineReducers } from "@reduxjs/toolkit";
import { persistReducer, persistStore } from "redux-persist";
import storage from "redux-persist/lib/storage"; // uses localStorage

import authReducer from "./slices/authSlice";
import getApprovalReducer from './slices/getApprovalSlice'

// 🔐 persist config only for auth
const authPersistConfig = {
  key: "auth",
  storage,
};

// 🧩 Combine reducers if needed later
const rootReducer = combineReducers({
  auth: persistReducer(authPersistConfig, authReducer), // only auth is persisted
  // getApproval: getApprovalReducer,
}); 

// 🎯 Create store with middleware fix
const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false, // required for redux-persist
    }),
});

export const persistor = persistStore(store);
export default store;
