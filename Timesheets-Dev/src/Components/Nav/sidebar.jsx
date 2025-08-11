"use client"

import React, { useState, useRef, useEffect, useMemo } from "react"
import { Box, Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Collapse } from "@mui/material"
import { useLocation, useNavigate } from "react-router-dom"
import {
  ExpandLess,
  ExpandMore,
  Dashboard as DashboardIcon,
  AccessTime as AccessTimeIcon,
  CheckCircle as CheckCircleIcon,
  FolderOpen as FolderOpenIcon,
  Business as BusinessIcon,
  Contacts as ContactsIcon,
  People as PeopleIcon,
  BarChart as BarChartIcon,
  ManageAccounts as ManageAccountsIcon,
  Timeline as TimelineIcon,
} from "@mui/icons-material"
import { useSelector } from "react-redux"

// Privilege Group Labels
const PRIVILEGE_GROUP_LABELS = {
  1: "Employee Privileges",
  2: "User Privileges",
  3: "Client Privileges",
  4: "Contact Privileges",
  5: "Project Privileges",
  6: "Assignment Privileges",
  7: "Time Entry Privileges",
  8: "Task Privileges",
  9: "Approval Privileges",
  10:"Lookups"
}

// Module Privilege Codes
const MODULE_PRIV_CODES = {
  1: ["001", "002", "003", "004"],
  2: ["005", "006", "007", "008"],
  3: ["009", "010", "011", "012"],
  4: ["013", "014", "015", "016"],
  5: ["017", "018", "019", "020"],
  6: ["021", "022", "023", "024"],
  7: ["025", "026", "027", "028", "032"],
  8: ["029", "030", "031", "033"],
  9: ["032", "034", "035"],
  10:["038","039","040","041"]
}

// Menu items with associated privilege groups and required privileges
const menuItems = [
  {
    label: "Dashboard",
    icon: <DashboardIcon />,
    path: (id) => `/dashboard/${id}`,
  },
  {
    label: "Track",
    icon: <AccessTimeIcon />,
    path: (id) => `/track/${id}`,
    privilegeGroup: "7",
    requiredPrivileges: ["025", "028", "032", "037"],
  },
  {
    label: "Approvals",
    icon: <CheckCircleIcon />,
    path: (id) => `/approvals/${id}`,
    privilegeGroup: "9",
    requiredPrivileges: ["034", "035"],
  },
  {
    label: "Projects",
    icon: <FolderOpenIcon />,
    path: (id) => `/projects/${id}`,
    privilegeGroup: "5",
    requiredPrivileges: ["017", "018", "019", "020"],
  },
  {
    label: "Clients",
    icon: <BusinessIcon />,
    path: (id) => `/clients/${id}`,
    privilegeGroup: "3",
    requiredPrivileges: ["009", "010", "011", "012"],
  },
  {
    label: "Contacts",
    icon: <ContactsIcon />,
    path: (id) => `/contacts/${id}`,
    privilegeGroup: "4",
    requiredPrivileges: ["013", "014", "015", "016"],
  },
  {
    label: "Employees",
    icon: <PeopleIcon />,
    path: (id) => `/employees/${id}`,
    privilegeGroup: "1",
    requiredPrivileges: ["001", "002", "003"],
  },
  {
    label: "Reports",
    icon: <BarChartIcon />,
    path: (id) => `/detailed/${id}`,
    privilegeGroup: "7",
    requiredPrivileges: ["027", "028"],
    dropdown: [
      {
        label: "Timesheets",
        path: (id) => `/timesheets/${id}`,
        requiredPrivileges: ["027", "028"],
      },
    ],
  },
  {
    label: "Users",
    icon: <ManageAccountsIcon />,
    path: (id) => `/users/${id}`,
    privilegeGroup: "2",
    requiredPrivileges: ["005", "006", "008"],
  },
  {
    label: "Lookups",
    icon: <PeopleIcon />,
    path: (id) => `/lookups/${id}`,
    privilegeGroup: "10",
    requiredPrivileges: ["041"],


  },
]

const hasPrivilege = (required, actual) => required.some((p) => actual.includes(p))

