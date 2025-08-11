// // components/ActionButton.jsx
// import React from "react";
// import { Button } from "primereact/button";

// const ActionButton = ({
//   label = "Submit",
//   onClick,
//   disabled = false,
//   className = "",
//   type = "button",
//   buttonWidth,
// }) => {
//   return (
//     <div className="button-group" >
//       <Button
//         type={type}
//         label={label}
//         onClick={onClick}
//         disabled={disabled}
//         style={{width:buttonWidth&&"max-content"}}
//         className={`custom-button ${disabled ? "" : "enabled-button" } ${className}`}
//       />
//     </div>
//   );
// };

// export default ActionButton;

import React from "react";
import { Button } from "primereact/button";
import LoadingSpinner from "./LoadingSpinner"; // Import the LoadingSpinner component

const ActionButton = ({
  label = "Submit",
  onClick,
  disabled = false,
  className = "",
  type = "button",
  buttonWidth,
  icon = "",
  size = "",
  isLoading = false, // New prop to control loading state
}) => {
  return (
    <div className="button-group">
      <Button
        type={type}
        onClick={onClick}
        icon={icon}
        size={size}
        disabled={disabled || isLoading} // Disable button during loading
        style={{
          width: buttonWidth && "max-content",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          borderRadius: "6px",
          fontWeight: "600",
          gap: "5px",
        }}
        className={`custom-button ${
          disabled || isLoading ? "" : "enabled-button"
        } ${className}`}
      >
        {isLoading ? <LoadingSpinner size="25px" /> : label}{" "}
        {/* Show spinner when loading */}
      </Button>
    </div>
  );
};

export default ActionButton;
