import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Toast } from "primereact/toast";
import "../../pages/SignIn/styles1.css";
import image from "../../assets/Images/Infer_logo.svg";
import LabeledInputField from "../../Components/InputFiled";
import ActionButton from "../../Components/button";
import { forgotPasswordRequestAPI } from "../../Services/Api_Services"; // Import the API function

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [isButtonEnabled, setIsButtonEnabled] = useState(false);
  const navigate = useNavigate();
  const toast = useRef(null); // Toast ref
  const [isLoading, setIsLoading] = useState(false);

  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleEmailChange = (e) => {
    const value = e.target.value;
    setEmail(value);
    setEmailError(value.trim() ? "" : "Email or username is required.");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setEmailError("Enter a valid email address or username");
      return;
    }

    try {
      // Show loading spinner
      setIsLoading(true);

      // Call the forgotPasswordRequestAPI function
      const response = await forgotPasswordRequestAPI(email);

      // Show success toast message
      toast.current?.show({
        severity: "success",
        summary: "Reset Link Sent",
        detail: `A reset link has been sent to ${email}`,
        life: 3000,
      });

      // Navigate to Sign In page after success
      setTimeout(() => {
        navigate("/"); // Navigate to the Sign In page
      }, 3000);
    } catch (error) {
      // Show error toast message
      toast.current?.show({
        severity: "error",
        summary: "Error",
        detail: error.message || "Something went wrong.",
        life: 3000,
      });

      // Directly navigate to Sign In page after error (with a slight delay)
      setTimeout(() => {
        navigate("/"); // Navigate to the Sign In page
      }, 3000); // A short delay to ensure the toast is visible
    } finally {
      // Hide loading spinner
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if(email.length>0){

      setIsButtonEnabled(true);
    }
  }, [email]);
useEffect(() => {
  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      if(email) {
        handleSubmit(e);
      }
    }
  };

  document.addEventListener("keydown", handleKeyDown);

  return () => {
    document.removeEventListener("keydown", handleKeyDown);
  };
}, [email]);
  return (
    <>
      <Toast ref={toast} />
      <div className="main-container">
        <div className="inner-container">
          

          <div className="card-box">
            <div className="login-card">
              <div className="signin-logo-wrapper">
            <img src={image} alt="Company Logo" className="signin-logo" />
          </div>

              <LabeledInputField
                id="email"
                label="Email or Username"
                placeholder="Enter your email or username"
                value={email}
                onChange={handleEmailChange}
                error={emailError}
                required
                className="email-input-field"
              />

              <ActionButton
                label="Send Reset Link"
                onClick={handleSubmit}
                disabled={!isButtonEnabled || isLoading} // Disable the button during loading
                isLoading={isLoading} // Pass the loading state to ActionButton
              />

              <div className="terms-text">
                <span>Remembered your password? </span>
                <span
                  className="text-link"
                  onClick={() => navigate("/")}
                  style={{ cursor: "pointer" }}
                >
                  Back to Sign In
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
