import React, { useState, useEffect, useRef, useCallback } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Dropdown } from "primereact/dropdown";
import { InputMask } from "primereact/inputmask";
import { Button } from "primereact/button";
import { Chips } from "primereact/chips";
import { ColumnGroup } from "primereact/columngroup";
import { Row } from "primereact/row";
import { Toast } from "primereact/toast";
import { Toolbar } from "primereact/toolbar";
import { SelectButton } from "primereact/selectbutton";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import {
  format,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameWeek,
  isWithinInterval,
  addDays 
} from "date-fns";
import { useSelector } from "react-redux";
import WeekRangePicker from "../../Components/WeekTracker";
import CalendarPopup from "../../Components/calender";
import TaskModal from "../../Components/modal/taskModal";
import ConfirmDialog from "../../Components/modal/confirmOverlay";
import TimeEntryEditModal from "../../Components/modal/track/addDescModal";
import ProjectModal from "../../Components/modal/addProjectTrack";
import Loading from "../../Components/Loading";
import {
  getTimeEntries,
  createOrUpdateEntry,
  createProjectTask,
  raiseTimeEntries,
  deleteTimeEntries 
} from "../../Services/Api_Services";
import "./Track.css";

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const DAILY_LIMIT_HOURS = 8;
const WEEKLY_LIMIT_HOURS = 40;

const createInitialRow = () => ({
  project: null,
  projectID: null,
  task: null,
  taskID: null,
  projectName: null,
  Monday: "00:00",
  Tuesday: "00:00",
  Wednesday: "00:00",
  Thursday: "00:00",
  Friday: "00:00",
  Saturday: "00:00",
  Sunday: "00:00",
  total: "0:00",
});

const BackTrackModal = ({ visible, onHide, onSubmit, weekStart }) => {
  const [reason, setReason] = useState("");

  return (
    <Dialog
      header="Back-Track Request"
      visible={visible}
      onHide={onHide}
      style={{ width: "30rem" }}
      footer={
        <div>
          <Button
            label="Cancel"
            icon="pi pi-times"
            onClick={onHide}
            className="p-button-text"
          />
          <Button
            label="Submit Request"
            icon="pi pi-check"
            onClick={() => {
              onSubmit(reason);
              setReason("");
              onHide();
            }}
            disabled={!reason.trim()}
          />
        </div>
      }
    >
      <div className="p-fluid">
        <div className="p-field">
          <label htmlFor="reason">Reason for Back-Track</label>
          <InputText
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why you need to edit this week"
          />
        </div>
      </div>
    </Dialog>
  );
};

const Track = () => {
  const [users, setUsers] = useState([]);
  const [selectedUserID, setSelectedUserID] = useState(null);
  const [projects, setProjects] = useState([]);
  const [selectedProjectID, setSelectedProjectID] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [rows, setRows] = useState([]);
  const [fetchedData, setFetchedData] = useState([]);
  const [localEdits, setLocalEdits] = useState({});
  const [weekdayDates, setWeekdayDates] = useState([]);
  const [selectedWeekStart, setSelectedWeekStart] = useState(
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [startDate, setStartDate] = useState(
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [endDate, setEndDate] = useState(
    endOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [usedTaskIDs, setUsedTaskIDs] = useState(new Set());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [mode, setMode] = useState("Week");
  const [dayDuration, setDayDuration] = useState("00:00");
  const [dayFormProject, setDayFormProject] = useState(null);
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState([]);
  const [fileUrl, setFileUrl] = useState("");
  const [files, setFiles] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editModalData, setEditModalData] = useState({ task: null });
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showRaiseApprovalDialog, setShowRaiseApprovalDialog] = useState(false);
  const [confirmDetails, setConfirmDetails] = useState(null);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showBackTrackModal, setShowBackTrackModal] = useState(false);
  const [backTrackRowIndex, setBackTrackRowIndex] = useState(null);
  const [backTrackField, setBackTrackField] = useState(null);
  const [selectedRowIndex, setSelectedRowIndex] = useState(null);
  const [exceededFields, setExceededFields] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentWeek, setCurrentWeek] = useState(false);
  const [timeEntryIDs, setTimeEntryIDs] = useState([]);
  const [isDataReady, setIsDataReady] = useState(false);
  const toast = useRef(null);
  const calendarRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastFetchedWeekRef = useRef(null);
  const accessToken = useSelector((state) => state.auth.accessToken);
  const privileges = useSelector((state) => state.auth.privileges || []);
  const currentUserID = useSelector((state) => state.auth.userId);
  const hasCreateUpdateEntries = privileges.includes("025");
  const hasDeleteEntries = privileges.includes("026");
  const hasViewTimeSummary = privileges.includes("027");
  const hasViewFilterData = privileges.includes("028");
  const hasRaiseApproval = privileges.includes("032");
  const hasEditOtherUserLogs = privileges.includes("037");
  const canAddProject = privileges.includes("017");
const canAddTask = privileges.includes("029");
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
const [deleteRowIndex, setDeleteRowIndex] = useState(null);
const [usersLoading, setUsersLoading] = useState(false);

console.log(tags)
const fetchUsers = useCallback(async () => {
  setUsersLoading(true); // start user loading
  try {
    const response = await getTimeEntries(accessToken, {
      action: "usersdata",
    });

    if (response.success) {
      const fetchedUsers = response.data.users || [];
      setUsers(fetchedUsers);

      let newSelectedUserID = null;

      if (!hasEditOtherUserLogs) {
        newSelectedUserID = currentUserID;
      } else {
        newSelectedUserID =
          fetchedUsers.find((u) => u.userID === currentUserID)?.userID ||
          fetchedUsers[0]?.userID;
      }

      setSelectedUserID(newSelectedUserID || null);
    } else {
      throw new Error(response.message || "Failed to fetch users");
    }
  } catch (err) {
    toast.current?.show({
      severity: "error",
      summary: "Error",
      detail: "Failed to load users",
    });
  } finally {
    setUsersLoading(false); // end user loading
  }
}, [accessToken, currentUserID, hasEditOtherUserLogs]);
const justUpdatedRowRef = useRef(null);
const [hoveredCell, setHoveredCell] = useState(null);
const fetchProjects = useCallback(
  async (userID) => {
    try {
      const response = await getTimeEntries(accessToken, {
        action: "getprojects",
        userID,
        startDate: format(startDate, "yyyy-MM-dd"),
        endDate: format(endDate, "yyyy-MM-dd"),
      });

      if (response.success) {
        const newProjects = response.data.projects || [];
        setProjects(newProjects); // update state
        return newProjects; // return for immediate use
      } else {
        throw new Error(response.message || "Failed to fetch projects");
      }
    } catch (err) {
      toast.current?.show({
        severity: "error",
        summary: "Error",
        detail: "Failed to load projects",
      });
      return []; // return empty list on failure
    }
  },
  [accessToken, startDate, endDate]
);



  const fetchTasks = useCallback(
    async (userID, projectIDs) => {
      if (!projectIDs?.length) return;
      try {
        const tasksPromises = projectIDs.map((projectID) =>
          getTimeEntries(accessToken, {
            action: "getprojects",
            userID,
            projectID,
            startDate: format(startDate, "yyyy-MM-dd"),
            endDate: format(endDate, "yyyy-MM-dd"),
          })
        );
        const responses = await Promise.all(tasksPromises);
        const allTasks = responses
          .filter((response) => response.success)
          .flatMap((response, index) => {
            const tasks = response.data.tasks || [];
            const projectID = response.data.projectID || projectIDs[index];
            return tasks.map((task) => ({
              ...task,
              projectID,
            }));
          });

        setTasks((prev) => {
          const existingTaskKeys = new Set(
            prev.map((t) => `${t.taskID}-${t.projectID}`)
          );
          const newTasks = allTasks.filter(
            (task) => !existingTaskKeys.has(`${task.taskID}-${task.projectID}`)
          );
          return [...prev, ...newTasks];
        });
      } catch (err) {
        toast.current?.show({
          severity: "error",
          summary: "Error",
          detail: "Failed to load tasks",
          life: 3000,
        });
      }
    },
    [accessToken, startDate, endDate]
  );

const fetchData = useCallback(
  async (startDate, endDate, isDayMode = false, userID) => {
    if (!hasViewTimeSummary && !hasViewFilterData) {
      toast.current?.show({
        severity: "error",
        summary: "Permission Denied",
        detail: "You do not have permission to view time entries.",
        life: 3000,
      });
      return;
    }

    const weekKey = isDayMode ? startDate : `${startDate}-${endDate}`;
    if (lastFetchedWeekRef.current === weekKey) {
      return;
    }

    try {
      setLoading(true);
      setIsDataReady(false);

      const targetUserID = userID || selectedUserID || currentUserID;

      // ✅ Always fetch projects (only once)
      const fetchedProjects = await fetchProjects(targetUserID);

      const response = await getTimeEntries(accessToken, {
        action: "getfilterdata",
        startDate,
        endDate,
        userID: targetUserID,
      });

      if (response.success) {
        const projectMap = fetchedProjects.reduce((acc, proj) => {
          acc[proj.projectID] = proj.projectName;
          return acc;
        }, {});

        const taskMap = {};
        fetchedProjects.forEach((proj) => {
          (proj.tasks || []).forEach((task) => {
            taskMap[task.taskID] = task.taskName;
          });
        });

        const allTimeEntries = (response.data.timeEntries || []).flatMap(
          (userEntry) =>
            (userEntry.timeEntries || []).map((entry) => ({
              ...entry,
              userID: userEntry.userID,
              projectName: projectMap[entry.projectID] || null,
              taskName: taskMap[entry.taskID] || entry.task || null,
              timeEntryID: entry.timeEntryID || null,
              status: entry.status || "0",
              date: entry.date || null,
            }))
        );

        const transformedData = (response.data.users || []).map((user) => ({
          userID: user.userID,
          userName: user.userName,
          timeEntries: allTimeEntries.filter((e) => e.userID === user.userID),
        }));

        setFetchedData(transformedData);

        const projectIDs = fetchedProjects.map((p) => p.projectID);
        if (projectIDs.length && targetUserID) {
          await fetchTasks(targetUserID, projectIDs);
        }

        const pendingTimeEntryIDs = response.data.pendingTimeEntries || [];
        setTimeEntryIDs(pendingTimeEntryIDs);

        lastFetchedWeekRef.current = weekKey;
        setIsDataReady(true);
      } else if (response.status === 404) {
        setFetchedData([]);
        const defaultRows = Array(5).fill().map(() => createInitialRow());
        setRows(defaultRows);
        setLocalEdits({});

        toast.current?.show({
          severity: "info",
          summary: "No Entries",
          detail: response.data.error || "No time entries found.",
          life: 3000,
        });

        setIsDataReady(true);
      } else {
        throw new Error(response.data.error || "Failed to fetch time entries");
      }
    } catch (error) {
      toast.current?.show({
        severity: "error",
        summary: "Error",
        detail: error.message || "Failed to fetch time entries.",
        life: 3000,
      });
    } finally {
      setLoading(false);
    }
  },
  [
    accessToken,
    hasViewTimeSummary,
    hasViewFilterData,
    selectedUserID,
    currentUserID,
    fetchProjects,
    fetchTasks,
  ]
);



  useEffect(() => {
    if (hasEditOtherUserLogs) {
      fetchUsers();
    } else {
      setSelectedUserID(currentUserID);
    }
  }, [fetchUsers, hasEditOtherUserLogs, currentUserID]);

useEffect(() => {
  if (selectedUserID) {
    const startDateStr = format(selectedWeekStart, "yyyy-MM-dd");
    const endDateStr = format(
      endOfWeek(selectedWeekStart, { weekStartsOn: 1 }),
      "yyyy-MM-dd"
    );
    lastFetchedWeekRef.current = null; // Invalidate cache for new week
    fetchData(startDateStr, endDateStr, mode === "Day", selectedUserID);
  }
}, [selectedUserID, selectedWeekStart, mode, fetchData]);

