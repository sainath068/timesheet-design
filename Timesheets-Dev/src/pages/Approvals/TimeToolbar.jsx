import React, { useRef, useState } from "react";
import WeekRangePicker from "../../Components/MonthTracker";
import './TimeToolbar.css';
import { Toolbar } from "primereact/toolbar";
import { Dropdown } from "primereact/dropdown";
import { Button } from "primereact/button";
import { MultiSelect } from "primereact/multiselect";
import { Dialog } from "primereact/dialog";
import { InputTextarea } from "primereact/inputtextarea";
import { Checkbox } from "primereact/checkbox";
import ConfirmDialog from "./ConfirmDialog";
import "primereact/resources/themes/lara-light-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import { useSelector } from "react-redux";
import { approveOrRejectTimeEntry } from "../../Services/Api_Services";
import Loading from "../../Components/Loading";

const TimeToolbar = ({
  selectedRows,
  setSelectedRows, // Added prop
  showConfirmDialog,
  setShowConfirmDialog,
  showRejectDialog,
  setShowRejectDialog,
  rejectComment,
  setRejectComment,
  confirmCheckbox,
  setConfirmCheckbox,
  selectedUsers,
  setSelectedUsers,
  selectTimePeriod,
  setSelectTimePeriod,
  timePeriod,
  startDate,
  endDate,
  setStartDate,
  setEndDate,
  userOptions,
  submissions,
  setSubmissions,
  setSummary,
  refreshData,
  toast,
  exportCSV,
  exportExcel,
  exportPdf,
}) => {
  const calendarRef = useRef(null);
  const calendarToggleRef = useRef(null);
  const multiSelectRef = useRef(null);
  const { accessToken } = useSelector((state) => state.auth);
  const privileges = useSelector((state) => state.auth.privileges || []);
  const hasApproval = privileges.includes("034");
  const hasEditOtherUserLogs = privileges.includes("037");

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedRange, setSelectedRange] = useState();
  const [navigationType, setNavigationType] = useState("dropdown");
  const manualSelectionRef = useRef(false);

  console.log("useroptions in timetoolbar", userOptions);

  

  const selectAll = () => {
    setSelectedUsers(userOptions.map((user) => user.value));
  };

  const clearAll = () => {
    setSelectedUsers([]);
  };

  const closePanel = () => {
    if (multiSelectRef.current) {
      multiSelectRef.current.hide();
    }
  };

  const handleApprove = async () => {
    try {
      console.log("Selected rows for approval:", selectedRows);
      const timeEntryIDs = selectedRows.flatMap((row) => row.pendingIDs);
      const payload = {
        action: "update",
        approvalIDs: timeEntryIDs,
        status: "Approved",
        comment: "",
      };

      const response = await approveOrRejectTimeEntry(accessToken, payload);

      if (response.data) {
        setSubmissions(response.data);
        if (response.data?.summary) {
          setSummary(response.data.summary);
        }
        setShowConfirmDialog(false);
        setSelectedRows([]); // Now defined
        toast.current?.show({
          severity: "success",
          summary: "Success",
          detail: "Time entries approved successfully.",
          life: 3000,
        });
        await refreshData();
      }
    } catch (error) {
      console.error("Error approving time entries:", error);
    }
  };
  const handleReject = async () => {
    try {
      console.log("Selected rows for rejection:", selectedRows);
      const timeEntryIDs = selectedRows.flatMap((row) => row.pendingIDs);

      // Validate comment
      if (!rejectComment || rejectComment.trim() === "") {
        console.error("Rejection comment is required");
        return;
      }

      const payload = {
        action: "update",
        approvalIDs: timeEntryIDs,
        status: "Rejected",
        comment: rejectComment.trim(),
        notifyViaEmail: confirmCheckbox, // Include email notification option
      };

      console.log("Payload for rejection:", payload);
      const response = await approveOrRejectTimeEntry(accessToken, payload);

      if (response.data) {
        setSubmissions(response.data);
        if (response.data?.summary) {
          setSummary(response.data.summary);
        }
        setShowRejectDialog(false);
        setRejectComment("");
        setConfirmCheckbox(false);
        setSelectedRows([]); // Clear selected rows
        await refreshData();
      }
    } catch (error) {
      console.error("Error rejecting time entries:", error);
    }
  };

  const footerTemplate = () => (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "0.5rem 0.75rem",
        borderTop: "1px solid #e5e7eb",
        gap: "0.5rem",
      }}
    >
      <div className="flex gap-2">
        <Button label="Select All" onClick={selectAll} size="small" />
        <Button
          label="Clear"
          onClick={clearAll}
          size="small"
          severity="secondary"
        />
      </div>
      <div>
        <Button
          label="Close"
          onClick={closePanel}
          size="small"
          severity="danger"
        />
      </div>
    </div>
  );

  const dataTypeChangeHandler = (e) => {
    manualSelectionRef.current = true;
    setSelectTimePeriod(e.value);
    handleDropdownClick(e);
  };

  const handleDropdownClick = (e) => {
    const newValue = e.value.name;
    if (newValue === "custom" && calendarToggleRef.current) {
      const fakeEvent = { currentTarget: calendarToggleRef.current };
      calendarRef.current.toggle(fakeEvent);
    }
  };

  const leftToolbarTemplate = () => (
    
    <div className="flex align-items-center gap-2">
      <Dropdown
        value={selectTimePeriod}
        onChange={dataTypeChangeHandler}
        options={timePeriod}
        optionLabel="name"
        placeholder={selectTimePeriod?.name || "Select Time Period"}
        // className="dropdown-timetoolbar"
      />
      <WeekRangePicker
        mode={selectTimePeriod?.name}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        selectedRange={selectedRange}
        setSelectedRange={setSelectedRange}
        navigationType={navigationType}
        setNavigationType={setNavigationType}
        calendarRef={calendarRef}
        calendarToggleRef={calendarToggleRef}
        manualSelectionRef={manualSelectionRef}
        timePeriod={timePeriod}
        selectTimePeriod={selectTimePeriod}
        setSelectTimePeriod={setSelectTimePeriod}
        startDate={startDate}
        endDate={endDate}
        setStartDate={setStartDate}
        setEndDate={setEndDate}
      />
      {hasEditOtherUserLogs && selectedRows?.length === 0 && (
        <MultiSelect
          ref={multiSelectRef}
          value={selectedUsers}
          options={userOptions}
          onChange={(e) => setSelectedUsers(e.value)}
          optionLabel="label"
          optionValue="value"
          placeholder="Select Users"
          filter
          display="chip"
          panelFooterTemplate={footerTemplate}
          className="w-full md:w-20rem"
          style={{ padding: "0.3rem" }}
        />
      )}
    </div>
  );

  // const rightToolbarTemplate = () => {
  //   return hasApproval ? (
  //     <div className="flex align-items-center">
  //       {selectedRows?.length > 0 && (
  //         <div className="flex gap-4">
  //           <Button
  //             label="Approve Pending"
  //             icon="pi pi-check"
  //             className="p-button-success"
  //             onClick={() => setShowConfirmDialog(true)}
  //             size="small"
  //           />
  //           <Button
  //             label="Reject Pending"
  //             icon="pi pi-times"
  //             className="p-button-danger"
  //             onClick={() => setShowRejectDialog(true)}
  //             size="small"
  //           />
  //         </div>
  //       )}
  //     </div>
  //   ) : null;
  // };

  const rightToolbarTemplate = () => (
  <div className="flex align-items-center gap-2">
    {hasApproval && selectedRows?.length > 0 && (
      <div className="flex gap-2">
        <Button
          label="Approve Pending"
          icon="pi pi-check"
          className="p-button-success"
          onClick={() => setShowConfirmDialog(true)}
          size="small"
        />
        <Button
          label="Reject Pending"
          icon="pi pi-times"
          className="p-button-danger"
          onClick={() => setShowRejectDialog(true)}
          size="small"
        />
      </div>
    )}
    { exportExcel && exportCSV && exportPdf  && 
        <>
    <Button
      type="button"
      icon="pi pi-file"
      tooltip="Export CSV"
      tooltipOptions={{ position: "top" }}
      onClick={() => exportCSV(false)}
      className="p-button"
      style={{ padding: "0.5rem" }}
    />
    <Button
      type="button"
      icon="pi pi-file-excel"
      severity="success"
      tooltip="Export Excel"
      tooltipOptions={{ position: "top" }}
      onClick={exportExcel}
      className="p-button"
      style={{ padding: "0.5rem" }}
    />
    <Button
      type="button"
      icon="pi pi-file-pdf"
      severity="warning"
      tooltip="Export PDF"
      tooltipOptions={{ position: "top" }}
      onClick={exportPdf}
      className="p-button"
      style={{ padding: "0.5rem" }}
    />
    </>
    }
  </div>
);

  return (
    <div>
      <Toolbar
        className="toolbar justify-between items-center"
        left={leftToolbarTemplate}
        right={rightToolbarTemplate}
        style={{ border: "none" }}
      />
      <ConfirmDialog
        visible={showConfirmDialog}
        onHide={() => setShowConfirmDialog(false)}
        onConfirm={handleApprove}
        message="Are you sure you want to approve the pending hours for the selected user(s)?"
      />
      <Dialog
        header="Reject Pending Hours"
        visible={showRejectDialog}
        style={{ width: "30vw",padding:0 }}
        onHide={() => setShowRejectDialog(false)}
        footer={() => (
          <div className="flex gap-2">
            <Button
              label="Cancel"
              icon="pi pi-times"
              className="p-button-text"
              onClick={() => setShowRejectDialog(false)}
            />
            <Button
              label="Reject"
              icon="pi pi-check"
              className="p-button-danger"
              disabled={rejectComment.trim() === ""}
              onClick={handleReject} // Use the new handleReject function
            />
          </div>
        )}
      >
        <div className="mt-4">
          <label htmlFor="comment" className="block mb-2 font-semibold">
            Comment 
          </label>
          <InputTextarea
            id="comment"
            value={rejectComment}
            onChange={(e) => setRejectComment(e.target.value)}
            rows={4}
            className="w-full"
          />
        </div>
      </Dialog>
    </div>
  );
};

export default TimeToolbar;
