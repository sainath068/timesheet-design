import React, {
  createContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import api from "./api";
import { useSelector, useDispatch } from "react-redux";
import { setAuthDetails } from "../redux/slices/authSlice";

export const TokenContext = createContext();

export const TokenProvider = ({ children }) => {
  const dispatch = useDispatch();
  const accessTokenFromRedux = useSelector((state) => state.auth.accessToken);
  const refreshTimeoutRef = useRef(null);

  const [accessToken, setAccessToken] = useState("");

  useEffect(() => {
    if (accessTokenFromRedux) {
      setAccessToken(accessTokenFromRedux);
    }
  }, [accessTokenFromRedux]);

  const resetCountdown = useCallback(() => {
    console.log("⏱️ Countdown manually reset");
  }, []);

  const decodeTokenExpiry = (token) => {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload.exp * 1000;
    } catch {
      return null;
    }
  };

  const clearRefreshTimeout = () => {
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }
  };

  useEffect(() => {
    clearRefreshTimeout();

    if (!accessToken) return;

    const expiryTime = decodeTokenExpiry(accessToken);
    if (!expiryTime) return;

    const now = Date.now();
    const refreshBefore = expiryTime - 90_000;
    const delay = refreshBefore - now;

    if (delay <= 0) {
      console.warn("Token expired or too close to expiry");
      return;
    }
    refreshTimeoutRef.current = setTimeout(async () => {
      try {

        const res = await api.post("/Users_public_routes", {

          action: "refresh-token",
        });

        const data = res.data;

        // Dispatch only the accessToken to Redux
        dispatch(
          setAuthDetails({
            accessToken: data.accessToken,
          })
        );

        setAccessToken(data.accessToken);
      } catch (err) {
        console.error("❌ Refresh failed:", err.response?.data || err.message);
      }
    }, delay);

    return clearRefreshTimeout;
  }, [accessToken, dispatch]);

  return (
    <TokenContext.Provider value={{ setAccessToken, resetCountdown }}>
      {children}
    </TokenContext.Provider>
  );
};