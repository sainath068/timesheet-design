import React, { useState, useEffect, useRef } from "react";
import CalendarPopup from "./calender";
import { Button } from "primereact/button";
import { OverlayPanel } from "primereact/overlaypanel";

import {
  addWeeks,
  subWeeks,
  addDays,
  subDays,
  startOfWeek,
  endOfWeek,
  isSameWeek,
  isSameDay,
  format,
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
  subMonths,
  addMonths,
  isSameMonth,
} from "date-fns";

const WeekRangePicker = ({
  mode,
  selectedDate,
  setSelectedDate,
  selectedRange,
  setSelectedRange,
  navigationType,
  setNavigationType,
  calendarRef,
  calendarToggleRef,
  manualSelectionRef,
  timePeriod,
  selectTimePeriod,
  setSelectTimePeriod,
  startDate,
  endDate,
  setStartDate,
  setEndDate,
}) => {
  //state variables for navigating in dropdown
  const [currentWeekStart, setCurrentWeekStart] = useState(
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [filterType, setFilterType] = useState("week");
  const [currentMonthStart, setCurrentMonthStart] = useState(
    startOfMonth(new Date())
  );
  //state variables for arrows (< >)
  const navigationTypeRef = useRef("dropdown");

  useEffect(() => {
    navigationTypeRef.current = "dropdown";
    setNavigationType("dropdown");
    switch (mode) {
      case "last week":
        handlePrevious();
        break;
      case "This week":
        handleCurrentDay();
        break;
      case "This month":
        handleThisMonth();
        break;
      case "last month":
        handleLastMonth();
        break;
    }
  }, [mode]);

  useEffect(() => {
    if (!currentWeekStart) return;
    if (isThisWeek(currentWeekStart)) {
      updateTimePeriod("TW");
    } else if (isLastWeek(currentWeekStart)) {
      updateTimePeriod("LW");
    } else {
      // setSelectTimePeriod(timePeriod.find((t) => t.code === "CSTM"));
      updateTimePeriod("CSTM");
    }
    setFilterType("week");
    setSelectedRange(null);
  }, [currentWeekStart]);

  useEffect(() => {
    if (
      (mode == "This month" || mode == "last month" || mode == "custom") &&
      currentMonthStart
    ) {
      if (isThisMonth(currentMonthStart)) {
        setSelectTimePeriod(timePeriod.find((t) => t.code === "TM"));
      } else if (isLastMonth(currentMonthStart)) {
        setSelectTimePeriod(timePeriod.find((t) => t.code === "LM"));
      } else {
        setSelectTimePeriod(timePeriod.find((t) => t.code === "CSTM"));
      }
    }
    setFilterType("month");
    setSelectedRange(null);
  }, [currentMonthStart]);

  useEffect(() => {
    if (!selectTimePeriod) return;
    const { date1: newStart, date2: newEnd } = getDateRange();
    setStartDate(newStart);
    setEndDate(newEnd);
  }, [selectTimePeriod, selectedRange]);

  const getDateRange = () => {
    const code = selectTimePeriod.code;
    const today = new Date();
    let start, end;

    switch (code) {
      case "TW": // This Week
        start = startOfWeek(today, { weekStartsOn: 1 }); // Monday
        end = addDays(start, 6); // Sunday
        break;

      case "LW": // Last Week
        const lastWeek = subWeeks(today, 1);
        start = startOfWeek(lastWeek, { weekStartsOn: 1 });
        end = addDays(start, 6);
        break;

      case "TM": // This Month
        start = startOfMonth(today);
        end = endOfMonth(today);
        break;

      case "LM": // Last Month
        const lastMonth = subMonths(today, 1);
        start = startOfMonth(lastMonth);
        end = endOfMonth(lastMonth);
        break;

      case "CSTM":
        if (
          Array.isArray(selectedRange) &&
          selectedRange.length === 2 &&
          selectedRange[0] &&
          selectedRange[1]
        ) {
          return {
            date1: format(selectedRange[0], "yyyy-MM-dd"),
            date2: format(selectedRange[1], "yyyy-MM-dd"),
          };
        }
        if (filterType === "week" && currentWeekStart) {
          start = currentWeekStart;
          end = addDays(start, 6);
        }
        if (filterType === "month" && currentMonthStart) {
          start = currentMonthStart;
          end = endOfMonth(start);
        }
        break;

      default:
        start = null;
        end = null;
        break;
    }
    return {
      date1: start ? format(start, "yyyy-MM-dd") : null,
      date2: end ? format(end, "yyyy-MM-dd") : null,
    };
  };

  const updateTimePeriod = (timePeriodCode = "") => {
    if (timePeriodCode) {
      setSelectTimePeriod(timePeriod.find((t) => t.code === timePeriodCode));
    }
  };

  const updateNavigationType = (type) => {
    navigationTypeRef.current = type;
    setNavigationType(type);
  };

  const handlePrevious = () => {
    if (navigationTypeRef.current === "manual") {
      manualSelectionRef.current = false;
      setCurrentWeekStart(
        startOfWeek(subWeeks(currentWeekStart, 1), { weekStartsOn: 1 })
      );
    } else {
      const today = new Date();
      setSelectedDate(today);
      setCurrentWeekStart(startOfWeek(subWeeks(today, 1), { weekStartsOn: 1 }));
    }
  };

  const handleCurrentDay = () => {
    const today = new Date();
    setSelectedDate(today);

    setCurrentWeekStart(startOfWeek(today, { weekStartsOn: 1 }));
  };

  const handleLastMonth = () => {
    if (navigationTypeRef.current === "manual") {
      setCurrentMonthStart(startOfMonth(subMonths(currentMonthStart, 1)));
    } else {
      const today = new Date();
      const lastMonthDate = subMonths(today, 1);
      const monthStart = startOfMonth(lastMonthDate);
      setCurrentMonthStart(monthStart);
    }
  };

  const handleThisMonth = () => {
    const today = new Date();
    const monthStart = startOfMonth(today);
    setCurrentMonthStart(monthStart);
  };

  const handleNextMonth = () => {
    if (navigationTypeRef.current === "manual") {
      setCurrentMonthStart(startOfMonth(addMonths(currentMonthStart, 1)));
    }
  };

  const handleNextWeek = () => {
    if (navigationTypeRef.current === "manual") {
      manualSelectionRef.current = false;
      setCurrentWeekStart(
        startOfWeek(addWeeks(currentWeekStart, 1), { weekStartsOn: 1 })
      );
    }
  };

  const handleCustom = () => {
    let start = "";
    let end = "";
    if (selectedRange && selectedRange?.length) {
      start = selectedRange[0];
      end = selectedRange[1];

      return `Custom ${format(start, "MMM - dd - yyyy")} -> ${format(
        end,
        "MMM - dd - yyyy"
      )}`;
    }
    if (filterType === "month") {
      start = currentMonthStart;
      end = endOfMonth(currentMonthStart);

      // setStartDate(start? format(start,'yyyy-MM-dd'):null)
      // setEndDate(end?format(end,'yyyy-MM-dd'):null)

      return `custom ${format(start, "MMM - dd - yyyy")}- ${format(
        end,
        "MMM - dd - yyyy"
      )}`;
    } else if (filterType === "week") {
      start = currentWeekStart;
      end = addDays(currentWeekStart, 6);

      return `Custom week    ${format(start, "MMM - dd - yyyy")} -> ${format(
        end,
        "MMM - dd - yyyy"
      )}`;
    }
  };

  const handleDateChange = (e) => {
    const pickedDate = e.value;
    setSelectedDate(pickedDate);

    if (isThisWeek(pickedDate)) {
      updateTimePeriod("TW");
    } else if (isLastWeek(pickedDate)) {
      updateTimePeriod("LW");
    } else {
      updateTimePeriod("CSTM");
    }

    // Update view
    if (mode === "This week" || mode === "last week") {
      setCurrentWeekStart(startOfWeek(pickedDate, { weekStartsOn: 1 }));
    } else if (mode === "This month" || mode === "last month") {
      setCurrentMonthStart(startOfMonth(pickedDate));
    } else {
      // setCurrentWeekStart(startOfWeek(pickedDate),{weekStartsOn : 1})
    }
  };

  const handleDateSelect = (e) => {
    // Update the selected date
    handleDateChange(e);
    if (e.view === "date" || !e.view) {
      calendarRef.current.hide();
    }
  };

  const isThisWeek = (date) => {
    const thisWeekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
    const inputWeekStart = startOfWeek(date, { weekStartsOn: 1 });
    return isSameDay(inputWeekStart, thisWeekStart);
  };

  const isLastWeek = (date) => {
    const thisWeekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
    const lastWeekStart = subWeeks(thisWeekStart, 1);
    const inputWeekStart = startOfWeek(date, { weekStartsOn: 1 });
    return isSameDay(inputWeekStart, lastWeekStart);
  };

  const isThisMonth = (date) => {
    const today = new Date();
    return isSameMonth(date, today);
  };

  const isLastMonth = (date) => {
    const lastMonthDate = subMonths(new Date(), 1);
    return isSameMonth(date, lastMonthDate);
  };

  const isNextDisabled = () => {
    return (
      selectTimePeriod?.name === "This week" ||
      selectTimePeriod?.name === "This month"
    );
  };

  const getWeekLabel = () => {
    const weekStart = currentWeekStart;
    const weekEnd = addDays(currentWeekStart, 6);

    if (isThisWeek(weekStart, { weekStartsOn: 1 })) {
      return `This Week, ${format(weekStart, "MMM-dd-yyyy")} → ${format(
        weekEnd,
        "MMM-dd-yyyy"
      )}`;
    } else if (isLastWeek(weekStart, { weekStartsOn: 1 })) {
      return `Last Week, ${format(weekStart, "MMM - dd - yyyy")} → ${format(
        weekEnd,
        "MMM - dd - yyyy"
      )}`;
    } else {
      return `${format(weekStart, "MMM - dd - yyyy")} → ${format(
        weekEnd,
        "MMM - dd - yyyy"
      )}`;
    }
  };

 

  const getMonthLabel = () => {
    const monthStart = currentMonthStart;
    const monthEnd = endOfMonth(currentMonthStart);

    if (isThisMonth(monthStart)) {
      return `This month, ${format(
        currentMonthStart,
        "MMM - dd - yyyy"
      ).toUpperCase()}
       -> ${format(monthEnd, "MMM - dd - yyyy").toUpperCase()} `;
    } else if (isLastMonth(monthStart)) {
      return `Last month,
       ${format(monthStart, "MMM - dd - yyyy").toUpperCase()}
      -> ${format(monthEnd, "MMM - dd - yyyy ").toUpperCase()}`;
    } else {
      updateTimePeriod("CSTM");

      return `${format(monthStart, "MMM - dd - yyyy")}- ${format(
        monthEnd,
        "MMM - dd - yyyy"
      )}`;
    }
  };

  const renderLabel = () => {
    if (mode === "This month" || mode === "last month") {
      return getMonthLabel();
    } else if (mode === "This week" || mode === "last week") {
      return getWeekLabel();
    } else if (mode === "custom") {
      return handleCustom();
    }
  };
  const handleArrowprevious = (e) => {
    const weekFilterList = ["This week", "last week", "custom"];
    e.stopPropagation();
    updateNavigationType("manual");
    if (mode === "This month" || mode === "last month") {
      handleLastMonth();
    } else if (weekFilterList.includes(mode)) {
      handlePrevious();
    }

    if (mode === "custom") {
      if (filterType === "week") {
        handlePrevious();
      } else if (filterType === "month") {
        handleLastMonth();
      }
    }
  };

  const handleArrowNext = (e) => {
    //code
    e.stopPropagation();
    updateNavigationType("manual");
    if (mode === "This month" || mode === "last month") {
      handleNextMonth();
    } else if (mode === "This week" || mode === "last week") {
      handleNextWeek();
    }

    if (mode === "custom") {
      if (filterType === "week") {
        handleNextWeek();
      } else if (filterType === "month") {
        handleNextMonth();
      }
    }
  };
  //new code
  const [isHovered, setIsHovered] = useState(false);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "1rem",
        flexWrap: "wrap",
      }}
    >
      {/* <Button icon="pi pi-chevron-left" onClick={handlePrevious} text /> */}

      <div
        ref={calendarToggleRef}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          cursor: "pointer",
          padding: "0px 10px",
          border: `1px solid ${isHovered ? "#007bff" : "#ccc"}`,
          borderRadius: "6px",
          fontWeight: 500,
        }}
        onClick={(e) => {
          e.stopPropagation();
          calendarRef.current.toggle(e);
        }}
        className="flex align-items-center gap-5 "
      >
        <span>
          <Button
            icon="pi pi-chevron-left"
            onClick={(e) => handleArrowprevious(e)}
            text
            style={{ padding: "0.4rem" }}
          />
        </span>

        {renderLabel()}
        <span>
          <Button
            icon="pi pi-chevron-right"
            onClick={(e) => handleArrowNext(e)}
            text
            style={{ padding: "0.4rem" }}
            disabled={isNextDisabled()}
          />
        </span>
      </div>

      {/* <CalendarPopup
        ref={calendarRef}
        value={selectedDate}
        onChange={handleDateChange}
        onSelect={handleDateSelect}
      /> */}
      <CalendarPopup
        ref={calendarRef}
        value={selectedRange}
        onChange={(e) => setSelectedRange(e.value)}
        onApply={(range) => {
          setSelectedRange(range);
        }}
        onClear={() => {
          setSelectedRange(null);
        }}
        mode="range"
      />
    </div>
  );
};

export default WeekRangePicker;
