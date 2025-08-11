import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../../Services/Api_Services";
import "./styles1.css";
import "../../styles/global.css";
import image from "../../assets/Images/Infer_logo.svg";
import LabeledInputField from "../../Components/InputFiled";
import PasswordFieldToggle from "../../Components/passwordField";
import ActionButton from "../../Components/button";
import { useDispatch } from "react-redux";
import { logout, setAuthDetails } from "../../redux/slices/authSlice";
import { useContext } from "react";
import { TokenContext } from "../../Services/TokenContext";

export default function SignIn1() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [isButtonEnabled, setIsButtonEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const { setAccessToken, resetCountdown } = useContext(TokenContext);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    const isValidEmail = email.trim() !== ""; // Only check if email/username is not empty
    const isValidPassword = password.trim() !== "";
    setIsButtonEnabled(isValidEmail && isValidPassword);
    if (!isValidEmail && !isValidPassword) {
    setLoginError(""); // Clear loginError when both fields are empty
  }
  }, [email, password]);

  useEffect(() => {
    dispatch(logout());
  }, [dispatch]);

  const handleEmailChange = (e) => {
    const value = e.target.value;
    setEmail(value);
    setEmailError(value.trim() ? "" : "Email or username is required.");
  };
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Enter") {
        if (email && password) {
          handleLogin(e);
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [email, password]); // dependencies to rebind if email/password changes

  const handlePasswordChange = (e) => {
    const value = e.target.value;
    setPassword(value);
    setPasswordError(value ? "" : "Password is required.");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    let valid = true;

    if (!email) {
      setEmailError("Email or username is required.");
      valid = false;
    }

    if (!password) {
      setPasswordError("Password is required.");
      valid = false;
    }

    if (!valid) return;

    setIsLoading(true);

    try {
      const data = await login(email, password);

      setAccessToken(data.accessToken);
      resetCountdown();
      dispatch(
        setAuthDetails({
          fullname: data.fullName,
          email: data.email,
          userId: data.userID,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken || "",
          role: data.role,
          privileges: data.privileges,
          moduleAccess: data.moduleAccess,
          profilePicture: data.profilePictureURL || "",
          lastLogin : data.lastLogin || "",
        })
      );

      navigate(`/dashboard/${data.userID}`);
    } catch (error) {
      setLoginError("Invalid credentials. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="main-container">
      <div className="inner-container">
        <div className="card-box">
          <div
            className="login-card"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleLogin(e);
              }
            }}
          >
            <div className="signin-logo-wrapper">
              <img src={image} alt="Company Logo" className="signin-logo" />
            </div>
            {/* <div className="signin-header">
              <h2 className="signin-title">Sign in</h2>
            </div> */}

            <LabeledInputField
              id="email"
              label="Email or username"
              placeholder="Enter email or username"
              value={email}
              onChange={handleEmailChange}
              error={emailError}
              required
              className="email-input-field"
            />

            <PasswordFieldToggle
              id="password"
              label="Your password"
              value={password}
              onChange={handlePasswordChange}
              error={passwordError}
              required
              className="password-input-field"
            />

            {loginError && <p className="sign-error-text">{loginError}</p>}

            <ActionButton
              label="Log in"
              onClick={handleLogin}
              disabled={!isButtonEnabled || isLoading}
              isLoading={isLoading}
            />

            <div className="terms-text">
              <span>By continuing, you agree to the </span>
              <a
                href="/terms-of-use"
                className="text-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                Terms of Use
              </a>
              <span> and </span>
              <a
                href="/privacy-policy"
                className="text-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                Privacy Policy
              </a>
            </div>

            <div className="forgot-password-link">
              <span
                className="text-link"
                onClick={() => navigate("/forgot-password")}
                style={{ cursor: "pointer" }}
              >
                Forgot your password?
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
