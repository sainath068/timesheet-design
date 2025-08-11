// components/PasswordFieldToggle.jsx
import React, { useState } from "react";
import { InputText } from "primereact/inputtext";
const PasswordFieldToggle = ({
  id = "password",
  label = "Password",
  value,
  onChange,
placeholder = "Enter your password",
  error = "", // For single error (e.g. "Passwords do not match")
  errors = [], // For multiple validation errors (e.g. min length, special char)
  isValid = true, // For styling input red if invalid
  required = false,
  className = "",
}) => {
  const [showPassword, setShowPassword] = useState(false);

  const hasErrors = !isValid || error || (value && errors.length > 0);

  return (
    <div className="input-group" style={{ position: "relative" }}>
      <label htmlFor={id} className="label-text">
        {label} {required && <span className="required-asterisk">*</span>}
      </label>
      <InputText
        id={id}
        type={showPassword ? "text" : "password"}
       className={`${className} ${hasErrors? "invalid-input" : ""}`}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
      />
      <i
        className={`pi ${
          showPassword ? "pi-eye" : "pi-eye-slash"
        } toggle-password-icon`}
        onClick={() => setShowPassword((prev) => !prev)}
        title={showPassword ? "Hide password" : "Show password"}
        style={{
          position: "absolute",
          right: "10px",
          top: "38px",
          cursor: "pointer",
        }}
      />

      {/* Single error */}
      {error && <small className="error-text">{error}</small>}

      {/* Multiple errors */}
      {value && errors.length > 0 && (
        <ul className="error-textsp">
          {errors.map((err, idx) => (
            <li key={idx}>{err}</li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default PasswordFieldToggle;
