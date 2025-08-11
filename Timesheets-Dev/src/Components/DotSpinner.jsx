// src/Components/DotSpinner.jsx
import React from "react";
import "./DotSpinner.css"; // Import the CSS file for styling

const DotSpinner = () => {
  return (
    <div className="dot-spinner">
      {[...Array(8)].map((_, index) => (
        <div key={index} className="dot-spinner__dot"></div>
      ))}
    </div>
  );
};

export default DotSpinner;
