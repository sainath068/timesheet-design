"use client"

import { useEffect, useRef, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"
import { logout } from "../../redux/slices/authSlice"
import AppBar from "@mui/material/AppBar"
import Toolbar from "@mui/material/Toolbar"
import Typography from "@mui/material/Typography"
import IconButton from "@mui/material/IconButton"
import MenuIcon from "@mui/icons-material/Menu"
import Avatar from "@mui/material/Avatar"
import ActionButton from "../button"
import "./Navbar.css"
import ProfileModal from "../../Components/modal/Profile/ProfileModal"

export default function Navbar({ onSidebarToggle, onHeightChange, isCollapsed }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { fullname, profilePicture } = useSelector((state) => state.auth)
  const navRef = useRef()
  const [isProfileOpen, setProfileOpen] = useState(false)
  const [profilePic, setProfilePic] = useState(null)

  useEffect(() => {
    if (profilePicture) {
      setProfilePic(`${profilePicture}?t=${new Date().getTime()}`)
    } else {
      setProfilePic(null)
    }
  }, [profilePicture])

  const handleLogout = () => {
    dispatch(logout())
    navigate("/")
  }

  useEffect(() => {
    if (!navRef.current || !onHeightChange) return

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const height = Math.round(entry.contentRect.height)
        onHeightChange(height)
      }
    })

    resizeObserver.observe(navRef.current)

    // Initial measurement
    const initialHeight = Math.round(navRef.current.getBoundingClientRect().height)
    onHeightChange(initialHeight)

    return () => {
      resizeObserver.disconnect()
    }
  }, [onHeightChange])

  return (
    <>
      <AppBar
        ref={navRef}
        position="fixed"
        elevation={0}
        sx={{
          backgroundColor: "#ffffff",
          color: "#1e293b",
          borderBottom: "1px solid #e2e8f0",
          boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
          // Add curved bottom-left corner where navbar meets sidebar
          
//           borderBottom: "none",
//           boxShadow: "none",
//           zIndex: 1201, // Higher than sidebar
//           width: "100%",
//           left: 0,
//           right: 0,
        }}
      >
        <Toolbar
          sx={{
            justifyContent: "space-between",
            padding: "12px 24px",
            minHeight: "64px !important",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <IconButton
              onClick={onSidebarToggle}
              sx={{
                color: "#64748b",
                padding: "8px",
                borderRadius: "6px",
                transition: "all 150ms cubic-bezier(0.4, 0, 0.2, 1)",
                "&:hover": {
                  backgroundColor: "#f1f5f9",
                  color: "#1e293b",
                },
              }}
            >
              <MenuIcon sx={{ fontSize: "20px" }} />
            </IconButton>
            <div style={{ display: "flex", alignItems: "center" }}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  fontSize: "1.5rem",
                  color: "#1e293b",
                  fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif",
                }}
              >
                TimeTracker
              </Typography>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <Typography sx={{ fontSize: "14px", fontWeight: "600" }}>{fullname || "User"}</Typography>
            <Avatar
              alt={fullname || "User"}
              src={profilePic}
              onClick={() => setProfileOpen(true)}
              sx={{
                width: 40,
                height: 40,
                boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
                border: "2px solid #ffffff",
                transition: "all 150ms cubic-bezier(0.4, 0, 0.2, 1)",
                cursor: "pointer",
                "&:hover": {
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  transform: "scale(1.05)",
                },
              }}
              onError={(e) => {
                console.error("Avatar Image Load Error:", e)
                setProfilePic(null)
              }}
            >
              {!profilePic && fullname?.[0]?.toUpperCase()}
            </Avatar>
            <ActionButton
              label="Log Out"
              onClick={handleLogout}
              buttonWidth={"max-content"}
              sx={{
                backgroundColor: "#2563eb",
                color: "#ffffff",
                fontWeight: 500,
                padding: "8px 16px",
                borderRadius: "6px",
                textTransform: "none",
                fontSize: "0.875rem",
                boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
                transition: "all 150ms cubic-bezier(0.4, 0, 0.2, 1)",
                "&:hover": {
                  backgroundColor: "#1d4ed8",
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                },
                "&:focus": {
                  outline: "none",
                  boxShadow: "0 0 0 3px rgba(59, 130, 246, 0.1)",
                },
              }}
            />
          </div>
        </Toolbar>
      </AppBar>
      <ProfileModal
        fullname = {fullname}
        open={isProfileOpen}
        onClose={() => setProfileOpen(false)}
        onImageUpdate={(img) => {
          setProfilePic(img)
        }}
      />
    </>
  )
}
