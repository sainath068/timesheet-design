import React, {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
  useEffect,
} from "react";
import { Calendar } from "primereact/calendar";
import { OverlayPanel } from "primereact/overlaypanel";
import { Button } from "primereact/button";

const CalendarPopup = forwardRef(
  (
    {
      value,
      onChange,
      setLoading,
      onSelect,
      onApply,
      onClear,
      mode = "single", // "single" or "range"
    },
    ref
  ) => {
    const overlayRef = useRef(null);
    const [tempRange, setTempRange] = useState(value || null);

    useEffect(() => {
      if (mode === "range") {
        setTempRange(value || null);
      }
    }, [value, mode]);

    useImperativeHandle(ref, () => ({
      toggle: (event) => overlayRef.current.toggle(event),
      hide: () => overlayRef.current.hide(),
    }));

    const handleApply = () => {
      onChange?.({ value: tempRange });
      onApply?.(tempRange);
      overlayRef.current.hide();
    };

    const handleClear = () => {
      setTempRange(null);
      onChange?.({ value: null });
      onClear?.();
      // overlayRef.current.hide();
    };

    return (
      <OverlayPanel ref={overlayRef} className="calendar-overlay">
        <div className="calendar-wrapper">
          <Calendar
            value={mode === "range" ? tempRange : value}
            onChange={(e) => {
              if (mode === "range") {
                setTempRange(e.value);
              } else {
                onChange?.(e);
              }
            }}
            onSelect={(e) => {
              if (mode === "single") {
                setLoading(true);
                onSelect?.(e);
                overlayRef.current.hide();
              }
            }}
            selectionMode={mode === "range" ? "range" : "single"}
            inline
            className="custom-calendar"
          />
          {mode === "range" ? (
            <div
              className="px-3 py-2"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Button
                label="Clear"
                icon="pi pi-times"
                //  className="border border-gray-300  hover:border-blue-500  transition-colors duration-200 px-3 py-2 "
                className="p-button p-component p-button-sm p-button-secondary"
                size="small"
                onClick={handleClear}
              />
              <Button
                label="Apply"
                icon="pi pi-check"
                //  className="border border-gray-300  hover:border-blue-500  transition-colors duration-200 px-3 py-2 "
                className="p-button p-component p-button-sm "
                size="small"
                onClick={handleApply}
              />
            </div>
          ) : null}
        </div>
      </OverlayPanel>
    );
  }
);

export default CalendarPopup;