// Helper function to extract filename from URL
const getFileNameFromUrl = (url) => {
  if (!url) return "File";
  try {
    // Try to extract filename from URL
    const urlParts = url.split('/');
    let fileName = urlParts[urlParts.length - 1];
    
    // Remove query parameters if any
    if (fileName.includes('?')) {
      fileName = fileName.split('?')[0];
    }
    
    // Decode URI components
    fileName = decodeURIComponent(fileName);
    
    return fileName || "File";
  } catch (e) {
    return "File";
  }
};

// Function to remove the file URL (clear the string)
const removeFileUrl = () => {
  setFileUrl("");
};

  useEffect(() => {
    if (selectedUserID && fetchedData?.length) {
      const projectIDs = [
        ...new Set(
          fetchedData
            .flatMap((user) => user.timeEntries || [])
            .filter(
              (entry) => entry.projectID && entry.userID === selectedUserID
            )
            .map((entry) => entry.projectID)
        ),
      ];
      if (projectIDs.length > 0) {
        fetchTasks(selectedUserID, projectIDs);
      }
    }
  }, [selectedUserID, fetchedData, fetchTasks]);

  useEffect(() => {
    if (!fetchedData || !selectedUserID || !selectedWeekStart) return;

    const userEntries = fetchedData.find(user => user.userID === selectedUserID)?.timeEntries || [];
    const weekStartDate = startOfWeek(selectedWeekStart, { weekStartsOn: 1 });
    const weekEndDate = endOfWeek(selectedWeekStart, { weekStartsOn: 1 });

    const entriesInWeek = userEntries.filter(entry => {
      const date = new Date(entry.date);
      return isWithinInterval(date, { start: weekStartDate, end: weekEndDate });
    });

    const used = new Set(entriesInWeek.map(entry => entry.taskID));
    setUsedTaskIDs(used);
  }, [fetchedData, selectedUserID, selectedWeekStart]);

  useEffect(() => {
    const weekdays = eachDayOfInterval({
      start: startOfWeek(selectedWeekStart, { weekStartsOn: 1 }),
      end: endOfWeek(selectedWeekStart, { weekStartsOn: 1 }),
    });
    setWeekdayDates(weekdays);
    setCurrentWeek(
      isSameWeek(selectedWeekStart, new Date(), { weekStartsOn: 1 })
    );
  }, [selectedWeekStart]);

  useEffect(() => {
    if (mode === "Day" && selectedDate) {
      const isInCurrentWeek = isWithinInterval(selectedDate, {
        start: startOfWeek(new Date(), { weekStartsOn: 1 }),
        end: endOfWeek(new Date(), { weekStartsOn: 1 }),
      });
      setCurrentWeek(isInCurrentWeek);
    }
  }, [mode, selectedDate]);