const getVisibleMenuItems = (moduleAccess, privileges) => {
  if (!Array.isArray(privileges)) {
    console.warn("Privileges is not an array:", privileges)
    return []
  }

  return menuItems
    .map((item) => {
      if (!item.privilegeGroup) return item

      const isModuleEnabled = moduleAccess[item.privilegeGroup] === "enabled"
      const hasRequiredPrivileges = hasPrivilege(item.requiredPrivileges, privileges)

      if (!isModuleEnabled || !hasRequiredPrivileges) {
        if (!item.dropdown) return null

        const filteredDropdown = item.dropdown.filter(
          (subItem) => isModuleEnabled && hasPrivilege(subItem.requiredPrivileges, privileges),
        )

        if (filteredDropdown.length === 0) return null
        return { ...item, dropdown: filteredDropdown }
      }

      if (item.dropdown) {
        const filteredDropdown = item.dropdown.filter((subItem) => hasPrivilege(subItem.requiredPrivileges, privileges))
        return { ...item, dropdown: filteredDropdown }
      }

      return item
    })
    .filter(Boolean)
}

export default function Sidebar({ open, onClose, navbarHeight, collapsed, setCollapsed }) {
  const [hovered, setHovered] = useState(false)
  const hoverTimeout = useRef(null)

  const handleMouseEnter = () => {
    if (collapsed) {
      hoverTimeout.current = setTimeout(() => setHovered(true), 300)
    }
  }

  const handleMouseLeave = () => {
    clearTimeout(hoverTimeout.current)
    if (collapsed) setHovered(false)
  }

  const effectiveCollapsed = collapsed && !hovered
  const sidebarWidth = effectiveCollapsed ? 60 : 240 // Fixed pixel values

  return (
    <>
      <Drawer
        variant="temporary"
        open={open}
        onClose={onClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            width: 240,
            top: navbarHeight,
            height: `calc(100vh - ${navbarHeight}px)`,
            bgcolor: "#ffffff",
            borderRight: "none",
            boxShadow: "none",
          },
        }}
      >
        <SidebarContent isCollapsed={false} />
      </Drawer>

      <Box
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        sx={{
          display: { xs: "none", md: "block" },
          width: `${sidebarWidth}px`,
          flexShrink: 0,
          position: "fixed",
          top: `${navbarHeight}px`,
          left: 0,
          height: `calc(100vh - ${navbarHeight}px)`,
          bgcolor: "#ffffff",
          borderRight: "none",
          boxShadow: "none",
          transition: "width 0.2s ease-in-out",
          overflowX: "hidden",
          overflowY: "auto",
          padding: effectiveCollapsed ? ".5rem 0" : ".5rem",
          zIndex: 1000,
        }}
      >
        <SidebarContent isCollapsed={effectiveCollapsed} />
      </Box>
    </>
  )
}

