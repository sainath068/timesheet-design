import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { changePasswordAPI } from "../../Services/Api_Services";
import { jwtDecode } from "jwt-decode";
import ActionButton from "../../Components/button";
import "../../pages/SignIn/styles1.css";
import image from "../../assets/Images/Infer_logo.svg";
import LabeledInputField from "../../Components/InputFiled";
import PasswordFieldToggle from "../../Components/passwordField";
import { Toast } from "primereact/toast";
import { useRef } from "react";

export default function SetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [purpose, setPurpose] = useState(""); // NEW: store purpose ("setup" or "reset")
  const [tokenExpired, setTokenExpired] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [passwordErrors, setPasswordErrors] = useState([]);
  const [isPasswordValid, setIsPasswordValid] = useState(false);
  const [doPasswordsMatch, setDoPasswordsMatch] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const toast = useRef(null);

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const token = searchParams.get("token");
    setToken(token);

    if (token) {
      try {
        const decoded = jwtDecode(token);
        const { email, exp, purpose } = decoded;
        const currentTime = Math.floor(Date.now() / 1000);

        if (exp < currentTime) {
          setTokenExpired(true);
        } else {
          setEmail(email);
          setPurpose(purpose); // NEW: Save purpose from token
        }
      } catch (err) {
        console.error("Invalid token", err);
        setTokenExpired(true);
      }
    } else {
      setTokenExpired(true);
    }
  }, [location.search]);

  useEffect(() => {
    const errors = [];
    if (password.length < 8) errors.push("At least 8 characters required.");
    if (!/[A-Z]/.test(password)) errors.push("One uppercase letter required.");
    if (!/[a-z]/.test(password)) errors.push("One lowercase letter required.");
    if (!/[0-9]/.test(password)) errors.push("One number required.");
    if (!/[!@#$%^&*(),.?\":{}|<>]/.test(password))
      errors.push("One special character required.");

    setPasswordErrors(errors);
    setIsPasswordValid(errors.length === 0);
    setDoPasswordsMatch(password === confirmPassword && confirmPassword !== "");
  }, [password, confirmPassword]);
useEffect(() => {
  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      if (doPasswordsMatch && isPasswordValid) {
        handleChangePassword();  // ✅ corrected function call
      }
    }
  };

  document.addEventListener("keydown", handleKeyPress);
  return () => {
    document.removeEventListener("keydown", handleKeyPress);
  };
}, [isPasswordValid, doPasswordsMatch, password, confirmPassword]);

  const handleChangePassword = async () => {
    if (!isPasswordValid) {
      setError("Password does not meet requirements.");
    } else if (!doPasswordsMatch) {
      setError("Passwords do not match.");
    } else {
      setError("");
      setIsLoading(true);

      try {
        await changePasswordAPI(token, password, purpose);

        toast.current?.show({
          severity: "success",
          summary: "Success",
          detail: "Password changed successfully!",
          life: 3000,
        });

        setTimeout(() => {
          setIsLoading(false);
          navigate("/");
        }, 3000);
      } catch (err) {
        console.error(err);
        toast.current?.show({
          severity: "error",
          summary: "Error",
          detail: "Failed to change password. Please try again.",
          life: 3000,
        });
      } finally {
        setIsLoading(false); // Stop loading in both success/failure
      }
    }
  };

  if (tokenExpired) {
    return (
      <div className="main-container">
        <div className="inner-container">
          <div className="card-box">
            <div className="login-card">
              <div className="signin-header">
                <h2 className="signin-title">Link Expired</h2>
              </div>
              <div className="token-error">
                <p className="error-text1">
                  Your reset/setup link has expired. Please request a new one.
                </p>
              </div>
              <div className="button-center">
                <ActionButton
                  label="Back to Login"
                  onClick={() => navigate("/")}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
              {/* {isLoading && <LoadingSpinner />} */}

              <LabeledInputField
                id="email"
                label="Email"
                value={email}
                disabled
                className="disable-color"
              />

              <PasswordFieldToggle
                id="password"
                label="New Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                errors={passwordErrors}
                required
                placeholder="Enter new password"
                invalid={password && !isPasswordValid}
                style={{width:"100%"}}
              />

              <PasswordFieldToggle
                id="confirmPassword"
                label="Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                errors={doPasswordsMatch ? [] : ["Passwords do not match."]}
                required
                placeholder="Confirm password"
                invalid={confirmPassword && !doPasswordsMatch}
                                style={{width:"100%"}}

              />

              {error && <small className="error-textsp">{error}</small>}

              <ActionButton
                label="Change Password"
                onClick={handleChangePassword}
                disabled={!(isPasswordValid && doPasswordsMatch)}
                isLoading={isLoading} // Pass the loading state to ActionButton
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