useEffect(() => {
if (!selectedUserID || !fetchedData.length || mode !== "Week") {
  if (rows.length > 0) {
    setRows([]); // Only reset if something is there
    setLocalEdits({});
  }
  return;
}


  const userData = fetchedData.find((user) => user.userID === selectedUserID);
  if (!userData || !userData.timeEntries || !userData.timeEntries.length) {
    setRows([]); // Clear rows if no time entries exist
    setLocalEdits({});
    return;
  }

  const groupedByTask = {};
  const projectMap = Object.fromEntries(
    projects.map((proj) => [proj.projectID, proj.projectName])
  );

  const taskMap = {};
  projects.forEach((proj) => {
    (proj.tasks || []).forEach((task) => {
      taskMap[task.taskID] = {
        taskName: task.taskName,
        projectID: proj.projectID,
      };
    });
  });

  userData.timeEntries.forEach((entry) => {
    const { projectID, taskID } = entry;
    const projectName = projectMap[projectID] || "Unknown Project";
    const taskName =
      taskMap[taskID]?.taskName || entry.task || "Unknown Task";

    if (!projectID || !taskID || !taskName) return;

    if (!groupedByTask[taskID]) {
      groupedByTask[taskID] = {
        ...createInitialRow(),
        project: projectID,
        projectID,
        task: taskName,
        taskID,
        projectName,
      };
    }

    const entryDate = new Date(entry.date);
    if (isNaN(entryDate.getTime())) return;

    const dayIndex = (entryDate.getDay() + 6) % 7;
    const dayName = days[dayIndex];
    const normalizedTime = normalizeTimeFormat(entry.totalHours || "00:00");

    const existing = groupedByTask[taskID][dayName] || "00:00";
    const [eh, em] = existing.split(":").map(Number);
    const [h, m] = normalizedTime.split(":").map(Number);
    const total = eh * 60 + em + h * 60 + m;
    groupedByTask[taskID][dayName] = `${String(
      Math.floor(total / 60)
    ).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

    groupedByTask[taskID].total = calculateRowTotal(groupedByTask[taskID]);
  });

  const weekRows = Object.values(groupedByTask);
  const weekKey = format(selectedWeekStart, "yyyy-MM-dd");

  if (weekRows.length > 0) {
    setRows(weekRows);
    setLocalEdits({
      [weekKey]: weekRows.reduce((acc, row, idx) => ({ ...acc, [idx]: row }), {}),
    });
  } else {
    setRows([]); // Clear rows if no time entries are found
    setLocalEdits({ [weekKey]: {} });
  }
  if (JSON.stringify(weekRows) !== JSON.stringify(rows)) {
  setRows(weekRows);
  setLocalEdits({
    [weekKey]: weekRows.reduce((acc, row, idx) => ({ ...acc, [idx]: row }), {})
  });
}

}, [selectedUserID, mode, fetchedData, selectedWeekStart, projects]);

// Add this useEffect to fetch data when project/task are selected in Day mode
useEffect(() => {
  if (mode === "Day" && selectedUserID && dayFormProject && editModalData?.task) {
    const startDateStr = format(selectedDate, "yyyy-MM-dd");
    const endDateStr = format(selectedDate, "yyyy-MM-dd");
    
    console.log("🔍 Fetching data for Day mode:", { startDateStr, endDateStr, selectedUserID });
    
    // Force fetch data for the selected date
    lastFetchedWeekRef.current = null; // Clear cache
    fetchData(startDateStr, endDateStr, true, selectedUserID);
  }
}, [mode, selectedUserID, selectedDate, dayFormProject, editModalData?.task, fetchData]);


// Add this ref at the top with your other refs
const lastLoadedEntryRef = useRef(null);

// Replace your current useEffect with this:
useEffect(() => {
  console.log("🔄 Day mode data population check:", {
    mode,
    selectedUserID,
    fetchedDataLength: fetchedData.length,
    dayFormProject,
    taskName: editModalData?.task,
    selectedDate: format(selectedDate, "yyyy-MM-dd")
  });
  
  if (mode === "Day" && selectedUserID && fetchedData.length > 0 && dayFormProject && editModalData?.task) {
    const userData = fetchedData.find(user => user.userID === selectedUserID);
    
    console.log("👤 User data found:", {
      userData: !!userData,
      timeEntriesCount: userData?.timeEntries?.length || 0
    });
    
    if (userData && userData.timeEntries.length > 0) {
      // Find project and task IDs
      const projectID = projects.find(p => p.projectName === dayFormProject)?.projectID;
      const taskID = tasks.find(t => t.taskName === editModalData.task && t.projectID === projectID)?.taskID;
      
      console.log("🔍 Looking for entry with:", {
        projectID,
        taskID,
        projectName: dayFormProject,
        taskName: editModalData.task,
        targetDate: format(selectedDate, "yyyy-MM-dd")
      });
      
      if (projectID && taskID) {
        // Look for existing entry for this project/task/date combination
        const entry = userData.timeEntries.find(e => {
          const entryDate = format(new Date(e.date), "yyyy-MM-dd");
          const targetDate = format(selectedDate, "yyyy-MM-dd");
          
          console.log("🔍 Checking entry:", {
            entryProjectID: e.projectID,
            entryTaskID: e.taskID,
            entryDate,
            targetDate,
            matches: e.projectID === projectID && e.taskID === taskID && entryDate === targetDate
          });
          
          return e.projectID === projectID &&
                  e.taskID === taskID &&
                  entryDate === targetDate;
        });
        
        console.log("📝 Entry found:", !!entry);
        
        // Create a unique key for this entry
        const entryKey = `${projectID}-${taskID}-${format(selectedDate, "yyyy-MM-dd")}`;
        
        if (entry) {
          // Populate existing data
          const duration = normalizeTimeFormat(entry.totalHours || "00:00");
          console.log("✅ Populating data:", {
            duration,
            description: entry.description,
            tags: entry.tags
          });
          
          setDayDuration(duration);
          
          // Parse notes from description if available
          if (entry.notes) {
            setNotes(entry.notes)
          } else {
            setNotes("");
          }
          
          setTags(entry.tags || []);
          setFileUrl(entry.fileurl || "");
          // Only show toast if we haven't shown it for this entry yet
          if (lastLoadedEntryRef.current !== entryKey) {
            lastLoadedEntryRef.current = entryKey;
            toast.current?.show({
              severity: "info",
              summary: "Existing Entry Loaded",
              detail: `Loaded existing time entry: ${duration}`,
              life: 3000,
            });
          }
        } else {
          // No existing entry - reset to defaults but keep project/task
          console.log("🆕 No existing entry found - resetting fields");
          setDayDuration("00:00");
          setNotes("");
          setTags([]);
          // Clear the ref since there's no entry
          lastLoadedEntryRef.current = null;
        }
      } else {
        console.log("❌ Project or Task ID not found");
        // Clear the ref since project/task not found
        lastLoadedEntryRef.current = null;
      }
    } else {
      console.log("❌ No user data or time entries found");
      // Clear the ref since no data found
      lastLoadedEntryRef.current = null;
    }
  } else {
    // Clear the ref when not in the right mode/state
    lastLoadedEntryRef.current = null;
  }
}, [mode, selectedUserID, selectedDate, fetchedData, dayFormProject, editModalData?.task, projects, tasks]);
// Add this useEffect to fetch data when project/task are selected in Day mode
// useEffect(() => {
//   if (mode === "Day" && selectedUserID && dayFormProject && editModalData?.task) {
//     const startDateStr = format(selectedDate, "yyyy-MM-dd");
//     const endDateStr = format(selectedDate, "yyyy-MM-dd");
    
//     console.log("🔍 Fetching data for Day mode:", { startDateStr, endDateStr, selectedUserID });
    
//     // Force fetch data for the selected date
//     lastFetchedWeekRef.current = null; // Clear cache
//     fetchData(startDateStr, endDateStr, true, selectedUserID);
//   }
// }, [mode, selectedUserID, selectedDate, dayFormProject, editModalData?.task, fetchData]);
  const normalizeTimeFormat = (timeStr) => {
    if (/^\d{2}:\d{2}$/.test(timeStr)) return timeStr;

    const [hours, minutes] = timeStr.split(":").map(Number);
    if (isNaN(hours) || isNaN(minutes)) return "00:00";

    const formattedHours = Math.min(Math.max(hours, 0), 23)
      .toString()
      .padStart(2, "0");
    const formattedMinutes = Math.min(Math.max(minutes, 0), 59)
      .toString()
      .padStart(2, "0");
    return `${formattedHours}:${formattedMinutes}`;
  };

  const adjustTimeBy15Minutes = (timeStr, direction) => {
    const [hours, minutes] = timeStr.split(":").map(Number);
    let totalMinutes = hours * 60 + minutes;
    totalMinutes += direction === "up" ? 15 : -15;
    if (totalMinutes < 0) totalMinutes = 0;
    if (totalMinutes > 23 * 60 + 59) totalMinutes = 23 * 60 + 59;
    const newHours = Math.floor(totalMinutes / 60);
    const newMinutes = totalMinutes % 60;
    return `${newHours.toString().padStart(2, "0")}:${newMinutes
      .toString()
      .padStart(2, "0")}`;
  };

  const calculateRowTotal = (row) => {
    let minutes = 0;
    days.forEach((d) => {
      const [h = 0, m = 0] = row[d]?.split(":")?.map(Number) || [0, 0];
      minutes += h * 60 + m;
    });
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}:${m.toString().padStart(2, "0")}`;
  };

  const calculateColumnTotals = () => {
    const totals = {};
    days.forEach((day) => {
      let totalMinutes = 0;
      rows.forEach((row) => {
        const [h = 0, m = 0] = row[day]?.split(":")?.map(Number) || [0, 0];
        totalMinutes += h * 60 + m;
      });
      const h = Math.floor(totalMinutes / 60);
      const m = totalMinutes % 60;
      totals[day] = `${h}:${m.toString().padStart(2, "0")}`;
    });
    return totals;
  };

  const calculateWeeklyTotal = () => {
    let totalMinutes = 0;
    rows.forEach((row) => {
      days.forEach((day) => {
        const [h = 0, m = 0] = row[day]?.split(":")?.map(Number) || [0, 0];
        totalMinutes += h * 60 + m;
      });
    });
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${h}:${m.toString().padStart(2, "0")}`;
  };

  const calculateTimeLimits = () => {
    if (mode === "Day") {
      const [h = 0, m = 0] = dayDuration?.split(":")?.map(Number) || [0, 0];
      const dailyHours = h + m / 60;
      let weeklyHours = dailyHours;

      rows.forEach((row) => {
        days.forEach((day, idx) => {
          const rowDate = format(weekdayDates[idx], "yyyy-MM-dd");
          const [rh = 0, rm = 0] = row[day]?.split(":")?.map(Number) || [0, 0];
          if (rowDate !== format(selectedDate, "yyyy-MM-dd")) {
            weeklyHours += rh + rm / 60;
          }
        });
      });

      return { dailyHours, weeklyHours };
    } else {
      const dailyTotals = {};
      let weeklyHours = 0;

      days.forEach((day) => {
        let dailyMinutes = 0;
        rows.forEach((row) => {
          const [h = 0, m = 0] = row[day]?.split(":")?.map(Number) || [0, 0];
          dailyMinutes += h * 60 + m;
        });
        dailyTotals[day] = dailyMinutes / 60;
        weeklyHours += dailyTotals[day];
      });

      return { dailyTotals, weeklyHours };
    }
  };

  const validateTimeLimits = () => {
    const { dailyHours, weeklyHours, dailyTotals } = calculateTimeLimits();
    const errors = [];
    const warnings = [];

    if (mode === "Day") {
      if (dailyHours > DAILY_LIMIT_HOURS) {
        errors.push({
          type: "daily",
          message: `Daily limit of ${DAILY_LIMIT_HOURS} hours exceeded on ${format(
            selectedDate,
            "MMM dd"
          )}: ${dailyHours.toFixed(2)} hours.`,
        });
      }

      if (weeklyHours > WEEKLY_LIMIT_HOURS) {
        warnings.push({
          type: "weekly",
          message: `Weekly limit of ${WEEKLY_LIMIT_HOURS} hours exceeded: ${weeklyHours.toFixed(
            2
          )} hours.`,
        });
      }

      return { isValid: errors.length === 0, errors, warnings };
    } else {
      const exceededFields = [];
      const dailyErrors = [];
      Object.entries(dailyTotals).forEach(([day, hours]) => {
        if (hours > DAILY_LIMIT_HOURS) {
          dailyErrors.push(`${day}: ${hours.toFixed(2)} hours`);
          rows.forEach((row, rowIndex) => {
            const [h = 0, m = 0] = row[day]?.split(":")?.map(Number) || [0, 0];
            if (h + m / 60 > 0) {
              exceededFields.push({ rowIndex, day });
            }
          });
        }
      });

      if (dailyErrors.length > 0) {
        errors.push({
          type: "daily",
          message: `Daily limit of ${DAILY_LIMIT_HOURS} hours exceeded on: ${dailyErrors.join(
            ", "
          )}`,
        });
      }

      if (weeklyHours > WEEKLY_LIMIT_HOURS) {
        warnings.push({
          type: "weekly",
          message: `Weekly limit of ${WEEKLY_LIMIT_HOURS} hours exceeded: ${weeklyHours.toFixed(
            2
          )} hours.`,
        });
      }

      return { isValid: errors.length === 0, errors, warnings, exceededFields };
    }
  };

  const handleFiles = (newFiles) => {
    const fileArray = Array.from(newFiles);
    const validFiles = fileArray.filter((file) => {
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        toast.current?.show({
          severity: "error",
          summary: "File Too Large",
          detail: `${file.name} exceeds 10MB limit.`,
          life: 3000,
        });
        return false;
      }
      return true;
    });
    setFiles((prevFiles) => [...prevFiles, ...validFiles]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles.length > 0) {
      handleFiles(droppedFiles);
    }
  };

  const handleFileInputChange = (e) => {
    const selectedFiles = e.target.files;
    if (selectedFiles.length > 0) {
      handleFiles(selectedFiles);
    }
    e.target.value = null;
  };

  const removeFile = (index) => {
    setFiles((prevFiles) => prevFiles.filter((_, i) => i !== index));
  };

  const handleWeekChange = useCallback(
    (weekStart, weekdays) => {
      if (
        weekStart &&
        format(weekStart, "yyyy-MM-dd") !==
          format(selectedWeekStart, "yyyy-MM-dd")
      ) {
        setSelectedWeekStart(weekStart);
        setStartDate(weekStart);
        setEndDate(endOfWeek(weekStart, { weekStartsOn: 1 }));
        setExceededFields([]);
      }
      setWeekdayDates(weekdays);
    },
    [selectedWeekStart]
  );

  const dropdownEditor = useCallback(
    (rowData, options, field) => {
      // if (!hasCreateUpdateEntries) {
      //   return <span data-testid="not-authorized">Not authorized</span>;
      // }


      const rowIndex = options.rowIndex;

      const projectID = rowData.projectID;
const taskID = rowData.taskID;

const rowHasApprovedOrRejected = fetchedData
  .flatMap((user) => user.timeEntries || [])
  .some((entry) => {
    return (
      entry.projectID === projectID &&
      entry.taskID === taskID &&
      (entry.status?.toLowerCase() === "approved" ||
        entry.status?.toLowerCase() === "rejected")
    );
});

const finalDisabled = rowHasApprovedOrRejected || !hasCreateUpdateEntries;

      if (field === "project") {
        return (
          <div className="dropdown-container" data-row={rowIndex} data-field="projectID">
            <Dropdown
            filter
            // showClear
              value={rowData[field]}
              options={projects.map((p) => ({
                label: p.projectName,
                value: p.projectID,
              }))}
              className="track-project-dropdown cell-hover-dropdown"
              onChange={(e) => {
                const projectID = e.value;
                fetchTasks(selectedUserID, [projectID]);
                const updatedRows = rows.map((row, idx) =>
                  idx === rowIndex
                    ? {
                        ...row,
                        project: projectID,
                        projectID: projectID,
                        task: null,
                        taskID: null,
                      }
                    : row
                );
                setRows(updatedRows);
                setSelectedProjectID(projectID);

                const weekKey =
                  selectedWeekStart && !isNaN(new Date(selectedWeekStart).getTime())
                    ? format(selectedWeekStart, "yyyy-MM-dd")
                    : "";
                setLocalEdits((prev) => ({
                  ...prev,
                  [weekKey]: {
                    ...(prev[weekKey] || {}),
                    [rowIndex]: updatedRows[rowIndex],
                  },
                }));
              }}
              disabled={finalDisabled}
              placeholder="Select/create a project..."
              appendTo={document.body}
              panelFooterTemplate={() => (
                canAddProject&&(<div className="dropdown-footer">
                  <Button
                    label="Add New Project"
                    icon="pi pi-plus"
                    className="p-button-text"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSelectedRowIndex(rowIndex);
                      setShowProjectModal(true);
                    }}
                    disabled={finalDisabled}
                  />
                </div>)
              )}
            />
          </div>
        );
      }

      const currentRowTaskID = rowData.taskID;
      const taskOptions = tasks
        .filter((t) => t.projectID === rowData.projectID)
        .filter((t) => {
          return !usedTaskIDs.has(t.taskID) || t.taskID === currentRowTaskID;
        })
        .map((t) => ({
          label: t.taskName,
          value: t.taskName,
          taskID: t.taskID,
        }));

      return (
        <div className="dropdown-container" data-row={rowIndex} data-field="task">
          <Dropdown
          filter
            className="track-project-dropdown cell-hover-dropdown"
            value={rowData[field]}
            options={taskOptions}
            // showClear
            onChange={(e) => {
              const selectedTask = tasks.find(
                (t) => t.taskName === e.value && t.projectID === rowData.projectID
              );
              const updatedRows = rows.map((row, idx) =>
                idx === rowIndex
                  ? { ...row, [field]: e.value, taskID: selectedTask?.taskID }
                  : row
              );
              setRows(updatedRows);

              const weekKey =
                selectedWeekStart && !isNaN(new Date(selectedWeekStart).getTime())
                  ? format(selectedWeekStart, "yyyy-MM-dd")
                  : "";
              setLocalEdits((prev) => ({
                ...prev,
                [weekKey]: {
                  ...(prev[weekKey] || {}),
                  [rowIndex]: updatedRows[rowIndex],
                },
              }));
            }}
            disabled={finalDisabled || !rowData.project}
            placeholder="Select/create a task..."
            appendTo={document.body}
            panelFooterTemplate={() => (
              canAddTask&&(<div className="dropdown-footer">
                <Button
                  label="Add New Task"
                  icon="pi pi-plus"
                  className="p-button-text"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedRowIndex(rowIndex);
                    setShowTaskModal(true);
                  }}
                  disabled={finalDisabled || !rowData.project}
                />
              </div>)
            )}
          />
        </div>
      );
    },
    [
      rows,
      projects,
      tasks,
      selectedWeekStart,
      hasCreateUpdateEntries,
      fetchTasks,
      selectedUserID,
      usedTaskIDs,
    ]
  );

const timeEditor = useCallback(
  ({ rowData, options = {}, field, disabled = false }) => {
    if (!hasCreateUpdateEntries) {
      return (
        <span data-testid="time-entry-not-authorized" className="time-display">
          {rowData[field] || "00:00"}
        </span>
      );
    }

    const isDayMode = mode === "Day";
    const editDate = isDayMode
      ? new Date(field)
      : weekdayDates && weekdayDates.length > days.indexOf(field)
      ? weekdayDates[days.indexOf(field)]
      : null;

    const today = new Date();
    const isValidDate = editDate && !isNaN(editDate.getTime());
    const isFutureDate = isValidDate && editDate > today;
    const daysDiff = isValidDate
      ? Math.floor((today - editDate) / (1000 * 3600 * 24))
      : 0;
    const isTooOld = daysDiff > 7;

    const entry = (fetchedData || [])
      .flatMap((u) => u.timeEntries || [])
      .find(
        (entry) =>
          entry.projectID === rowData.projectID &&
          entry.taskID === rowData.taskID &&
          entry.date &&
          format(new Date(entry.date), "yyyy-MM-dd") ===
            format(editDate, "yyyy-MM-dd")
      );

    const status = entry?.status?.toLowerCase();
    const isApproved = status === "approved";
    const isPending = status === "pending" || !status;
    const isRejected = status === "rejected";
    const finalDisabled =
      disabled || !isValidDate || isTooOld || isApproved || isFutureDate;

    const rowIndex = parseInt(options.rowIndex, 10) || 0;
    const isExceed = exceededFields.some(
      (ef) => ef.rowIndex === rowIndex && ef.day === field
    );

    const rawValue = rowData[field] || "00:00";
    const cellKey = `${rowIndex}-${field}`;
    const isHovered = hoveredCell === cellKey;
    const isAllowedCell = rowData.projectID && rowData.task;

    let tooltipContent = isApproved ? "Approved" : "";

    if (finalDisabled) {
      return (
        <span
          className={`time-display ${
            isApproved ? "approved-cell" : "disabled-cell"
          }`}
          data-testid="time-entry-disabled"
        >
          {rawValue}
        </span>
      );
    }

return (
  <div 
    className="time-input-wrapper-with-icon"
    onMouseEnter={() => setHoveredCell(cellKey)}
    onMouseLeave={() => setHoveredCell(null)} // Add this back
  >
    {/* Edit Icon - show for all allowed cells on hover */}
    {isAllowedCell && isHovered && (
      <Button
        icon="pi pi-pencil"
        className="time-edit-icon"
        onClick={(e) => {
          e.stopPropagation();
          const projectName = projects.find(p => p.projectID === rowData.projectID)?.projectName || "";
          setEditModalData({
  task: rowData.task,
  project:projectName,
  date: editDate,
  duration: rawValue,
  notes: entry?.notes || "",
  tags: entry?.tags || [],
  fileUrls: entry?.fileurl || [], // Add this line
  rowIndex: rowIndex,
  field: field
});
          setEditModalVisible(true);
        }}
        tooltip="Edit Time Entry"
        tooltipOptions={{ position: "top" }}
      />
    )}
    
    <InputMask
      id={`datetime-${rowIndex}-${field}`}
      mask="99:99"
      value={rawValue}
      placeholder="hh:mm"
      slotChar="0"
      disabled={finalDisabled}
      onChange={(e) => {
        if (isApproved) {
          setBackTrackRowIndex(rowIndex);
          setBackTrackField(field);
          setShowBackTrackModal(true);
          return;
        }
        const value = e.target.value;
        const [h = 0, m = 0] = value.split(":").map(Number);
        if (isNaN(h) || isNaN(m) || h > 23 || m > 59) {
          toast.current?.show({
            severity: "error",
            summary: "Invalid Time Entry",
            detail: "Hours must be 0-23 and minutes 0-59.",
            life: 3000,
          });
          return;
        }
        let updatedRows = rows.map((row, idx) =>
          idx === rowIndex ? { ...row, [field]: value } : row
        );
        if (isDayMode) {
          setDayDuration(value);
        } else {
          updatedRows[rowIndex].total = calculateRowTotal(
            updatedRows[rowIndex]
          );
          setRows(updatedRows);
          const weekKey =
            selectedWeekStart &&
            !isNaN(new Date(selectedWeekStart).getTime())
              ? format(selectedWeekStart, "yyyy-MM-dd")
              : "";
          setLocalEdits((prev) => ({
            ...prev,
            [weekKey]: {
              ...(prev[weekKey] || {}),
              [rowIndex]: {
                ...(prev[weekKey]?.[rowIndex] || {}),
                ...updatedRows[rowIndex],
              },
            },
          }));
        }
        setExceededFields((prev) =>
          prev.filter((ef) => !(ef.rowIndex === rowIndex && ef.day === field))
        );
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          if (isApproved) {
            setBackTrackRowIndex(rowIndex);
            setBackTrackField(field);
            setShowBackTrackModal(true);
            return;
          }
          const direction = e.key === "ArrowUp" ? "up" : "down";
          const newValue = adjustTimeBy15Minutes(rawValue, direction);
          let updatedRows = rows.map((row, idx) =>
            idx === rowIndex ? { ...row, [field]: newValue } : row
          );
          if (isDayMode) {
            setDayDuration(newValue);
          } else {
            updatedRows[rowIndex].total = calculateRowTotal(
              updatedRows[rowIndex]
            );
            setRows(updatedRows);
            const weekKey =
              selectedWeekStart &&
              !isNaN(new Date(selectedWeekStart).getTime())
                ? format(selectedWeekStart, "yyyy-MM-dd")
                : "";
            setLocalEdits((prev) => ({
              ...prev,
              [weekKey]: {
                ...(prev[weekKey] || {}),
                [rowIndex]: {
                  ...(prev[weekKey]?.[rowIndex] || {}),
                  ...updatedRows[rowIndex],
                },
              },
            }));
          }
          setExceededFields((prev) =>
            prev.filter((ef) => !(ef.rowIndex === rowIndex && ef.day === field))
          );
        }
      }}
      tooltip={tooltipContent}
      tooltipOptions={{ position: "top" }}
      className={`time-input ${
        isExceed ? "p-invalid" : ""
      } ${isRejected ? "rejected-entry" : ""} ${
        finalDisabled ? "disabled-cell" : "enabled-cell"
      }`}
    />
  </div>
);
  },
  [
    rows,
    mode,
    selectedWeekStart,
    hasCreateUpdateEntries,
    weekdayDates,
    exceededFields,
    fetchedData,
    hoveredCell,
  ]
);
const deleteRow = useCallback(
  async (rowIndex) => {
    const rowData = rows[rowIndex];

    const timeEntryIDsToDelete = [];
    let hasAnyEntry = false;

    days.forEach((day, idx) => {
      const dateStr = format(weekdayDates[idx], "yyyy-MM-dd");

      const entry = (fetchedData || [])
        .flatMap((u) => u.timeEntries || [])
        .find(
          (e) =>
            e.projectID === rowData.projectID &&
            e.taskID === rowData.taskID &&
            format(new Date(e.date), "yyyy-MM-dd") === dateStr
        );

      if (entry) {
        hasAnyEntry = true;
        if (entry.status?.toLowerCase() !== "approved") {
          timeEntryIDsToDelete.push(entry.timeEntryID);
        }
      }
    });

    if (!hasAnyEntry) {
      // ✅ Row has no time entries at all — just delete from UI
      const newRows = rows.filter((_, i) => i !== rowIndex);
      setRows(newRows);
      toast.current?.show({
        severity: "info",
        summary: "Removed",
        detail: "Empty row deleted.",
        life: 3000,
      });
      return;
    }

    if (hasAnyEntry && timeEntryIDsToDelete.length === 0) {
      // ❌ All entries are approved
      toast.current?.show({
        severity: "warn",
        summary: "Restricted",
        detail: "This row contains only approved entries and cannot be deleted.",
        life: 5500,
      });
      return;
    }

    try {
      setLoading(true);

      const response = await deleteTimeEntries(accessToken, {
        timeentryIDs: timeEntryIDsToDelete,
      });

      const result = response.data;

      if (result.success) {
        toast.current?.show({
          severity: "success",
          summary: "Deleted",
          detail: result.data?.message || "Time entries deleted successfully.",
          life: 3000,
        });

        // Refetch updated data
        const startDateStr = format(selectedWeekStart, "yyyy-MM-dd");
        const endDateStr = format(
          endOfWeek(selectedWeekStart, { weekStartsOn: 1 }),
          "yyyy-MM-dd"
        );

        lastFetchedWeekRef.current = null;
        await fetchData(startDateStr, endDateStr, mode === "Day", selectedUserID);
      } else {
        throw new Error(result.data?.error || "Failed to delete entries.");
      }
    } catch (error) {
      toast.current?.show({
        severity: "error",
        summary: "Error",
        detail: error.message || "Deletion failed.",
        life: 5500,
      });
    } finally {
      setLoading(false);
    }
  },
  [
    rows,
    fetchedData,
    accessToken,
    selectedWeekStart,
    fetchData,
    weekdayDates,
    mode,
    selectedUserID,
  ]
);



  const hasModifiedData = useCallback(() => {
    if (mode === "Day") {
      const userData = fetchedData.find(user => user.userID === selectedUserID);
      if (!userData) return false;

      const fetchedEntry = userData.timeEntries.find(
        (e) =>
          format(new Date(e.date), "yyyy-MM-dd") ===
          format(selectedDate, "yyyy-MM-dd")
      );

      if (!fetchedEntry) return false;

      const fetchedHours = normalizeTimeFormat(fetchedEntry.totalHours || "00:00");
      const localHours = normalizeTimeFormat(dayDuration || "00:00");

      const hasChanged =
        dayFormProject !== fetchedEntry.projectName ||
        (editModalData?.task || null) !== (fetchedEntry.task || null) ||
        fetchedHours !== localHours;

      return hasChanged;
    }

    const weekKey =
      selectedWeekStart && !isNaN(new Date(selectedWeekStart).getTime())
        ? format(selectedWeekStart, "yyyy-MM-dd")
        : "";

    const localWeekEdits = localEdits[weekKey] || {};

    return Object.keys(localWeekEdits).length > 0;
  }, [mode, selectedUserID, fetchedData, dayDuration, dayFormProject, editModalData, localEdits, selectedWeekStart, selectedDate]);
const hasLoggedTime = useCallback(() => {
  if (!selectedUserID) return false;
  
  const userData = fetchedData.find(user => user.userID === selectedUserID);
  const existingEntries = userData?.timeEntries || [];

  if (mode === "Day") {
    // In Day mode, check if there's any data entered in the form that differs from existing data
    const hasFormData = dayDuration !== "00:00" || dayFormProject || editModalData?.task;
    
    if (!hasFormData) return false;
    
    // If we have both project and task selected, check if it's different from existing entry
    if (dayFormProject && editModalData?.task) {
      const projectID = projects.find(p => p.projectName === dayFormProject)?.projectID;
      const taskID = tasks.find(t => t.taskName === editModalData.task && t.projectID === projectID)?.taskID;
      
      const existingEntry = existingEntries.find(
        (e) =>
          e.projectID === projectID &&
          e.taskID === taskID &&
          format(new Date(e.date), "yyyy-MM-dd") === format(selectedDate, "yyyy-MM-dd")
      );
      
      if (!existingEntry) {
  // New entry - check if any data is entered
  return dayDuration !== "00:00" || notes.trim() !== "" || tags.length > 0 || fileUrl !== "";
} else {
  // Existing entry - check if anything changed
  const existingDuration = normalizeTimeFormat(existingEntry.totalHours || "00:00");
  const currentDuration = normalizeTimeFormat(dayDuration || "00:00");
  
  // Parse existing notes from description
  let existingNotes = "";
  if (existingEntry.description) {
    const lines = existingEntry.description.split('\n\n');
    if (lines.length > 1) {
      existingNotes = lines[1] || "";
    }
  }
  
  const existingTags = existingEntry.tags || [];
  const currentTags = tags || [];
  
  // Compare file URLs
  const existingFileUrl = existingEntry.fileurl || "";
  const currentFileUrl = fileUrl || "";
  
  return (
    existingDuration !== currentDuration ||
    existingNotes !== notes ||
    JSON.stringify(existingTags.sort()) !== JSON.stringify(currentTags.sort()) ||
    existingFileUrl !== currentFileUrl
  );
}
    }
    
    // If only project or task is selected (not both), consider it as having unsaved changes
    return hasFormData;
  }

  // Week mode logic remains the same
  const weekKey = selectedWeekStart
    ? format(selectedWeekStart, "yyyy-MM-dd")
    : "";
  const localWeekEdits = localEdits[weekKey] || {};
  
  if (Object.keys(localWeekEdits).length === 0) return false;

  for (const [rowIndex, row] of Object.entries(localWeekEdits)) {
    for (const day of days) {
      const dateStr = format(
        weekdayDates[days.indexOf(day)],
        "yyyy-MM-dd"
      );
      const newValue = normalizeTimeFormat(row[day]);
      if (!newValue || newValue === "00:00") continue;

      const matched = existingEntries.find(
        (e) =>
          e.projectID === row.projectID &&
          e.taskID === row.taskID &&
          format(new Date(e.date), "yyyy-MM-dd") === dateStr
      );
      const oldValue = matched
        ? normalizeTimeFormat(matched.totalHours)
        : "00:00";
      if (newValue !== oldValue) return true;

      const fetchedTaskName = matched?.task || null;
      const currentTaskName = row.task || null;
      if (fetchedTaskName !== currentTaskName) return true;
    }
  }

  return false;
}, [
  mode,
  fetchedData,
  selectedUserID,
  selectedWeekStart,
  localEdits,
  dayDuration,
  dayFormProject,
  editModalData,
  weekdayDates,
  selectedDate,
  projects,
  tasks,
  notes,
  tags,
  fileUrl
]);

  const handleSubmitTimesheet = useCallback(async () => {
    if (!hasCreateUpdateEntries || !hasRaiseApproval) {
      toast.current?.show({
        severity: "error",
        summary: "Permission Denied",
        detail: "You do not have permission to submit timesheet.",
        life: 5500,
      });
      setShowConfirmDialog(false);
      return;
    }

    const { isValid, errors, warnings, exceededFields } = validateTimeLimits();

if (!isValid) {
  if (mode === "Day") {
    toast.current?.show({
      severity: "warn",
      summary: "Daily Limit Exceeded",
      detail: errors.map((error) => error.message).join(" "),
      life: 6000,
    });
  } else {
    setExceededFields(exceededFields || []);
    toast.current?.show({
      severity: "warn",
      summary: "Time Limit Exceeded",
      detail: (
        <div>
            {errors.map((error, idx) => ( 
              <span>{error.message}</span>
            ))}
            {/* Highlighted fields exceed the daily limit of {DAILY_LIMIT_HOURS} hours. */}

        </div>
      ),
      life: 6000,
    });
  }
}


    if (warnings.length > 0) {
      toast.current?.show({
        severity: "warn",
        summary: "Time Limit Warning",
        detail: (
          <div>
            <p>The following limits are exceeded but you may proceed:</p>
            <ul>
              {warnings.map((warning, idx) => (
                <li key={idx}>{warning.message}</li>
              ))}
            </ul>
          </div>
        ),
        life: 6000,
      });
    }

    let totalLoggedMinutes = 0;
    let projectDetails = [];

    if (mode === "Day") {
      if (!dayFormProject || !editModalData?.task || dayDuration === "00:00") {
        toast.current?.show({
          severity: "error",
          summary: "Invalid Input",
          detail: "Please select a project, task, and enter a valid duration.",
          life: 5500,
        });
        return;
      }

      const [h = 0, m = 0] = dayDuration.split(":").map(Number);
      totalLoggedMinutes = h * 60 + m;
      const projectID = projects.find(
        (p) => p.projectName === dayFormProject
      )?.projectID;
      const taskID = tasks.find(
        (t) => t.taskName === editModalData.task && t.projectID === projectID
      )?.taskID;

      projectDetails = [
        {
          project: dayFormProject,
          projectID,
          totalHours: `${h}:${m.toString().padStart(2, "0")}`,
          tasks: [
            {
              task: editModalData.task,
              taskID,
              hours: h,
              minutes: m,
              notes: notes,
              tags: tags,
            },
          ],
        },
      ];
    } else {
      const projectTotals = {};
      const taskDetails = {};

      rows.forEach((row) => {
        if (!row.projectID || !row.taskID) return;
        let rowTotalMinutes = 0;
        days.forEach((day) => {
          const [h = 0, m = 0] = (row[day] || "00:00").split(":").map(Number);
          const minutes = h * 60 + m;
          rowTotalMinutes += minutes;
          if (minutes > 0) {
            if (!taskDetails[row.projectID]) {
              taskDetails[row.projectID] = {};
            }
            if (!taskDetails[row.projectID][row.taskID]) {
              taskDetails[row.projectID][row.taskID] = {
                taskName: row.task,
                totalMinutes: 0,
              };
            }
            taskDetails[row.projectID][row.taskID].totalMinutes += minutes;
          }
        });
        projectTotals[row.projectID] =
          (projectTotals[row.projectID] || 0) + rowTotalMinutes;
      });

      totalLoggedMinutes = Object.values(projectTotals).reduce(
        (sum, minutes) => sum + minutes,
        0
      );

      projectDetails = Object.entries(projectTotals).map(
        ([projectID, minutes]) => {
          const projectName =
            projects.find((p) => p.projectID === projectID)?.projectName ||
            "Unknown Project";
          const hours = Math.floor(minutes / 60);
          const minutesM = minutes % 60;
          const tasksForProject = taskDetails[projectID]
            ? Object.entries(taskDetails[projectID]).map(([taskID, task]) => {
                const taskHours = Math.floor(task.totalMinutes / 60);
                const taskMinutes = task.totalMinutes % 60;
                return {
                  task: task.taskName,
                  taskID,
                  hours: taskHours,
                  minutes: taskMinutes,
                };
              })
            : [];
          return {
            project: projectName,
            projectID,
            totalHours: `${hours}:${minutesM.toString().padStart(2, "0")}`,
            tasks: tasksForProject,
          };
        }
      );
    }

    const totalLoggedHours = Math.floor(totalLoggedMinutes / 60);
    const totalLoggedMinutesRemainder = totalLoggedMinutes % 60;

    setConfirmDetails({
      totalLoggedTime: `${totalLoggedHours}:${totalLoggedMinutesRemainder
        .toString()
        .padStart(2, "0")}`,
      projectDetails,
    });
    setShowConfirmDialog(true);
  }, [
    rows,
    mode,
    dayDuration,
    dayFormProject,
    editModalData,
    notes,
    tags,
    selectedDate,
    selectedWeekStart,
    currentWeek,
    hasCreateUpdateEntries,
    hasRaiseApproval,
    projects,
    tasks,
  ]);
const handleModalSubmitTimesheet = useCallback(async (modalData) => {
  console.log(modalData)
  // First update the row data with modal changes
  if (modalData.rowIndex !== undefined && modalData.field) {
    const updatedRows = rows.map((row, idx) => {
      if (idx === modalData.rowIndex) {
        const projectID = projects.find(p => p.projectName === modalData.project)?.projectID;
        const taskID = tasks.find(t => t.taskName === modalData.task && t.projectID === projectID)?.taskID;
        
        return {
          ...row,
          project: projectID,
          projectID: projectID,
          projectName: modalData.project,
          task: modalData.task,
          taskID: taskID,
          [modalData.field]: modalData.duration,
          total: calculateRowTotal({
            ...row,
            [modalData.field]: modalData.duration,
          }),
        };
      }
      return row;
    });
    
    setRows(updatedRows);
    
    // Update local edits
    const weekKey = selectedWeekStart && !isNaN(new Date(selectedWeekStart).getTime())
      ? format(selectedWeekStart, "yyyy-MM-dd")
      : "";
    setLocalEdits((prev) => ({
      ...prev,
      [weekKey]: {
        ...(prev[weekKey] || {}),
        [modalData.rowIndex]: updatedRows[modalData.rowIndex],
      },
    }));

    // Close the modal
    setEditModalVisible(false);
    
    // Create confirmation details specific to this time entry
    const [h = 0, m = 0] = modalData.duration.split(":").map(Number);
    const totalLoggedMinutes = h * 60 + m;
    const totalLoggedHours = Math.floor(totalLoggedMinutes / 60);
    const totalLoggedMinutesRemainder = totalLoggedMinutes % 60;
    
    const projectID = projects.find(p => p.projectName === modalData.project)?.projectID;
    const taskID = tasks.find(t => t.taskName === modalData.task && t.projectID === projectID)?.taskID;
    
    const singleEntryDetails = {
      totalLoggedTime: `${totalLoggedHours}:${totalLoggedMinutesRemainder.toString().padStart(2, "0")}`,
      projectDetails: [
        {
          project: modalData.project,
          projectID,
          totalHours: `${h}:${m.toString().padStart(2, "0")}`,
          tasks: [
            {
              task: modalData.task,
              taskID,
              hours: h,
              minutes: m,
              notes: modalData.notes || "",
              tags: modalData.tags || [],
              date: modalData.date ? format(new Date(modalData.date), "EEEE, MMMM dd, yyyy") : "",
            },
          ],
        },
      ],
      isModalSubmission: true, // Flag to identify modal submission
      modalData: modalData, // Store modal data for submission
    };
    
    setConfirmDetails(singleEntryDetails);
    setShowConfirmDialog(true);
  }
}, [rows, projects, tasks, selectedWeekStart]);
  const formatFlexibleTimeInput = (value) => {
  const digits = value.replace(/\D/g, ""); // Remove non-digit characters

  if (digits.length === 0) return "00:00";
  if (digits.length === 1) return `00:0${digits}`;
  if (digits.length === 2) return `00:${digits}`;
  if (digits.length === 3)
    return `0${digits.charAt(0)}:${digits.slice(1, 3)}`;
  if (digits.length === 4)
    return `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;

  // If more than 4 digits, truncate and return hh:mm
  return `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
};


const handleConfirmSubmit = useCallback(async () => {
  if (!hasCreateUpdateEntries) {
    toast.current?.show({
      severity: "error",
      summary: "Permission Denied",
      detail: "You do not have permission to create or update time entries.",
      life: 5500,
    });
    setShowConfirmDialog(false);
    return;
  }

  try {
    setTimeout(() => setLoading(true), 100);
    
    if (!accessToken) {
      throw new Error("No access token found. Please log in.");
    }

    const payload = {
      action: "createOrUpdateEntry",
      userID: selectedUserID,
    };

    // Check if this is a modal submission (single time entry)
    if (confirmDetails?.isModalSubmission && confirmDetails?.modalData) {
      const modalData = confirmDetails.modalData;
      const [h = 0, m = 0] = modalData.duration.split(":").map(Number);
      const totalHoursWorked = h + m / 60;
      
      const projectID = projects.find(p => p.projectName === modalData.project)?.projectID;
      const taskID = tasks.find(t => t.taskName === modalData.task && t.projectID === projectID)?.taskID;

      if (!projectID || !taskID) {
        toast.current?.show({
          severity: "error",
          summary: "Invalid Selection",
          detail: "Selected project or task is invalid.",
          life: 5500,
        });
        setShowConfirmDialog(false);
        return;
      }

      // Create description with notes
      let description = ``;
      if (modalData.notes && modalData.notes.trim()) {
        description += `${modalData.notes.trim()}`;
      }

      let descriptionFileBase64 = modalData.descriptionFileBase64||"null";     
      // Handle files if any
      if (modalData.descriptionFileBase64) {
        descriptionFileBase64 = modalData.descriptionFileBase64;
      }
      
console.log(descriptionFileBase64)
// if (files.length > 0) {
//   const file = files[0];
//   try {
//     descriptionFileBase64 = await new Promise((resolve, reject) => {
//       const fileReader = new FileReader();
//       fileReader.onload = (event) => {
//         const base64String = event.target.result.split(",")[1];
//         resolve(`data:${file.type};base64,${base64String}`);
//       };
//       fileReader.onerror = () => reject(new Error("Failed to read file"));
//       fileReader.readAsDataURL(file);
//     });
//   } catch (error) {
//     toast.current?.show({
//       severity: "error",
//       summary: "File Error",
//       detail: "Failed to process the uploaded file.",
//       life: 5500,
//     });
//     setShowConfirmDialog(false);
//     return;
//   }
// }

// Only add to payload if a file was uploaded
if (modalData.descriptionFileBase64) {
  payload.descriptionFileBase64 = descriptionFileBase64;
}


      // Single time entry payload
      payload.entryType = "daily";
      payload.projectID = projectID;
      payload.taskID = taskID;
      payload.date = format(new Date(modalData.date), "yyyy-MM-dd");
      payload.task = modalData.task;
      payload.totalHoursWorked = totalHoursWorked;
      payload.tags = modalData.tags && modalData.tags.length > 0 ? modalData.tags : [];
      payload.notes = description;
      payload.descriptionFileBase64 = descriptionFileBase64;
    }
    // Handle regular timesheet submissions (Day mode)
    else if (mode === "Day") {
      if (!dayFormProject || !editModalData?.task || dayDuration === "00:00") {
        toast.current?.show({
          severity: "error",
          summary: "Invalid Input",
          detail: "Please select a project, task, and enter a valid duration.",
          life: 5500,
        });
        setShowConfirmDialog(false);
        return;
      }

      const [h = 0, m = 0] = dayDuration?.split(":")?.map(Number);
      const totalHoursWorked = h + m / 60;
      const projectID = projects.find((p) => p.projectName === dayFormProject)?.projectID;
      const taskID = tasks.find((t) => t.taskName === editModalData.task && t.projectID === projectID)?.taskID;

      if (!projectID || !taskID) {
        toast.current?.show({
          severity: "error",
          summary: "Invalid Selection",
          detail: "Selected project or task is invalid.",
          life: 5500,
        });
        setShowConfirmDialog(false);
        return;
      }

      let description = ``;
      if (notes.trim()) {
        description += `${notes.trim()}`;
      }

      let descriptionFileBase64;
      if (files.length > 0) {
        const file = files[0];
        try {
          descriptionFileBase64 = await new Promise((resolve, reject) => {
            const fileReader = new FileReader();
            fileReader.onload = (event) => {
              const base64String = event.target.result.split(",")[1];
              resolve(`data:${file.type};base64,${base64String}`);
            };
            fileReader.onerror = () => reject(new Error("Failed to read file"));
            fileReader.readAsDataURL(file);
          });
        } catch (error) {
          toast.current?.show({
            severity: "error",
            summary: "File Error",
            detail: "Failed to process the uploaded file.",
            life: 5500,
          });
          setShowConfirmDialog(false);
          return;
        }
      } else {
        descriptionFileBase64 = `data:text/plain;base64,${btoa(description)}`;
      }

      payload.entryType = "daily";
      payload.projectID = projectID;
      payload.taskID = taskID;
      payload.date = format(selectedDate, "yyyy-MM-dd");
      payload.task = editModalData.task;
      payload.totalHoursWorked = totalHoursWorked;
      payload.tags = tags.length > 0 ? tags : [];
      payload.notes = description;
      payload.descriptionFileBase64 = descriptionFileBase64;
    }
    // Handle regular timesheet submissions (Week mode)
    else {
      const weekStartDate = selectedWeekStart && !isNaN(new Date(selectedWeekStart).getTime())
        ? format(selectedWeekStart, "yyyy-MM-dd")
        : "";
      payload.entryType = "weekly";
      payload.weekStartDate = weekStartDate;
      // payload.tags = [];

      const entries = [];
      rows.forEach((row) => {
        if (!row.projectID || !row.taskID) return;
        if (!days.some((day) => row[day] !== "00:00")) return;

        const dailyHours = {};
        const timeEntryIds = {};

        days.forEach((day, idx) => {
          const dateStr = format(weekdayDates[idx], "yyyy-MM-dd");
          const [h = 0, m = 0] = (row[day] || "00:00").split(":").map(Number);
          const minutes = h * 60 + m;

          if (minutes > 0) {
            const isApproved = (fetchedData || [])
              .flatMap((u) => u.timeEntries || [])
              .some(
                (entry) =>
                  entry.projectID === row.projectID &&
                  entry.taskID === row.taskID &&
                  entry.date &&
                  format(new Date(entry.date), "yyyy-MM-dd") === dateStr &&
                  entry.status &&
                  entry.status.toLowerCase() === "approved"
              );

            if (!isApproved) {
              dailyHours[dateStr] = h + m / 60;
              const matchingEntry = (fetchedData || [])
                .flatMap((u) => u.timeEntries || [])
                .find(
                  (entry) =>
                    entry.projectID === row.projectID &&
                    entry.taskID === row.taskID &&
                    entry.date &&
                    format(new Date(entry.date), "yyyy-MM-dd") === dateStr
                );

              if (matchingEntry?.timeEntryID) {
                timeEntryIds[dateStr] = matchingEntry.timeEntryID;
              }
            }
          }
        });

        if (Object.keys(dailyHours).length === 0) return;

        const description = `Time logged for ${row.task} on project ${row.projectName}.`;
        const descriptionFileBase64 = btoa(description);

        entries.push({
          projectID: row.projectID,
          taskID: row.taskID,
          dailyHours,
          timeEntryIds: Object.keys(timeEntryIds).length > 0 ? timeEntryIds : undefined,
          // description,
          // descriptionFileBase64,
          // tags: [],
        });
      });

      if (entries.length === 0) {
        toast.current?.show({
          severity: "error",
          summary: "Invalid Input",
          detail: "No valid entries with project and task selected.",
          life: 5500,
        });
        setShowConfirmDialog(false);
        return;
      }

      payload.entries = entries;
    }

    const response = await createOrUpdateEntry(accessToken, payload);
    
    if (!response.success) {
      throw new Error(response.message || "Failed to submit timesheet");
    }

    toast.current?.show({
      severity: "success",
      summary: "Success",
      detail: confirmDetails?.isModalSubmission ? "Time entry submitted successfully." : "Timesheet submitted successfully.",
      life: 5500,
    });

    // **DATA RELOAD LOGIC - Only for Week mode**
    if (mode === "Week") {
      lastFetchedWeekRef.current = null; // Clear cache
      
      const reloadStartDate = selectedWeekStart && !isNaN(new Date(selectedWeekStart).getTime())
        ? format(selectedWeekStart, "yyyy-MM-dd")
        : "";
      const reloadEndDate = selectedWeekStart && !isNaN(new Date(selectedWeekStart).getTime())
        ? format(endOfWeek(selectedWeekStart, { weekStartsOn: 1 }), "yyyy-MM-dd")
        : "";

      if (reloadStartDate && reloadEndDate) {
        console.log("🔄 Reloading week data after submission...");
        try {
          await fetchData(reloadStartDate, reloadEndDate, false, selectedUserID);
          console.log("✅ Week data reloaded successfully");
          
          // Force rows rebuild for week mode
          setTimeout(() => {
            setSelectedWeekStart(prev => new Date(prev.getTime()));
          }, 100);
        } catch (reloadError) {
          console.error("❌ Failed to reload week data:", reloadError);
        }
      }
    }

    // **RESET FORM DATA BASED ON SUBMISSION TYPE**
    if (confirmDetails?.isModalSubmission) {
      // Modal submission from week mode - only reload week data
      console.log("Modal submission completed");
      if (mode === "Week") {
        // Data reload already handled above
      }
    } else if (mode === "Day") {
      // **ALWAYS RESET DAY MODE FORM TO FRESH STATE**
      setDayDuration("00:00");
      setDayFormProject(null);
      setEditModalData({ task: null });
      setNotes("");
      setFiles([]);
      setTags([]);
      setFileUrl("")
      console.log("✅ Day mode form reset to fresh state");
    } else {
      // Week mode - clear local edits, let rows rebuild from fresh data
      setLocalEdits((prev) => {
        const weekKey = selectedWeekStart && !isNaN(new Date(selectedWeekStart).getTime())
          ? format(selectedWeekStart, "yyyy-MM-dd")
          : "";
        return { ...prev, [weekKey]: {} };
      });
      console.log("✅ Week mode local edits cleared");
    }

  } catch (error) {
    console.error("❌ Submission error:", error);
    toast.current?.show({
      severity: "error",
      summary: "Error",
      detail: error.message || "Failed to submit time entry.",
      life: 5500,
    });
  } finally {
    setLoading(false);
    setShowConfirmDialog(false);
  }
}, [
  accessToken,
  selectedUserID,
  mode,
  selectedWeekStart,
  selectedDate,
  rows,
  dayFormProject,
  dayDuration,
  editModalData,
  notes,
  tags,
  files,
  projects,
  tasks,
  fetchData,
  hasCreateUpdateEntries,
  fetchedData,
  weekdayDates,
  confirmDetails,
]);

  const handleRaiseApproval = useCallback(async () => {
    if (!hasRaiseApproval) {
      toast.current?.show({
        severity: "error",
        summary: "Permission Denied",
        detail:
          "You do not have permission to raise time entries for approval.",
        life: 5500,
      });
      return;
    }

    if (!timeEntryIDs.length) {
      toast.current?.show({
        severity: "error",
        summary: "No Entries",
        detail: "No time entries available to raise for approval.",
        life: 5500,
      });
      return;
    }

    setShowRaiseApprovalDialog(true);
  }, [hasRaiseApproval, timeEntryIDs]);

  const handleRaiseApprovalConfirm = useCallback(async () => {
    try {
      setTimeout(() => setLoading(true), 100);
      const filteredIDs = fetchedData
        .flatMap((user) => user.timeEntries || [])
        .filter(
          (entry) =>
            timeEntryIDs.includes(entry.timeEntryID) &&
            entry.status.toLowerCase() !== "approved" &&
            entry.status !== "2"
        )
        .map((entry) => entry.timeEntryID);

      if (!filteredIDs.length) {
        toast.current?.show({
          severity: "warn",
          summary: "No Eligible Entries",
          detail: "All selected entries are already approved.",
          life: 5500,
        });
        setShowRaiseApprovalDialog(false);
        return;
      }

      const raisePayload = {
        action: "raise",
        timeEntryIDs: filteredIDs,
      };

      const raiseResponse = await raiseTimeEntries(accessToken, raisePayload);
      if (raiseResponse.status !== 200) {
        throw new Error(
          raiseResponse.message || "Failed to raise time entries"
        );
      }
      if (raiseResponse.status === 200) {
        toast.current?.show({
          severity: "success",
          summary: "Success",
          detail: "Time entries raised for approval successfully.",
          life: 5500,
        });
      }

      setTimeEntryIDs([]);
      setShowRaiseApprovalDialog(false);

      const startDateStr = format(selectedWeekStart, "yyyy-MM-dd");
      const endDateStr = format(
        endOfWeek(selectedWeekStart, { weekStartsOn: 1 }),
        "yyyy-MM-dd"
      );
      lastFetchedWeekRef.current = null;
      await fetchData(startDateStr, endDateStr, mode === "Day");
    } catch (error) {
      toast.current?.show({
        severity: "error",
        summary: "Error",
        detail: error.message || "Failed to raise time entries.",
        life: 5500,
      });
    } finally {
      setLoading(false);
      setShowRaiseApprovalDialog(false);
    }
  }, [
    accessToken,
    timeEntryIDs,
    selectedWeekStart,
    fetchData,
    mode,
    fetchedData,
  ]);

  const handleBackTrackSubmit = useCallback((reason) => {
    toast.current?.show({
      severity: "info",
      summary: "Back-Track Request Submitted",
      detail: "Your request to edit this week has been sent for approval.",
      life: 5500,
    });
  }, []);

const leftToolbarTemplate = useCallback(
    () => (
      <div className="toolbar-left">
        {mode === "Week" && hasCreateUpdateEntries && (
          <Button
            label="Add timesheet"
            icon="pi pi-plus"
            onClick={() => {
              // Check if all existing rows have both project and task selected
              // Utility: Check if a row is complete
const isRowComplete = (row) =>
  row.projectID && row.taskID && row.project && row.task;

const allRowsComplete = rows.every((row, idx) =>
  justUpdatedRowRef.current === idx ? true : isRowComplete(row)
);


if (rows.length > 0 && !allRowsComplete) {
  toast.current?.show({
    severity: "warn",
    summary: "Incomplete Rows",
    detail:
      "Please complete all existing rows (select project and task) before adding a new timesheet row.",
    life: 4000,
  });
  return;
}


              // If all rows are complete or no rows exist, add new row
              const newRows = [...rows, createInitialRow()]
              setRows(newRows)

              const weekKey =
                selectedWeekStart && !isNaN(new Date(selectedWeekStart).getTime())
                  ? format(selectedWeekStart, "yyyy-MM-dd")
                  : ""

              setLocalEdits((prev) => ({
                ...prev,
                [weekKey]: {
                  ...(prev[weekKey] || {}),
                  [newRows.length - 1]: createInitialRow(),
                },
              }))
            }}
            className="toolbar-button"
            disabled={hasEditOtherUserLogs && users.length === 0}
          />
        )}

        {/* Rest of your existing toolbar components remain the same */}
        <WeekRangePicker
          mode={mode}
          onWeekChange={handleWeekChange}
          setWeekdayDates={setWeekdayDates}
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
          setCurrentWeek={setCurrentWeek}
          setLoading={setLoading}
        />

        {hasEditOtherUserLogs && (
          <Dropdown
            filter
            value={selectedUserID}
            options={users.map((u) => ({ label: u.userName, value: u.userID }))}
            onChange={(e) => {
              setSelectedUserID(e.value)
              setSelectedProjectID(null)
              setTasks([])
            }}
            placeholder="Select a User"
            className="user-dropdown"
            itemTemplate={(option) => (
              <div className="dropdown-item">
                <i className="pi pi-users dropdown-icon" />
                <span>{option.label}</span>
              </div>
            )}
            valueTemplate={(option) =>
              option ? (
                <div className="dropdown-item">
                  <i className="pi pi-users dropdown-icon" />
                  <span>{option.label}</span>
                </div>
              ) : (
                <span>Select a user</span>
              )
            }
          />
        )}
      </div>
    ),
    [
      mode,
      currentWeek,
      hasCreateUpdateEntries,
      selectedUserID,
      users,
      selectedWeekStart,
      rows, // Added rows to dependencies
      handleWeekChange,
      selectedDate,
      setSelectedDate,
      setCurrentWeek,
      setLoading,
      toast, // Added toast to dependencies
    ],
  )
  console.log(hasCreateUpdateEntries)
  console.log(hasRaiseApproval)
const rightToolbarTemplate = useCallback(
  () => (
    <div className="toolbar-right">
      {/* Show Submit button based on mode-specific conditions */}
      {(() => {
        if (mode === "Day") {
          // In Day mode: show if project and task are selected AND user has permissions
          return dayFormProject && editModalData?.task && hasCreateUpdateEntries && hasRaiseApproval && hasLoggedTime();
        } else {
          // In Week mode: show if there are logged time entries AND user has permissions
          return hasLoggedTime() && hasCreateUpdateEntries && hasRaiseApproval;
        }
      })() && (
        <Button
          label="Submit Timesheet"
          icon="pi pi-check"
          onClick={handleSubmitTimesheet}
          className="submit-button"
        />
      )}

      {/* Show Raise Approval button based on mode-specific conditions */}
      {(() => {
        if (mode === "Day") {
          // In Day mode: show if project and task are selected AND user has permissions AND no unsaved changes
          return (
            dayFormProject && 
            editModalData?.task && 
            hasRaiseApproval && 
            timeEntryIDs.length > 0 &&
            !hasLoggedTime() // Only show if no unsaved changes
          );
        } else {
          // In Week mode: show if user has permissions AND there are entries to raise AND no unsaved changes
          return (
            hasRaiseApproval && 
            timeEntryIDs.length > 0 && 
            !hasLoggedTime() // Only show if no unsaved changes
          );
        }
      })() && (
        <Button
          label="Raise Approval"
          icon="pi pi-upload"
          severity="info"
          className="toolbar-button"
          onClick={handleRaiseApproval}
          tooltip={hasLoggedTime() ? "Please submit timesheet before raising approval." : ""}
        />
      )}

     <SelectButton
  value={mode}
  onChange={(e) => {
    if (
      e.value &&
      (e.value === "Week" || e.value === "Day") &&
      e.value !== mode
    ) {
      setMode(e.value);
      setExceededFields([]);

      if (e.value === "Day") {
        setDayDuration("00:00");
        setDayFormProject(null);
        setEditModalData({ task: null });
        setNotes("");
        setFiles([]);
        setTags([]);
        setFileUrl("");
        console.log("🔄 Switched to Day mode - form reset");
      }

      if (e.value === "Week") {
        console.log("📅 Switching to Week mode - refetching week data");

        // ✅ Force clean re-fetch of week data
        setFetchedData([]); // Clear day-mode data
        lastFetchedWeekRef.current = null;

        const startDateStr = format(selectedWeekStart, "yyyy-MM-dd");
        const endDateStr = format(
          endOfWeek(selectedWeekStart, { weekStartsOn: 1 }),
          "yyyy-MM-dd"
        );
        fetchData(startDateStr, endDateStr, false, selectedUserID);
      }
    }
  }}
  options={[
    { value: "Week", label: "Week" },
    { value: "Day", label: "Day" },
  ]}
  className="mode-select"
/>

    </div>
  ),
  [
    mode,
    dayFormProject,
    editModalData?.task,
    hasLoggedTime,
    hasCreateUpdateEntries,
    hasRaiseApproval,
    handleSubmitTimesheet,
    timeEntryIDs,
    handleRaiseApproval,
  ]
);

  const columnTotals = calculateColumnTotals();
  const weeklyTotal = calculateWeeklyTotal();
  const footerColumnGroup = (
    <ColumnGroup>
      <Row>
        <Column footer="" style={{ width: "15%" }} />
        <Column footer="Total" style={{ fontWeight: "600", textAlign: "center" }} />
        {days.map((day) => (
          <Column
            key={day}
            footer={columnTotals[day]}
            style={{ fontWeight: "600", textAlign: "center" }}
          />
        ))}
        <Column
          footer={weeklyTotal}
          style={{ fontWeight: "bold", textAlign: "center" }}
        />
        <Column footer="" style={{ width: "50px" }} />
      </Row>
    </ColumnGroup>
  );

  if (!hasViewTimeSummary && !hasViewFilterData) {
    return (
      <div className="track-container">
        <h3>Timesheet Tracking</h3>
        <p>You do not have permission to view timesheet entries.</p>
      </div>
    );
  }

return (
    <div className="track-container">
      <Toolbar
        className="toolbar"
        left={leftToolbarTemplate}
        right={rightToolbarTemplate}
      />
      <Toast ref={toast} />  
{!loading && !usersLoading && users.length === 0 && hasEditOtherUserLogs ? (
  <div className="no-users-container" style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 20px',
    textAlign: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: '12px',
    margin: '20px 0',
    border: '2px dashed #dee2e6'
  }}>
    <div style={{
      backgroundColor: '#e9ecef',
      borderRadius: '50%',
      width: '80px',
      height: '80px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: '24px'
    }}>
      <i className="pi pi-users" style={{
        fontSize: '32px',
        color: '#6c757d'
      }}></i>
    </div>
    <h3 style={{
      color: '#495057',
      marginBottom: '12px',
      fontSize: '24px',
      fontWeight: '600'
    }}>
      No Users Available
    </h3>
    <p style={{
      color: '#6c757d',
      fontSize: '16px',
      lineHeight: '1.5',
      maxWidth: '400px',
      margin: '0'
    }}>
      There are currently no users in the system.</p>
  </div>
) : (
      <div className="timesheets-container">
        {mode === "Week" ? (
          <div className="card">
            {loading || !isDataReady ? (
              <Loading />
            ) : (
              <DataTable
                className="timesheet-table"
                value={rows}
                footerColumnGroup={footerColumnGroup}
                showGridlines
                editMode="cell"
                dataKey="projectID"
                responsiveLayout="scroll"
                scrollable
                scrollHeight="auto"
                rowClassName={() => "row-hover"}
              >
                <Column className="empty-column" style={{ display: "none" }} />
                <Column
                  header="Project"
                  field="project"
                  style={{ width: "15%", minWidth: "150px" }}
                  headerStyle={{
                    backgroundColor: "#f8f9fa",
                    color: "#6c757d",
                    fontWeight: "600",
                    fontSize: "12px",
                    textAlign: "center",
                    padding: "12px 8px",
                  }}
                  body={(rowData, column) =>
                    dropdownEditor(rowData, column, "project")
                  }
                />
                <Column
                  header="Task"
                  field="task"
                  style={{ width: "25%", minWidth: "200px" }}
                  headerStyle={{
                    backgroundColor: "#f8f9fa",
                    color: "#6c757d",
                    fontWeight: "600",
                    fontSize: "12px",
                    textAlign: "center",
                    padding: "12px 8px",
                  }}
                  body={(rowData, column) =>
                    dropdownEditor(rowData, column, "task")
                  }
                />

                {days.map((day, index) => {
  const isToday =
    weekdayDates[index] &&
    format(weekdayDates[index], "yyyy-MM-dd") ===
      format(new Date(), "yyyy-MM-dd");

  return (
    <Column
      key={day}
      field={day}
      className={isToday ? "highlight-day-column" : ""}
      style={{ width: "80px", minWidth: "80px" }}
      headerStyle={{
        backgroundColor: "#f8f9fa",
        color: "#6c757d",
        fontWeight: "600",
        fontSize: "12px",
        textAlign: "center",
        padding: "12px 4px",
      }}
      header={
        <div className={`day-header ${isToday ? "highlight-day-header" : ""}`}>
          {weekdayDates[index] instanceof Date &&
            !isNaN(weekdayDates[index].getTime()) && (
              <span>
                {`${day.substring(0, 3)} ${format(
                  weekdayDates[index],
                  "MMM dd"
                )}`}
              </span>
            )}
        </div>
      }
      body={(rowData, column) =>
        timeEditor({
          rowData,
          options: column,
          field: day,
          disabled: !(rowData.projectID && rowData.task),
        })
      }
    />
  );
})}

                <Column
                  header="Total"
                  field="total"
                  style={{ width: "80px", minWidth: "80px" }}
                  headerStyle={{
                    backgroundColor: "#f8f9fa",
                    color: "#6c757d",
                    fontWeight: "600",
                    fontSize: "12px",
                    textAlign: "center",
                    padding: "12px 8px",
                  }}
                  body={(rowData) => (
                    <span
                      className="time-display"
                      style={{ fontWeight: "600" }}
                    >
                      {rowData.total}
                    </span>
                  )}
                />
                <Column
  style={{ width: "50px", minWidth: "50px" }}
  headerStyle={{ backgroundColor: "#f8f9fa" }}
  body={(rowData, column) =>
    hasDeleteEntries ? ( // ✅ Only show if permission exists
      <div className="delete-button-container">
        <Button
          icon="pi pi-trash"
          className="delete-icon"
          onClick={() => {
            setDeleteRowIndex(column.rowIndex);
            setShowDeleteDialog(true);
          }}
          tooltip="Delete Row"
          tooltipOptions={{ position: "left" }}
          disabled={!currentWeek}
        />
      </div>
    ) : null
  }
/>

              </DataTable>
            )}
          </div>
        ) : (
          <div className="day-mode-container">
            {loading || !isDataReady ? (
              <Loading />
            ) : (
              <div
                className={`day-form ${dragOver ? "drag-over" : ""}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
<div className="day-form-header">
  <h3>
    Log Time for {format(selectedDate, "EEEE, MMMM dd, yyyy")}
    {dayFormProject && editModalData?.task && dayDuration !== "00:00" && (
      <small style={{ color: "#666", fontWeight: "normal", marginLeft: "10px" }}>
        (Editing existing entry)
      </small>
    )}
  </h3>
</div>
                <div className="p-fluid-dayview">
                  <div className="p-field-dayview">
                    <label htmlFor="project">Project</label>
<Dropdown
  filter
  id="project"
  value={dayFormProject}
  options={projects.map((p) => ({
    label: p.projectName,
    value: p.projectName,
  }))}
  onChange={(e) => {
    console.log("📋 Project selected:", e.value);
    setDayFormProject(e.value);
    setEditModalData((prev) => ({ ...prev, task: null }));
    
    // Don't reset form here - let useEffect handle it
    // Only fetch tasks for the new project
    const projectID = projects.find((p) => p.projectName === e.value)?.projectID;
    if (projectID) {
      fetchTasks(selectedUserID, [projectID]);
    }
  }}
  disabled={!currentWeek || !hasCreateUpdateEntries}
  placeholder="Select a project"
  panelFooterTemplate={() => (
    canAddProject && (
      <div className="dropdown-footer">
        <Button
          label="Add New Project"
          icon="pi pi-plus"
          className="p-button-text"
          onClick={() => setShowProjectModal(true)}
          disabled={!currentWeek || !hasCreateUpdateEntries}
        />
      </div>
    )
  )}
/>
                  </div>
                  <div className="p-field-dayview">
                    <label htmlFor="task">Task</label>
<Dropdown
  id="task"
  value={editModalData?.task}
  options={tasks
    .filter((t) =>
      t.projectID === projects.find((p) => p.projectName === dayFormProject)?.projectID
    )
    .map((t) => ({
      label: t.taskName,
      value: t.taskName,
    }))}
  onChange={(e) => {
    console.log("📋 Task selected:", e.value);
    setEditModalData((prev) => ({ ...prev, task: e.value }));
    
    // Don't reset form immediately - let useEffect handle data population
    // The useEffect will populate existing data or reset to defaults if no data found
  }}
  disabled={!dayFormProject || !currentWeek || !hasCreateUpdateEntries}
  placeholder="Select a task"
  panelFooterTemplate={() => (
    canAddTask && (
      <div className="dropdown-footer">
        <Button
          label="Add New Task"
          icon="pi pi-plus"
          className="p-button-text"
          onClick={() => setShowTaskModal(true)}
          disabled={!dayFormProject || !currentWeek || !hasCreateUpdateEntries}
        />
      </div>
    )
  )}
/>
                  </div>
                  <div className="p-field-dayview">
                    <label htmlFor="duration">Duration (hh:mm)</label>
                    <InputMask
                      id="duration"
                      mask="99:99"
                      value={dayDuration}
                      placeholder="hh:mm"
                      slotChar="0"
                      disabled={!currentWeek || !hasCreateUpdateEntries}
                      onChange={(e) => {
                        const value = e.target.value;
                        const [h = 0, m = 0] = value.split(":").map(Number);
                        if (isNaN(h) || isNaN(m) || h > 23 || m > 59) {
                          toast.current?.show({
                            severity: "error",
                            summary: "Invalid Time Entry",
                            detail: "Hours must be 0-23 and minutes 0-59.",
                            life: 3000,
                          });
                          return;
                        }
                        setDayDuration(value);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                          e.preventDefault();
                          const direction = e.key === "ArrowUp" ? "up" : "down";
                          const newValue = adjustTimeBy15Minutes(
                            dayDuration,
                            direction
                          );
                          setDayDuration(newValue);
                        }
                      }}
                    />
                  </div>
                  
                 
                  <div className="p-field-dayview">
                    <label htmlFor="notes">Notes</label>
                    <InputText
                      id="notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add any notes..."
                      disabled={!currentWeek || !hasCreateUpdateEntries}
                    />
                  </div>
                   <div className="p-field-dayview">
                    <label htmlFor="tags">Tags</label>
                    <Chips
                      id="tags"
                      value={tags}
                      onChange={(e) => setTags(e.value)}
                      placeholder="Add tags..."
                      disabled={!currentWeek || !hasCreateUpdateEntries}
                    />
                  </div>
                  <div className="p-field-dayview">
  <label>Attachments</label>
  <div className="file-upload-area">
    <Button
      label="Upload Files"
      icon="pi pi-upload"
      className="p-button-outlined"
      onClick={() => fileInputRef.current?.click()}
      disabled={!currentWeek || !hasCreateUpdateEntries}
    />
    <input
      ref={fileInputRef}
      type="file"
      multiple
      style={{ display: "none" }}
      onChange={handleFileInputChange}
    />
    
    {/* Display existing file URL */}
    {fileUrl && fileUrl.length > 0 && (
      <div className="file-list">
        <div className="file-item">
          <a 
            href={fileUrl} 
            target="_blank" 
            rel="noopener noreferrer" 
            download
            className="file-link"
            style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', color: '#2196F3' }}
          >
            <i className="pi pi-file" style={{ marginRight: '8px' }}></i>
            {getFileNameFromUrl(fileUrl)}
          </a>
          {hasCreateUpdateEntries && (
            <Button
              icon="pi pi-times"
              className="p-button-text p-button-danger"
              onClick={removeFileUrl}
              style={{ marginLeft: '10px' }}
            />
          )}
        </div>
      </div>
    )}
    
    {files.length > 0 && (
      <div className="file-list">
        {files.map((file, index) => (
          <div key={index} className="file-item">
            <span>{file.name}</span>
            <Button
              icon="pi pi-times"
              className="p-button-text p-button-danger"
              onClick={() => removeFile(index)}
              disabled={!currentWeek || !hasCreateUpdateEntries}
            />
          </div>
        ))}
      </div>
    )}
  </div>
</div>
                </div>

                


              </div>
            )}
          </div>
        )}
        <TimeEntryEditModal
  visible={editModalVisible}
  onHide={() => setEditModalVisible(false)}
  onSave={(data) => {
    // Keep the old save functionality for backward compatibility
    if (data.rowIndex !== undefined && data.field) {
      const updatedRows = rows.map((row, idx) => {
        if (idx === data.rowIndex) {
          return {
            ...row,
            project: projects.find(p => p.projectName === data.project)?.projectID || row.project,
            projectID: projects.find(p => p.projectName === data.project)?.projectID || row.projectID,
            projectName: data.project,
            task: data.task,
            taskID: tasks.find(t => t.taskName === data.task && t.projectID === projects.find(p => p.projectName === data.project)?.projectID)?.taskID || row.taskID,
            [data.field]: data.duration,
            total: calculateRowTotal({
              ...row,
              [data.field]: data.duration,
            }),
          };
        }
        return row;
      });
      
      setRows(updatedRows);
      
      const weekKey = selectedWeekStart && !isNaN(new Date(selectedWeekStart).getTime())
        ? format(selectedWeekStart, "yyyy-MM-dd")
        : "";
      setLocalEdits((prev) => ({
        ...prev,
        [weekKey]: {
          ...(prev[weekKey] || {}),
          [data.rowIndex]: updatedRows[data.rowIndex],
        },
      }));
    }
    setEditModalVisible(false);
  }}
  onSubmitTimesheet={handleModalSubmitTimesheet} // New prop
  initialData={editModalData}
  projects={projects}
  tasks={tasks}
  onProjectChange={(projectID) => {
    fetchTasks(selectedUserID, [projectID]);
  }}
  onTaskChange={(taskName) => {
    // Handle task change if needed
  }}
  canAddProject={canAddProject}
  canAddTask={canAddTask}
  onAddProject={() => setShowProjectModal(true)}
  onAddTask={() => setShowTaskModal(true)}
  hasCreateUpdateEntries={hasCreateUpdateEntries}