function SidebarContent({ isCollapsed }) {
  const navigate = useNavigate()
  const location = useLocation()
  const userId = useSelector((state) => state.auth.userId)
  const privileges = useSelector((state) => state.auth.privileges || [])
  const moduleAccess = useSelector((state) => state.auth.moduleAccess || {})
  const visibleMenuItems = useMemo(() => getVisibleMenuItems(moduleAccess, privileges), [moduleAccess, privileges])
  const currentPath = location.pathname

  const determineSelectedItem = () => {
    if (!userId || !visibleMenuItems.length) return "Dashboard"
    const normalized = `/${currentPath.replace(/^\/+|\/+$/g, "")}/`

    if (normalized.includes("/project/")) return "Projects"
    if (normalized.includes("/clients/") || normalized.includes("/client-tabs/")) return "Clients"
    if (normalized.includes("/contacts/") || normalized.includes("/contact-tabs/")) return "Contacts"
    if (normalized.includes("/projects/")) return "Projects"
    if (normalized.includes("/timesheets/") || normalized.includes("/detailed/")) return "Reports"

    const matched = visibleMenuItems.find((item) => normalized.includes(`/${item.path(userId).split("/")[1]}/`))
    return matched?.label || "Dashboard"
  }

  const [selected, setSelected] = useState(determineSelectedItem())
  const isReportsPath = currentPath.includes("/detailed/") || currentPath.includes("/timesheets/")
  const [reportsOpen, setReportsOpen] = useState(isReportsPath)

  useEffect(() => {
    const newSelected = determineSelectedItem()
    setSelected(newSelected)
    setReportsOpen(isReportsPath)
  }, [currentPath, visibleMenuItems, userId, isReportsPath])

  if (!userId) {
    return (
      <List>
        <ListItem>
          <ListItemText primary="User not authenticated" sx={{ color: "#64748b" }} />
        </ListItem>
      </List>
    )
  }

  if (visibleMenuItems.length === 0) {
    return (
      <List>
        <ListItem>
          <ListItemText primary="No accessible modules" sx={{ color: "#64748b" }} />
        </ListItem>
      </List>
    )
  }

  const handleSelect = (label, hasDropdown = false) => {
    setSelected(label)
    const item = visibleMenuItems.find((i) => i.label === label)
    if (!item) return

    if (hasDropdown) {
      setReportsOpen((prev) => !prev)
    } else {
      navigate(item.path(userId))
    }
  }

  return (
    <List sx={{ padding: isCollapsed ? "0" : "4px", width: "100%" }}>
      {visibleMenuItems.map((item) => {
        const isSelected = selected === item.label
        const hasDropdown = item.dropdown?.length > 0

        return (
          <React.Fragment key={item.label}>
            <ListItem
              component="button"
              onClick={() => handleSelect(item.label, hasDropdown)}
              sx={{
                width: isCollapsed ? "90%" : "95%",
                cursor: "pointer",
                borderRadius: "12px",
                margin: "4px auto",
                bgcolor: isSelected ? "#E0E7FF" : "transparent",
                color: isSelected ? "#1A73E8" : "#1E293B",
                justifyContent: isCollapsed ? "center" : "flex-start",
                padding: isCollapsed ? "8px 0" : "8px 8px",
                gap: "10px",
                transition: "all 0.2s ease-in-out",
                border: "none",
                textAlign: "left",
              }}
            >
              <ListItemIcon
                sx={{
                  color: isSelected ? "#1A73E8" : "#1E293B",
                  minWidth: isCollapsed ? 24 : 32,
                  justifyContent: "center",
                  transition: "color 0.2s ease-in-out",
                  fontSize: "1.3rem",
                }}
              >
                {item.icon}
              </ListItemIcon>

              {!isCollapsed && (
                <>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      noWrap: true,
                      sx: {
                        fontSize: { xs: "0.875rem", lg: "0.9rem" },
                        marginLeft: "-4px",
                      },
                    }}
                  />
                  {hasDropdown && (reportsOpen ? <ExpandLess /> : <ExpandMore />)}
                </>
              )}
            </ListItem>

            {hasDropdown && (
              <Collapse
                in={reportsOpen}
                timeout={300}
                unmountOnExit
                sx={{
                  transition: "height 300ms ease-in-out, opacity 300ms ease-in-out",
                  opacity: reportsOpen ? 1 : 0,
                }}
              >
                <List component="div" disablePadding>
                  {item.dropdown.map((subItem) => {
                    const isActive = currentPath.includes(`/${subItem.path(userId).split("/")[1]}/`)
                    return (
                      <ListItemButton
                        key={subItem.label}
                        onClick={() => navigate(subItem.path(userId))}
                        sx={{
                          marginLeft: "30px",
                          borderRadius: "8px",
                          marginBottom: "4px",
                          padding: "6px 16px",
                          bgcolor: isActive ? "#E0E7FF" : "transparent",
                          color: isActive ? "#1A73E8" : "#64748b",
                          transition: "all 0.3s ease-in-out",
                        }}
                      >
                        <ListItemIcon
                          sx={{
                            minWidth: 28,
                            color: isActive ? "#1A73E8" : "#64748b",
                            transition: "color 0.3s ease-in-out",
                            fontSize: "1.1rem",
                          }}
                        >
                          {subItem.label === "Detailed" && <BarChartIcon fontSize="small" />}
                          {subItem.label === "Timesheets" && <TimelineIcon fontSize="small" />}
                        </ListItemIcon>
                        <ListItemText
                          primary={subItem.label}
                          primaryTypographyProps={{
                            fontWeight: isActive ? 600 : 400,
                            fontSize: "0.875rem",
                          }}
                        />
                      </ListItemButton>
                    )
                  })}
                </List>
              </Collapse>
            )}
          </React.Fragment>
        )
      })}
    </List>
  )
}
