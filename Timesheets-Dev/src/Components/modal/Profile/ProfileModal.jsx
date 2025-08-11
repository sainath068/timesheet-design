import React, { useState, useRef, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Avatar,
  Menu,
  MenuItem,
  IconButton,
  ListItemIcon,
  ListItemText,
  InputAdornment,
  Typography,
  Alert,
  CircularProgress,
  Box,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import PhotoLibrary from "@mui/icons-material/PhotoLibrary";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { useSelector, useDispatch } from "react-redux";
import { setAuthDetails } from "../../../redux/slices/authSlice"; // Adjust path as needed
import "./ProfileModal.css";
import { getUserProfile, updateUserProfile, changePassword } from "../../../Services/Api_Services";
import ReactCrop from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import html2canvas from "html2canvas";

export default function ProfileModal({fullname, open, onClose, onImageUpdate }) {
  // State for user profile data
 
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [initialFirstName, setInitialFirstName] = useState("");
  const [initialLastName, setInitialLastName] = useState("");
  const [isNameEdited, setIsNameEdited] = useState(false);
  const [profilePic, setProfilePic] = useState(null); // Preview URL or profilePictureURL
  const [profileImageFile, setProfileImageFile] = useState(null); // Actual file
  const[removeProfile,setRemoveProfile] = useState(false)

  // State for password change
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordData, setPasswordData] = useState({
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [showPasswords, setShowPasswords] = useState({
    new: false,
    confirm: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");

  // Loading state
  const [isLoading, setIsLoading] = useState(false);

  // Cropping state
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [srcImg, setSrcImg] = useState(null);
  const [crop, setCrop] = useState({
    unit: "%",
    width: 50,
    aspect: 1,
  });
  const [completedCrop, setCompletedCrop] = useState(null);
  const imgRef = useRef(null);

  // Menu and file input
  const [anchorEl, setAnchorEl] = useState(null);
  const galleryInputRef = useRef();

  // Redux hooks
  const dispatch = useDispatch();
  const { userId, accessToken, profilePicture } = useSelector((state) => state.auth);

  // Fetch user profile
  const fetchUserProfile = async () => {
    setIsLoading(true);
    try {
      const response = await getUserProfile(accessToken, { userID: userId });
      console.log("User Profile Response:", response.data);
      const user = response.data.user;
      setFirstName(user.firstName || "");
      setLastName(user.lastName || "");
      setInitialFirstName(user.firstName || "");
      setInitialLastName(user.lastName || "");
      setEmail(user.email || "");
      // Update Redux store with profile data
      dispatch(
        setAuthDetails({
          fullname: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
          email: user.email || "",
          userId: user.userID || userId,
          role: user.role || "",
          privileges: user.privileges || [],
          profilePicture: user.profilePictureURL || "",
        })
      );
      // Set local profilePic with cache-busting
      const profilePicUrl = user.profilePictureURL
        ? `${user.profilePictureURL}?t=${new Date().getTime()}`
        : null;
      setProfilePic(profilePicUrl);
      console.log("Profile Picture URL Set:", profilePicUrl);
    } catch (error) {
      console.error("Error fetching user profile:", error.message);
      setSubmitMessage("Failed to load profile data.");
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch user profile when modal opens
  useEffect(() => {
    if (open && userId && accessToken) {
      fetchUserProfile();
    }
  }, [open, userId, accessToken]);

  // Sync profilePic with Redux profilePicture
  useEffect(() => {
    setProfilePic(profilePicture ? `${profilePicture}?t=${new Date().getTime()}` : null);
  }, [profilePicture]);

  // Convert image file to Base64
  const convertToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = reader.result.split(",")[1];
        resolve(base64String);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  // Menu handlers
  const handleOpenMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
  };

  // Profile picture handlers
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const preview = URL.createObjectURL(file);
      setSrcImg(preview);
      setCropModalOpen(true); // Open cropping modal
      handleCloseMenu();
    }
  };

  const handleRemovePicture = () => {
    setRemoveProfile(true);
    setProfilePic(null);
    setProfileImageFile(null);
    onImageUpdate(null);
    setIsNameEdited(true);
    console.log("Profile Picture Removed");
    handleCloseMenu();
  };

  // Cropping handlers
  const getCroppedImg = async (image, crop) => {
    const canvas = document.createElement("canvas");
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    canvas.width = crop.width * scaleX;
    canvas.height = crop.height * scaleY;
    const ctx = canvas.getContext("2d");

    ctx.drawImage(
      image,
      crop.x * scaleX,
      crop.y * scaleY,
      crop.width * scaleX,
      crop.height * scaleY,
      0,
      0,
      crop.width * scaleX,
      crop.height * scaleY
    );

    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        const file = new File([blob], "cropped_profile.jpg", { type: "image/jpeg" });
        const previewUrl = URL.createObjectURL(file);
        resolve({ file, previewUrl });
      }, "image/jpeg");
    });
  };

  const handleCropComplete = async () => {
    if (completedCrop && imgRef.current) {
      try {
        const { file, previewUrl } = await getCroppedImg(imgRef.current, completedCrop);
        setProfilePic(previewUrl);
        setProfileImageFile(file);
        onImageUpdate(previewUrl);
        setIsNameEdited(true);
        setCropModalOpen(false);
        console.log("Cropped Image Set:", previewUrl);
      } catch (error) {
        console.error("Error cropping image:", error);
        setSubmitMessage("Failed to crop image.");
      }
    }
  };

  // Password form handlers
  const handleChangePassword = () => {
    setShowPasswordForm(true);
    setSubmitMessage("");
  };

  const handleInputChange = (setter, newValue, originalValue) => {
    setter(newValue);
    setIsNameEdited(
      newValue !== originalValue ||
      firstName !== initialFirstName ||
      lastName !== initialLastName ||
      !!profileImageFile ||
      (profilePic === null && initialFirstName !== "")
    );
  };

  const handleSaveName = async () => {
    setIsSubmitting(true);
    setSubmitMessage("");
    try {
      let profileImageBase64 = "";
      if (profileImageFile) {
        profileImageBase64 = await convertToBase64(profileImageFile);
      }
      


      const payload = {
        userID: userId,
        firstName: firstName,
        lastName: lastName,
        profileImageBase64: profileImageBase64 || "",
        removeProfilePicture: removeProfile ? true:false,
      };
      console.log("Update Profile Payload:", payload);

      await updateUserProfile(accessToken, payload);
      setInitialFirstName(firstName);
      setInitialLastName(lastName);
      setProfileImageFile(null);
      setIsNameEdited(false);
      await fetchUserProfile();
      setSubmitMessage("Profile updated successfully!");
      setTimeout(() => {
        setSubmitMessage("");
        onClose();
      }, 2000);

      setRemoveProfile(false);
    } catch (error) {
      console.error("Error updating profile:", error.message);
      setSubmitMessage(error.message || "Failed to update profile.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordInputChange = (field, value) => {
    const newPasswordData = { ...passwordData, [field]: value };
    setPasswordData(newPasswordData);

    const newErrors = { ...passwordErrors };
    const error = validatePasswordField(field, value, newPasswordData);
    if (error) {
      newErrors[field] = error;
    } else {
      delete newErrors[field];
    }

    if (field === "newPassword" && newPasswordData.confirmPassword) {
      const confirmError = validatePasswordField(
        "confirmPassword",
        newPasswordData.confirmPassword,
        newPasswordData
      );
      if (confirmError) newErrors.confirmPassword = confirmError;
      else delete newErrors.confirmPassword;
    }

    setPasswordErrors(newErrors);
  };

  const validatePasswordField = (field, value, currentPasswordData) => {
    let error = "";
    switch (field) {
      case "newPassword":
        if (!value.trim()) {
          error = "New password is required";
        } else if (value.length < 8) {
          error = "Password must be at least 8 characters long";
        } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(value)) {
          error = "Password must contain uppercase, lowercase, and number";
        }
        break;
      case "confirmPassword":
        if (!value.trim()) error = "Confirm your password";
        else if (currentPasswordData.newPassword !== value)
          error = "Passwords do not match";
        break;
      default:
        break;
    }
    return error;
  };

  const validateAllPasswords = () => {
    const errors = {};
    Object.keys(passwordData).forEach((field) => {
      const err = validatePasswordField(field, passwordData[field], passwordData);
      if (err) errors[field] = err;
    });
    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePasswordSubmit = async () => {
    if (!validateAllPasswords()) return;

    setIsSubmitting(true);
    setSubmitMessage("");

    try {
      const payload = {
        newPassword: passwordData.newPassword,
        userID: userId,
      };
      console.log("Change Password Payload:", payload);
      await changePassword(accessToken, payload);
      setSubmitMessage("Password updated successfully!");
      setTimeout(() => {
        setPasswordData({
          newPassword: "",
          confirmPassword: "",
        });
        setPasswordErrors({});
        setShowPasswordForm(false);
        setSubmitMessage("");
        onClose();
      }, 2000);
    } catch (error) {
      console.error("Error updating password:", error.message);
      setSubmitMessage(error.message || "Failed to update password.");
      setIsSubmitting(false);
    }
  };

  const handleCancelPasswordChange = () => {
    setShowPasswordForm(false);
    setPasswordData({
      newPassword: "",
      confirmPassword: "",
    });
    setPasswordErrors({});
    setSubmitMessage("");
  };

  const handleModalClose = () => {
    if (showPasswordForm) {
      handleCancelPasswordChange();
    }
    setFirstName(initialFirstName);
    setLastName(initialLastName);
    setProfilePic(profilePicture);
    setProfileImageFile(null);
    setIsNameEdited(false);
    setCropModalOpen(false);
    setSrcImg(null);
    setCompletedCrop(null);
    onClose();
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={handleModalClose}
        maxWidth="xs"
        fullWidth
        className="profile-modal"
      >
        <DialogTitle className="profile-modal__header">
          <span className="profile-modal__title">
            {showPasswordForm ? "Change Password" : "User Profile"}
          </span>
          <IconButton
            onClick={handleModalClose}
            className="profile-modal__close-btn"
            disabled={isLoading || isSubmitting}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent className="profile-modal__content">
          {isLoading ? (
            <Box
              display="flex"
              justifyContent="center"
              alignItems="center"
              minHeight="200px"
            >
              <CircularProgress />
              <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
                Loading profile...
              </Typography>
            </Box>
          ) : !showPasswordForm ? (
            <>
              <div className="profile-modal__avatar-section">
                <Avatar
                alt = {fullname || "User"}
                  src={profilePic}
                  className="profile-modal__avatar"
                  key={profilePic || "no-pic"}
                  onError={(e) => {
                    console.error("Avatar Image Load Error:", e);
                    setProfilePic(null);
                  }}
                >
                  {!profilePic && fullname?.[0]?.toUpperCase()}
                  </Avatar>
                <Button
                  variant="outlined"
                  onClick={handleOpenMenu}
                  className="profile-modal__manage-pic-btn"
                  disabled={isLoading || isSubmitting}
                >
                  Manage Picture
                </Button>

                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleImageSelect}
                  disabled={isLoading || isSubmitting}
                />

                <Menu
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={handleCloseMenu}
                >
                  <MenuItem
                    onClick={() => galleryInputRef.current.click()}
                    disabled={isLoading || isSubmitting}
                  >
                    <ListItemIcon>
                      <PhotoLibrary fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Upload From Files</ListItemText>
                  </MenuItem>
                  {profilePic && (
                    <MenuItem
                      onClick={handleRemovePicture}
                      disabled={isLoading || isSubmitting}
                    >
                      <ListItemIcon>
                        <CloseIcon fontSize="small" />
                      </ListItemIcon>
                      <ListItemText>Remove Picture</ListItemText>
                    </MenuItem>
                  )}
                </Menu>
              </div>

              <div className="profile-modal__form-field">
                <Typography variant="body2" className="profile-modal__field-label">
                  First Name
                </Typography>
                <TextField
                  value={firstName}
                  onChange={(e) =>
                    handleInputChange(setFirstName, e.target.value, initialFirstName)
                  }
                  fullWidth
                  placeholder="First Name"
                  className="profile-modal__input"
                  disabled={isLoading || isSubmitting}
                />
              </div>

              <div className="profile-modal__form-field">
                <Typography variant="body2" className="profile-modal__field-label">
                  Last Name
                </Typography>
                <TextField
                  value={lastName}
                  onChange={(e) =>
                    handleInputChange(setLastName, e.target.value, initialLastName)
                  }
                  fullWidth
                  placeholder="Last Name"
                  className="profile-modal__input"
                  disabled={isLoading || isSubmitting}
                />
              </div>

              <div className="profile-modal__form-field">
                <Typography variant="body2" className="profile-modal__field-label">
                  Email
                </Typography>
                <TextField
                  value={email}
                  fullWidth
                  placeholder="Email"
                  InputProps={{ readOnly: true }}
                  className="profile-modal__input"
                  disabled={isLoading || isSubmitting}
                />
              </div>
            </>
          ) : (
            <>
              {submitMessage && (
                <Alert
                  severity={
                    submitMessage.includes("successfully") ? "success" : "error"
                  }
                  className="profile-modal__alert"
                >
                  {submitMessage}
                </Alert>
              )}
              {/* <Typography
                variant="body2"
                className="profile-modal__password-instruction"
              >
                Please choose a new password Liquibase
              </Typography> */}

              {["newPassword", "confirmPassword"].map((field) => (
                <div className="profile-modal__form-field" key={field}>
                  <Typography
                    variant="body2"
                    className="profile-modal__field-label"
                  >
                    {field === "newPassword" ? "New Password" : "Confirm New Password"}
                  </Typography>
                  <TextField
                    type={showPasswords[field] ? "text" : "password"}
                    value={passwordData[field]}
                    onChange={(e) => handlePasswordInputChange(field, e.target.value)}
                    error={!!passwordErrors[field]}
                    helperText={passwordErrors[field]}
                    fullWidth
                    placeholder={`Enter ${field.replace(/([A-Z])/g, " $1")}`}
                    className="profile-modal__input"
                    disabled={isLoading || isSubmitting}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() =>
                              setShowPasswords((prev) => ({
                                ...prev,
                                [field]: !prev[field],
                              }))
                            }
                            edge="end"
                            className="profile-modal__visibility-btn"
                            disabled={isLoading || isSubmitting}
                          >
                            {showPasswords[field] ? <Visibility /> : <VisibilityOff />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                </div>
              ))}
            </>
          )}
        </DialogContent>

        <DialogActions className="profile-modal__actions">
          {!showPasswordForm ? (
            <>
              <Button
                variant="contained"
                color="primary"
                onClick={handleChangePassword}
                className="profile-modal__change-password-btn"
                disabled={isNameEdited || isLoading || isSubmitting}
              >
                Change Password
              </Button>
              <Button
                variant="contained"
                color="primary"
                onClick={handleSaveName}
                className="profile-modal__submit-btn"
                disabled={!isNameEdited || isLoading || isSubmitting||(firstName.trim() === "" && lastName.trim() === "")}
              >
                {isSubmitting ? "Saving..." : "Save"}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outlined"
                onClick={handleCancelPasswordChange}
                disabled={isLoading || isSubmitting}
                className="profile-modal__cancel-btn"
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                color="primary"
                onClick={handlePasswordSubmit}
                disabled={isLoading || isSubmitting}
                className="profile-modal__submit-btn"
              >
                {isSubmitting ? "Updating..." : "Update Password"}
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>

      {/* Cropping Modal */}
      <Dialog
        open={cropModalOpen}
        onClose={() => setCropModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Crop Profile Picture</DialogTitle>
        <DialogContent>
          {srcImg && (
            <ReactCrop
              src={srcImg}
              crop={crop}
              onChange={(newCrop) => setCrop(newCrop)}
              onComplete={(c) => setCompletedCrop(c)}
              aspect={1}
              circularCrop
            >
              <img ref={imgRef} src={srcImg} alt="Profile crop" style={{ maxWidth: "100%" }} />
            </ReactCrop>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setCropModalOpen(false)}
            variant="outlined"
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCropComplete}
            variant="contained"
            color="primary"
            disabled={!completedCrop || isSubmitting}
          >
            {isSubmitting ? "Cropping..." : "Crop & Set"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}