/>
        <ConfirmDialog
  visible={showConfirmDialog}
  onHide={() => setShowConfirmDialog(false)}
  onConfirm={handleConfirmSubmit}
  header={confirmDetails?.isModalSubmission ? "Confirm Time Entry Submission" : "Confirm Timesheet Submission"}
  message={
    confirmDetails ? (
      <div>
        <p>
          Total Logged Time: <strong>{confirmDetails.totalLoggedTime}</strong>
        </p>
        {confirmDetails.isModalSubmission && (
          <p>
            Date: <strong>{confirmDetails.projectDetails[0]?.tasks[0]?.date}</strong>
          </p>
        )}
        <p>Project Details:</p>
        <ul>
          {console.log(confirmDetails)}
          {confirmDetails.projectDetails.map((proj, idx) => (
            <li key={idx}>
              <strong>{proj.project}</strong>: {proj.totalHours}
              <ul>
                {proj.tasks.map((task, taskIdx) => (
                  <li key={taskIdx}>
                    {task.task}: {task.hours}h {task.minutes}m
                    {task.notes && <p>Notes: {task.notes}</p>}
                    {task.tags?.length > 0 && (
                      <p>Tags: {task.tags.join(", ")}</p>
                    )}
                    {console.log(task)}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <p>
          Are you sure you want to submit this {confirmDetails.isModalSubmission ? "time entry" : "timesheet"}?
        </p>
      </div>
    ) : (
      "Are you sure you want to submit this timesheet?"
    )
  }
/>
        <ConfirmDialog
  visible={showDeleteDialog}
  onHide={() => setShowDeleteDialog(false)}
  onConfirm={async () => {
    setShowDeleteDialog(false);
    if (deleteRowIndex !== null) {
      await deleteRow(deleteRowIndex);
    }
  }}
  header="Confirm Deletion"
  message="Are you sure you want to delete this timesheet row? This action cannot be undone."
  icon="pi pi-exclamation-triangle"
/>

        <ConfirmDialog
          visible={showRaiseApprovalDialog}
          onHide={() => setShowRaiseApprovalDialog(false)}
          onConfirm={handleRaiseApprovalConfirm}
          header="Raise for Approval"
          message="Are you sure you want to raise these time entries for approval?"
        />
        <ProjectModal
          visible={showProjectModal}
          onHide={() => {
            setShowProjectModal(false);
            setSelectedRowIndex(null);
          }}
          onSave={async (projectData) => {
            try {
              setLoading(true);
              const payload = {
                action: "createProject",
                projectName: projectData.projectName,
                projectDescription: projectData.description,
                startDate: projectData.startDate
                  ? format(projectData.startDate, "yyyy-MM-dd")
                  : null,
                endDate: projectData.endDate
                  ? format(projectData.endDate, "yyyy-MM-dd")
                  : null,
                userID: selectedUserID,
              };
              const response = await createProjectTask(accessToken, payload);
              if (response.success) {
                const newProject = {
                  projectID: response.data.projectID,
                  projectName: projectData.projectName,
                  tasks: [],
                };
                setProjects((prev) => [...prev, newProject]);
                if (selectedRowIndex !== null && mode === "Week") {
                  const updatedRows = rows.map((row, idx) =>
                    idx === selectedRowIndex
                      ? {
                          ...row,
                          project: newProject.projectID,
                          projectID: newProject.projectID,
                          projectName: newProject.projectName,
                          task: null,
                          taskID: null,
                        }
                      : row
                  );
                  setRows(updatedRows);
                  setSelectedProjectID(newProject.projectID);
                  const weekKey =
                    selectedWeekStart &&
                    !isNaN(new Date(selectedWeekStart).getTime())
                      ? format(selectedWeekStart, "yyyy-MM-dd")
                      : "";
                  setLocalEdits((prev) => ({
                    ...prev,
                    [weekKey]: {
                      ...(prev[weekKey] || {}),
                      [selectedRowIndex]: updatedRows[selectedRowIndex],
                    },
                  }));
                } else if (mode === "Day") {
                  setDayFormProject(newProject.projectName);
                }
                toast.current?.show({
                  severity: "success",
                  summary: "Success",
                  detail: "Project created successfully.",
                  life: 3000,
                });
              } else {
                throw new Error(response.message || "Failed to create project");
              }
            } catch (error) {
              toast.current?.show({
                severity: "error",
                summary: "Error",
                detail: error.message || "Failed to create project.",
                life: 3000,
              });
            } finally {
              setShowProjectModal(false);
              setSelectedRowIndex(null);
              setLoading(false);
            }
          }}
          optionLoading={loading}
        />
        <TaskModal
          visible={showTaskModal}
          selectedUserID={selectedUserID}
          currentUserID={currentUserID}
          onHide={() => {
            setShowTaskModal(false);
            setSelectedRowIndex(null);
          }}
          onSave={async (taskData) => {
  try {
    setLoading(true);

    const projectID = projects.find(
      (p) =>
        p.projectID === rows[selectedRowIndex]?.projectID ||
        p.projectName === dayFormProject
    )?.projectID;

    if (!projectID) throw new Error("No project selected.");

    const payload = {
      action: "createTask",
      projectID,
      taskName: taskData.taskName,
      taskDescription: taskData.description,
      userID: selectedUserID,
    };

    const response = await createProjectTask(accessToken, payload);

    if (response.status === 201) {
      const newTask = {
        taskID: response.data.taskID,
        taskName: taskData.taskName,
        projectID,
      };

      // ✅ Update tasks list
      // setTasks((prev) => [...prev, newTask]);

      // ✅ Refetch tasks for the current project
      await fetchTasks(selectedUserID, [projectID]);
      
      // ✅ Set the newly created task to the correct row
      if (selectedRowIndex !== null && mode === "Week") {
        const updatedRows = rows.map((row, idx) =>
          idx === selectedRowIndex
            ? {
                ...row,
                task: newTask.taskName,
                taskID: newTask.taskID,
              }
            : row
        );
        justUpdatedRowRef.current = selectedRowIndex;
        setRows(updatedRows);
        setTimeout(() => {
  setSelectedRowIndex(null); // ✅ clears stale index
}, 100);

        const weekKey =
          selectedWeekStart && !isNaN(new Date(selectedWeekStart).getTime())
            ? format(selectedWeekStart, "yyyy-MM-dd")
            : "";

        setLocalEdits((prev) => ({
          ...prev,
          [weekKey]: {
            ...(prev[weekKey] || {}),
            [selectedRowIndex]: updatedRows[selectedRowIndex],
          },
        }));
      } else if (mode === "Day") {
        setEditModalData((prev) => ({
          ...prev,
          task: newTask.taskName,
        }));
      }

      toast.current?.show({
        severity: "success",
        summary: "Success",
        detail: "Task created and assigned successfully.",
        life: 3000,
      });
    } else {
      throw new Error(response.message || "Failed to create task");
    }
  } catch (error) {
    toast.current?.show({
      severity: "error",
      summary: "Error",
      detail: error.message || "Failed to create task.",
      life: 3000,
    });
  } finally {
    setShowTaskModal(false);
    setSelectedRowIndex(null);
    setLoading(false);
  }
}}

          projectID={
            mode === "Week"
              ? rows[selectedRowIndex]?.projectID
              : projects.find((p) => p.projectName === dayFormProject)?.projectID
          }
          optionLoading={loading}
        />
        <BackTrackModal
          visible={showBackTrackModal}
          onHide={() => {
            setShowBackTrackModal(false);
            setBackTrackRowIndex(null);
            setBackTrackField(null);
          }}
          onSubmit={handleBackTrackSubmit}
          weekStart={selectedWeekStart}
        />
      </div>)}
    </div>
  );
};


export default Track; 