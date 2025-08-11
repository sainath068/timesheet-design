import React, { useEffect, useRef, useCallback, useState } from "react";
import CalendarPopup from "./calender";
import { Button } from "primereact/button";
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
  isAfter,
  isEqual,
  isWithinInterval,
} from "date-fns";

const WeekRangePicker = ({
  onWeekChange,
  setWeekdayDates,
  mode = "Week",
  selectedDate,
  setSelectedDate,
  setCurrentWeek,
}) => {
  // Derive currentWeekStart from selectedDate
  const currentWeekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const [isCurrentWeek, setIsCurrentWeek] = useState(false);

  const calendarRef = useRef(null);
  const prevWeekStartRef = useRef(currentWeekStart);
  const prevSelectedDateRef = useRef(selectedDate);

  // Use the actual current date
  const today = new Date();
  const isCurrentDate = isSameDay(selectedDate, today);

  const updateWeekData = useCallback(
    (newWeekStart = currentWeekStart) => {
      const hasWeekChanged =
        format(newWeekStart, "yyyy-MM-dd") !==
        format(prevWeekStartRef.current, "yyyy-MM-dd");
      const hasDateChanged =
        mode === "Day" &&
        format(selectedDate, "yyyy-MM-dd") !==
          format(prevSelectedDateRef.current, "yyyy-MM-dd");

      if (mode === "Week" && hasWeekChanged) {
        const weekdays = eachDayOfInterval({
          start: startOfWeek(newWeekStart, { weekStartsOn: 1 }),
          end: endOfWeek(newWeekStart, { weekStartsOn: 1 }),
        }).slice(0, 7);
        setWeekdayDates(weekdays);
        onWeekChange(newWeekStart, weekdays);
        prevWeekStartRef.current = newWeekStart;
      } else if (mode === "Day" && hasDateChanged) {
        onWeekChange(selectedDate, [selectedDate]);
        prevSelectedDateRef.current = selectedDate;
      }
    },
    [currentWeekStart, selectedDate, mode, onWeekChange, setWeekdayDates]
  );

  useEffect(() => {
    updateWeekData();

    // Check if the selected date or week is within the current week
    const checkDate = mode === "Day" ? selectedDate : currentWeekStart;
    const isCurrentOrFutureWeek = isWithinInterval(checkDate, {
      start: startOfWeek(today, { weekStartsOn: 1 }),
      end: endOfWeek(today, { weekStartsOn: 1 }),
    });
    setIsCurrentWeek(isCurrentOrFutureWeek);
    setCurrentWeek(isCurrentOrFutureWeek);
  }, [currentWeekStart, selectedDate, mode, updateWeekData, setCurrentWeek]);

  const handlePrevious = useCallback(() => {
    if (mode === "Day") {
      const newDate = subDays(selectedDate, 1);
      setSelectedDate(newDate);
    } else {
      const newWeekStart = subWeeks(currentWeekStart, 1);
      setSelectedDate(newWeekStart);
      updateWeekData(newWeekStart);
    }
  }, [mode, selectedDate, currentWeekStart, setSelectedDate, updateWeekData]);

  const handleNext = useCallback(() => {
    if (mode === "Day") {
      const newDate = addDays(selectedDate, 1);
      setSelectedDate(newDate);
    } else {
      const newWeekStart = addWeeks(currentWeekStart, 1);
      setSelectedDate(newWeekStart);
      updateWeekData(newWeekStart);
    }
  }, [mode, selectedDate, currentWeekStart, setSelectedDate, updateWeekData]);

  const handleDateChange = useCallback(
    (e) => {
      const pickedDate = e.value;
      if (pickedDate instanceof Date && !isNaN(pickedDate.getTime())) {
        setSelectedDate(pickedDate);
      }
    },
    [setSelectedDate]
  );

  const handleDateSelect = useCallback(
    (e) => {
      handleDateChange(e);
      if (e.view === "date" || !e.view) {
        calendarRef.current?.hide();
      }
    },
    [handleDateChange]
  );

  const handleTodayClick = useCallback(() => {
    const todayWeekStart = startOfWeek(today, { weekStartsOn: 1 });
    setSelectedDate(today);
    setIsCurrentWeek(true);
    updateWeekData(todayWeekStart);
  }, [setSelectedDate, updateWeekData]);

  const isLastWeek = (date) => {
    const thisWeekStart = startOfWeek(today, { weekStartsOn: 1 });
    const lastWeekStart = subWeeks(thisWeekStart, 1);
    const inputWeekStart = startOfWeek(date, { weekStartsOn: 1 });
    return isSameDay(inputWeekStart, lastWeekStart);
  };

  const getWeekLabel = () => {
    if (mode === "Day") {
      return `${format(selectedDate, "EEE, dd MMM yyyy")}`;
    }

    const weekStart = currentWeekStart;
    const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 });

    if (isSameWeek(weekStart, today, { weekStartsOn: 1 })) {
      return `This week, ${format(weekStart, "dd MMM")} → ${format(weekEnd, "dd MMM yyyy")}`;
    } else if (isLastWeek(weekStart)) {
      return `Last week, ${format(weekStart, "dd MMM")} → ${format(weekEnd, "dd MMM yyyy")}`;
    } else {
      return `${format(weekStart, "dd MMM")} → ${format(weekEnd, "dd MMM yyyy")}`;
    }
  };

  // Disable right chevron if in current week (Week mode) or on/after today (Day mode)
  const isNextDisabled =
    mode === "Week"
      ? isSameWeek(currentWeekStart, today, { weekStartsOn: 1 })
      : isEqual(selectedDate, today) || isAfter(selectedDate, today);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0rem",
        flexWrap: "wrap",
      }}
    >
      <Button icon="pi pi-chevron-left" onClick={handlePrevious} text />
      <span
        style={{
          cursor: "pointer",
          padding: "6px 10px",
          border: "1px solid #ccc",
          borderRadius: "6px",
          fontWeight: 500,
        }}
        onClick={(e) => calendarRef.current?.toggle(e)}
      >
        {getWeekLabel()}
      </span>
      <CalendarPopup
        ref={calendarRef}
        value={selectedDate}
        onChange={handleDateChange}
        onSelect={handleDateSelect}
      />
      <Button
        icon="pi pi-chevron-right"
        onClick={handleNext}
        text
        disabled={isNextDisabled}
      />
      {((mode === 'Week' && !isCurrentWeek) || (mode === 'Day' && !isCurrentDate)) && (
  <Button
    label="Today"
    onClick={handleTodayClick}
    style={{ padding: ".5rem" }}
  />
)}


    </div>
  );
};

export default WeekRangePicker;