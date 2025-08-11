import React, { useState, useEffect, useRef } from "react";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { InputMask } from "primereact/inputmask";
import { Button } from "primereact/button";
import { Chips } from "primereact/chips";
import { InputText } from "primereact/inputtext";
import { format } from "date-fns";
import "./addDescModal.css";

const TimeEntryEditModal = ({
  visible,
  onHide,
  onSave, // Keep this for backward compatibility
  onSubmitTimesheet, // New prop for submit functionality
  initialData,
  projects = [],
  tasks = [],
  onProjectChange,
  onTaskChange,
  canAddProject = false,
  canAddTask = false,
  onAddProject,
  onAddTask,
  hasCreateUpdateEntries = true
}) => {
  console.log(initialData)
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [duration, setDuration] = useState("00:00");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState([]);
  const [files, setFiles] = useState([]);
  // New state for file URL from the server (single string)
  const [fileUrl, setFileUrl] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  
  console.log(initialData);
  
  useEffect(() => {
    if (visible && initialData) {
      setSelectedProject(initialData.project || null);
      setSelectedTask(initialData.task || null);
      setDuration(initialData.duration || "00:00");
      setNotes(initialData.notes || "");
      setTags(initialData.tags || []);
      setFiles([]);
      
      // Handle file URL if present (single string)
      setFileUrl(initialData.fileUrl || "");
    }
  }, [visible, initialData]);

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

  const handleFiles = (newFiles) => {
    const fileArray = Array.from(newFiles);
    const validFiles = fileArray.filter((file) => {
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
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
  
  // Function to remove the file URL (clear the string)
  const removeFileUrl = () => {
    setFileUrl("");
  };

  const handleProjectChange = (e) => {
    const projectName = e.value;
    setSelectedProject(projectName);
    setSelectedTask(null); // Reset task when project changes
    
    // Find project ID and call parent handler
    const project = projects.find(p => p.projectName === projectName);
    if (project && onProjectChange) {
      onProjectChange(project.projectID);
    }
  };

  const handleTaskChange = (e) => {
    const taskName = e.value;
    setSelectedTask(taskName);
    
    if (onTaskChange) {
      onTaskChange(taskName);
    }
  };
  const convertFileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const handleSave = async () => {
  if (!selectedProject || !selectedTask || duration === "00:00") {
    return;
  }

  let descriptionFileBase64 = "";

  if (files.length > 0) {
    try {
      // Only take the first file for now (as in the original logic)
      descriptionFileBase64 = await convertFileToBase64(files[0]);
    } catch (error) {
      console.error("File conversion failed:", error);
    }
  }

  const updatedData = {
    ...initialData,
    project: selectedProject,
    task: selectedTask,
    duration,
    notes,
    tags,
    fileUrl,
    ...(descriptionFileBase64 && { descriptionFileBase64 }) // 👈 include only if present
  };
console.log("🔄 Payload being submitted:", updatedData);

  onSubmitTimesheet(updatedData);
};


  const handleCancel = () => {
    setSelectedProject(null);
    setSelectedTask(null);
    setDuration("00:00");
    setNotes("");
    setTags([]);
    setFiles([]);
    setFileUrl(""); // Reset to empty string
    onHide();
  };

  // Get current project ID for filtering tasks
  const currentProjectID = projects.find(p => p.projectName === selectedProject)?.projectID;
  const filteredTasks = tasks.filter(t => t.projectID === currentProjectID);
  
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
  useEffect(() => {
  if (visible && initialData) {
    console.log("🔍 Modal initialData:", initialData);
    console.log("🔍 fileUrl from initialData:", initialData.fileUrl);
    console.log("🔍 All keys in initialData:", Object.keys(initialData));
    
    setSelectedProject(initialData.project || null);
    setSelectedTask(initialData.task || null);
    setDuration(initialData.duration || "00:00");
    setNotes(initialData.notes || "");
    setTags(initialData.tags || []);
    setFiles([]);
    
    // Handle file URL if present (single string)
    const fileUrlValue = initialData.fileUrl || initialData.fileUrls || "";
    console.log("🔍 Setting fileUrl to:", fileUrlValue);
    setFileUrl(fileUrlValue);
  }
}, [visible, initialData]);
// Add this right before the return statement
console.log("🔍 Current fileUrl state:", fileUrl);
console.log("🔍 fileUrl truthy check:", !!fileUrl);
console.log("🔍 fileUrl length:", fileUrl?.length);
  return (
    <Dialog
      header="Edit Time Entry"
      visible={visible}
      modal
      style={{ width: "600px" }}
      onHide={handleCancel}
      className="time-entry-edit-modal"
    >
      <div
        className={`modal-content ${dragOver ? "drag-over" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="p-fluid-modal">
          <div className="p-field-modal">
            <label htmlFor="modal-project">Project</label>
            <Dropdown
              id="modal-project"
              value={selectedProject}
              options={projects.map((p) => ({
                label: p.projectName,
                value: p.projectName,
              }))}
              onChange={handleProjectChange}
              disabled={!hasCreateUpdateEntries}
              placeholder="Select a project"
              filter
              style={{ width: "100%" }}
              panelFooterTemplate={() => (
                canAddProject && (
                  <div className="dropdown-footer">
                    <Button
                      label="Add New Project"
                      icon="pi pi-plus"
                      className="p-button-text"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (onAddProject) onAddProject();
                      }}
                      disabled={!hasCreateUpdateEntries}
                    />
                  </div>
                )
              )}
            />
          </div>
          <div className="p-field-modal">
            <label htmlFor="modal-task">Task</label>
            <Dropdown
              id="modal-task"
              value={selectedTask}
              options={filteredTasks.map((t) => ({
                label: t.taskName,
                value: t.taskName,
              }))}
              onChange={handleTaskChange}
              disabled={!selectedProject || !hasCreateUpdateEntries}
              placeholder="Select a task"
              filter
              style={{ width: "100%" }}
              panelFooterTemplate={() => (
                canAddTask && (
                  <div className="dropdown-footer">
                    <Button
                      label="Add New Task"
                      icon="pi pi-plus"
                      className="p-button-text"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (onAddTask) onAddTask();
                      }}
                      disabled={!selectedProject || !hasCreateUpdateEntries}
                    />
                  </div>
                )
              )}
            />
          </div>
          <div className="p-field-modal">
            <label htmlFor="modal-date">Date</label>
            <InputText
              id="modal-date"
              value={
                initialData?.date && !isNaN(new Date(initialData.date))
                  ? format(new Date(initialData.date), "EEEE, MMMM dd, yyyy")
                  : ""
              }
              disabled
              style={{ width: "100%" }}
            />
          </div>
          <div className="p-field-modal">
            <label htmlFor="modal-duration">Duration (hh:mm)</label>
            <InputMask
              id="modal-duration"
              mask="99:99"
              value={duration}
              placeholder="hh:mm"
              slotChar="0"
              disabled={!hasCreateUpdateEntries}
              onChange={(e) => {
                const value = e.target.value;
                const [h = 0, m = 0] = value.split(":").map(Number);
                if (isNaN(h) || isNaN(m) || h > 23 || m > 59) {
                  return;
                }
                setDuration(value);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                  e.preventDefault();
                  const direction = e.key === "ArrowUp" ? "up" : "down";
                  const newValue = adjustTimeBy15Minutes(duration, direction);
                  setDuration(newValue);
                }
              }}
              style={{ width: "100%" }}
            />
          </div>
          <div className="p-field-modal">
            <label htmlFor="modal-notes">Notes</label>
            <InputText
              id="modal-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any notes..."
              disabled={!hasCreateUpdateEntries}
              style={{ width: "100%" }}
            />
          </div>
          <div className="p-field-modal">
            <label htmlFor="modal-tags">Tags</label>
            <Chips
              id="modal-tags"
              value={tags}
              onChange={(e) => setTags(e.value)}
              placeholder="Add tags..."
              disabled={!hasCreateUpdateEntries}
              style={{ width: "100%" }}
            />
          </div>
          <div className="p-field-modal">
            <label>Attachments</label>
            <div className="file-upload-area">
              <Button
                label="Upload Files"
                icon="pi pi-upload"
                className="p-button-outlined"
                onClick={() => fileInputRef.current?.click()}
                disabled={!hasCreateUpdateEntries}
              />
              <input
                ref={fileInputRef}
                type="file"
                multiple
                style={{ display: "none" }}
                onChange={handleFileInputChange}
              />
              
              {/* Display existing file URL */}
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

              
              {/* Display newly uploaded files */}
              {files.length > 0 && (
                <div className="file-list">
                  {files.map((file, index) => (
                    <div key={`file-${index}`} className="file-item">
                      <span>
                        <i className="pi pi-file mr-2"></i>
                        {file.name}
                      </span>
                      <Button
                        icon="pi pi-times"
                        className="p-button-text p-button-danger"
                        onClick={() => removeFile(index)}
                        disabled={!hasCreateUpdateEntries}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="modal-footer">
        <Button
          label="Cancel"
          icon="pi pi-times"
          className="p-button-text"
          onClick={handleCancel}
        />
        <Button
          label="Submit Timesheet"
          icon="pi pi-check"
          onClick={handleSave}
          disabled={!selectedProject || !selectedTask || duration === "00:00" || !hasCreateUpdateEntries}
        />
      </div>
    </Dialog>
  );
};

export default TimeEntryEditModal;