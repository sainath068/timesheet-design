import React from "react";
import "./LoadingSpinner.css";

export default function LoadingSpinner({ size, color = "#2196F3" }) {
  return (
    <div className="spinner-containers">
      <div
        className="spinners"
        style={{ width: size, height: size, borderTopColor: color }}
      />
    </div>
  );
}
