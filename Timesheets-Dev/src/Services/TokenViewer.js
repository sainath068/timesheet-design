import React, { useContext } from "react";
import { TokenContext } from "./TokenContext";

const TokenViewer = () => {
  const { accessToken, countdown } = useContext(TokenContext);
  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;

  return (
    <div>
      <h4>Access Token (truncated):</h4>
      <pre>{accessToken?.slice(0, 50) + "..."}</pre>
      <p style={{ color: countdown < 30 ? "red" : "green" }}>
        Refresh in: {minutes}:{seconds.toString().padStart(2, "0")}
      </p>
    </div>
  );
};

export default TokenViewer;
