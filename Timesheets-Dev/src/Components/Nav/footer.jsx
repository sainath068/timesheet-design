import React, { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import Help from "../../Components/Nav/Help"; // Assuming Help component is in the same directory
import { useSelector } from "react-redux";
import { formatInTimeZone } from 'date-fns-tz'
import { format,toZonedTime } from 'date-fns-tz';

const Footer = ({ isCollapsed, navbarHeight, sidebarWidth }) => {
  const [lastLoginMessage, setLastLoginMessage] = useState("")

      const {lastLogin} = useSelector((state) => state.auth)
      console.log("Last Login:", lastLogin);
     
  useEffect(() => {

      if (lastLogin) {
     const timeZone = "Asia/Kolkata"
     // parse lastLogin (UTC) and format directly into IST
     const zonedDate = toZonedTime(lastLogin, timeZone);
      // format in day/month/year hour:minute AM/PM
      const formatted = format(zonedDate, "dd/MM/yyyy hh:mm a", { timeZone });
      setLastLoginMessage(`Last logged in at ${formatted}`);
    }
  }, [lastLogin]);
 

  const calculatedSidebarWidth = sidebarWidth || (isCollapsed ? 60 : 240)

  return (
    <Box
      component="footer"
      sx={{
        position: "fixed",
        bottom: 0,
        left: {
          xs: 0,
          md: `${calculatedSidebarWidth}px`,
        },
        width: {
          xs: "100%",
          md: `calc(100% - ${calculatedSidebarWidth}px)`,
        },
        padding: ".5rem 0",
        backgroundColor: "#ffffff",
        textAlign: "center",
        display: "flex",
        justifyContent: "space-evenly",
        zIndex: 1100,
        transition: "left 0.2s ease-in-out, width 0.2s ease-in-out",
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
        <Typography
          variant="body2"
          color="#1E293B"
          style={{ cursor: "pointer" }}
          onClick={() => window.open("/help", "_blank")}
        >
          Help
        </Typography>
      </div>

      <Typography variant="body2" color="#1E293B">
        © {new Date().getFullYear()} TimeTracker. All rights reserved.
      </Typography>

      {lastLoginMessage && (
        <Typography variant="body2" color="#1E293B">
          {lastLoginMessage}
        </Typography>
      )}
    </Box>
  )
}

export default Footer
