"use client"

import { useState, useRef, useEffect } from "react"
import Box from "@mui/material/Box"
import Navbar from "../../Components/Nav/navbar"
import Sidebar from "../../Components/Nav/sidebar"
import Footer from "../../Components/Nav/footer"
import { Outlet } from "react-router-dom"
import { LayoutContext } from "../../context/LayoutContext"

export default function DefaultLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [navbarHeight, setNavbarHeight] = useState(64) // Default height
  const heightTimeoutRef = useRef(null)
  const [isCollapsed, setIsCollapsed] = useState(false)

  const handleSidebarToggle = () => {
    if (window.innerWidth >= 960) {
      setIsCollapsed((prev) => !prev)
    } else {
      setMobileOpen(!mobileOpen)
    }
  }

  const handleNavbarHeightChange = (height) => {
    // Debounce height updates to prevent layout thrashing
    if (heightTimeoutRef.current) {
      clearTimeout(heightTimeoutRef.current)
    }

    heightTimeoutRef.current = setTimeout(() => {
      const roundedHeight = Math.round(height)
      if (roundedHeight !== navbarHeight) {
        setNavbarHeight(roundedHeight)
      }
    }, 10)
  }

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (heightTimeoutRef.current) {
        clearTimeout(heightTimeoutRef.current)
      }
    }
  }, [])

  const sidebarWidth = isCollapsed ? 60 : 240 // Fixed pixel values

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <Navbar
        onSidebarToggle={handleSidebarToggle}
        onHeightChange={handleNavbarHeightChange}
        isCollapsed={isCollapsed}
      />

      <Sidebar
        open={mobileOpen}
        onClose={handleSidebarToggle}
        navbarHeight={navbarHeight}
        collapsed={isCollapsed}
        setCollapsed={setIsCollapsed}
      />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          marginTop: `${navbarHeight}px`,
          marginLeft: {
            xs: 0,
            md: `${sidebarWidth}px`,
          },
          width: {
            xs: "100%",
            md: `calc(100% - ${sidebarWidth}px)`,
          },
          background: "linear-gradient(to bottom right, #f8fafc, #e0f2fe)",
          minHeight: `calc(100vh - ${navbarHeight}px)`,
          overflowX: "hidden",
          transition: "margin-left 0.2s ease-in-out, width 0.2s ease-in-out",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          paddingBottom: "60px", // Add space for footer
        }}
      >
        <LayoutContext.Provider value={{ navbarHeight }}>
          <Box
            sx={{
              flexGrow: 1,
              minHeight: `calc(100vh - ${navbarHeight}px - 60px)`, // Height between navbar and footer
            }}
          >
            <Outlet />
          </Box>
          <Footer isCollapsed={isCollapsed} navbarHeight={navbarHeight} sidebarWidth={sidebarWidth} />
        </LayoutContext.Provider>
      </Box>
    </Box>
  )
}
