// components/LabeledInputField.jsx
import React from "react";
import { InputText } from "primereact/inputtext";

const LabeledInputField = ({
  id,
  label,
  value,
  onChange,
  placeholder = "",
  error = "",
  required = false,
  className = "",
  disabled = false, // ✅ Add disabled prop
}) => {
  return (
    <div className="input-group">
      <label htmlFor={id} className="label-text">
        {label} {required && <span className="required-asterisk">*</span>}
      </label>
      <InputText
        id={id}
        className={`${className} ${error ? "invalid-input" : ""}`}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled} // ✅ Apply to InputText
      />
      {error && <small className="error-text">{error}</small>}
    </div>
  );
};

export default LabeledInputField;
