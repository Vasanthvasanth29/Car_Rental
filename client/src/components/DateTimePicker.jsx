// Component providing a customized date and time selector with formatted AM/PM pickers and calendar dropdown modal.
import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { Calendar, Clock, ChevronLeft, ChevronRight, X } from "lucide-react";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS   = ["Su","Mo","Tu","We","Th","Fr","Sa"];

/* ─── Helpers ──────────────────────────────────────────────────────── */
const pad  = (n) => String(n).padStart(2, "0");
const ymd  = (d) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;

/** Parse any ISO string, YYYY-MM-DD, or DB timestamp into a local Date. Returns null if invalid. */
export const parseISO = (str) => {
  if (!str) return null;
  if (typeof str === 'string') {
    const s = str.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      const [y, m, d] = s.split('-').map(Number);
      return new Date(y, m - 1, d);
    }
    const match = s.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/);
    if (match && !s.endsWith('Z')) {
      const [, y, m, d, h, min, sec] = match.map(Number);
      return new Date(y, m - 1, d, h, min, sec || 0);
    }
  }
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
};

export const toDubaiLocalDateTime = (dateStr) => {
  if (!dateStr) return dateStr;
  if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    return dateStr.trim();
  }
  const d = parseISO(dateStr);
  if (!d) return dateStr;
  return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

export const formatDubaiDateTime = (isoStr, dateOnly = false) => {
  return displayStr(isoStr, dateOnly);
};

/** Build display string: DD-MM-YYYY hh:mm AM/PM  or  DD-MM-YYYY */
const displayStr = (isoStr, dateOnly) => {
  const d = parseISO(isoStr);
  if (!d) return "";
  const day   = pad(d.getDate());
  const month = pad(d.getMonth() + 1);
  const year  = d.getFullYear();
  if (dateOnly) return `${day}-${month}-${year}`;
  let h = d.getHours();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  const min = pad(d.getMinutes());
  return `${day}-${month}-${year} ${pad(h)}:${min} ${ampm}`;
};

/** Convert picker state → ISO string the backend expects */
const toISO = (year, month, day, hour12, minute, ampm, dateOnly) => {
  let parsedH = parseInt(hour12, 10);
  if (isNaN(parsedH)) parsedH = 0;
  let h = parsedH % 12;
  if (ampm === "PM") h += 12;
  let parsedM = parseInt(minute, 10);
  if (isNaN(parsedM)) parsedM = 0;
  const d = new Date(year, month, day, dateOnly ? 0 : h, dateOnly ? 0 : parsedM);
  if (dateOnly) return ymd(d);           // "YYYY-MM-DD"
  return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
};

/* ─── Calendar grid builder ─────────────────────────────────────────── */
const buildGrid = (year, month) => {
  const first  = new Date(year, month, 1).getDay();
  const total  = new Date(year, month + 1, 0).getDate();
  const cells  = [];
  for (let i = 0; i < first; i++) cells.push(null);
  for (let d = 1; d <= total; d++) cells.push(d);
  return cells;
};

/* ─── Main Component ─────────────────────────────────────────────────── */
const DateTimePicker = ({
  value      = "",
  onChange,
  dateOnly   = false,
  placeholder,
  minDate    = "",
  maxDate    = "",
  disabled   = false,
  disabledDates = [],
  className  = "",
  name,
  yearNav    = false,
  disablePastTime = false,
  required   = false,
}) => {
  const today = new Date();
  const parsed = parseISO(value);

  /* Picker state */
  const [open, setOpen]       = useState(false);
  const [viewYear, setVY]     = useState(() => parsed?.getFullYear() ?? today.getFullYear());
  const [viewMonth, setVM]    = useState(() => parsed?.getMonth() ?? today.getMonth());
  const [selDay, setSD]       = useState(() => parsed?.getDate() ?? null);
  const [hour12, setH]        = useState(() => {
    if (parsed) return pad(parsed.getHours() % 12 || 12);
    return pad(today.getHours() % 12 || 12);
  });
  const [minute, setMin]      = useState(() => {
    if (parsed) return pad(parsed.getMinutes());
    return pad(today.getMinutes());
  });
  const [ampm, setAmPm]       = useState(() => {
    if (parsed) return parsed.getHours() >= 12 ? "PM" : "AM";
    return today.getHours() >= 12 ? "PM" : "AM";
  });

  const [pickerView, setPickerView] = useState("days");
  const decadeStart = Math.floor(viewYear / 10) * 10;
  const decadeYears = Array.from({ length: 10 }, (_, i) => decadeStart + i);

  const prevDecade = () => setVY(y => y - 10);
  const nextDecade = () => setVY(y => y + 10);

  const wrapRef = useRef(null);
  const popupRef = useRef(null);
  const [popupCoords, setPopupCoords] = useState({ top: 0, left: 0 });

  /* Sync state when value prop changes externally */
  useEffect(() => {
    const d = parseISO(value);
    if (d) {
      setVY(d.getFullYear());
      setVM(d.getMonth());
      setSD(d.getDate());
      let h = d.getHours() % 12 || 12;
      setH(pad(h));
      setMin(pad(d.getMinutes()));
      setAmPm(d.getHours() >= 12 ? "PM" : "AM");
    } else {
      setSD(null);
    }
  }, [value]);

  /* Reset view on open */
  useEffect(() => {
    if (open) {
      setPickerView("days");
      if (!value) {
        const now = new Date();
        setH(pad(now.getHours() % 12 || 12));
        setMin(pad(now.getMinutes()));
        setAmPm(now.getHours() >= 12 ? "PM" : "AM");
      }
    }
  }, [open, value]);

  /* Handle dynamic positioning and outside click */
  useEffect(() => {
    if (!open) return;

    const updatePos = () => {
      if (!wrapRef.current) return;
      const rect = wrapRef.current.getBoundingClientRect();
      const popupEl = popupRef.current;
      const popupHeight = popupEl ? popupEl.offsetHeight : (dateOnly ? 340 : 480);
      const popupWidth = popupEl ? popupEl.offsetWidth : (dateOnly ? 280 : 340);

      let top = rect.bottom + 6;
      if (rect.bottom + popupHeight > window.innerHeight - 12) {
        if (rect.top - popupHeight - 6 > 12) {
          top = rect.top - popupHeight - 6;
        } else {
          top = Math.max(12, window.innerHeight - popupHeight - 12);
        }
      }

      let left = rect.left;
      if (left + popupWidth > window.innerWidth - 12) {
        left = rect.right - popupWidth;
      }
      if (left + popupWidth > window.innerWidth - 12) {
        left = window.innerWidth - popupWidth - 12;
      }
      if (left < 12) left = 12;

      setPopupCoords({ top: Math.round(top), left: Math.round(left) });
    };

    updatePos();
    const frameId = requestAnimationFrame(updatePos);

    const handler = (e) => {
      if (
        wrapRef.current && !wrapRef.current.contains(e.target) &&
        popupRef.current && !popupRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    window.addEventListener("scroll", updatePos, true);
    window.addEventListener("resize", updatePos);
    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener("mousedown", handler);
      window.removeEventListener("scroll", updatePos, true);
      window.removeEventListener("resize", updatePos);
    };
  }, [open, dateOnly]);

  const enforceTimeConstraint = useCallback((day, h, m, ap) => {
    if (!disablePastTime) return [h, m, ap];
    const dStr = `${viewYear}-${pad(viewMonth+1)}-${pad(day)}`;
    const now = new Date();
    const currentTodayStr = ymd(now);
    if (dStr === currentTodayStr) {
      let h24 = parseInt(h, 10) % 12;
      if (ap === "PM") h24 += 12;
      const selectedTime = h24 * 60 + parseInt(m, 10);
      const currentTime = now.getHours() * 60 + now.getMinutes();

      if (selectedTime < currentTime) {
        let currH = now.getHours();
        const currAp = currH >= 12 ? "PM" : "AM";
        currH = currH % 12 || 12;
        return [pad(currH), pad(now.getMinutes()), currAp];
      }
    }
    return [h, m, ap];
  }, [viewYear, viewMonth, disablePastTime]);

  /* Emit value upward */
  const emit = useCallback((day, h, m, ap) => {
    const [validH, validM, validAp] = enforceTimeConstraint(day, h, m, ap);
    if (validH !== h || validM !== m || validAp !== ap) {
      setH(validH);
      setMin(validM);
      setAmPm(validAp);
    }
    const iso = toISO(viewYear, viewMonth, day, validH, validM, validAp, dateOnly);
    onChange && onChange(iso);
  }, [viewYear, viewMonth, dateOnly, onChange, enforceTimeConstraint]);

  const handleDayClick = (day) => {
    const dateStr = `${viewYear}-${pad(viewMonth+1)}-${pad(day)}`;
    if (minDate && dateStr < minDate) return;
    if (maxDate && dateStr > maxDate) return;
    setSD(day);
    emit(day, hour12, minute, ampm);
    if (dateOnly) setOpen(false);
  };

  const handleHour   = (v) => { setH(v);   selDay && emit(selDay, v, minute, ampm); };
  const handleMin    = (v) => { setMin(v);  selDay && emit(selDay, hour12, v, ampm); };
  const handleAmPm   = (v) => { setAmPm(v); selDay && emit(selDay, hour12, minute, v); };

  const prevMonth = () => { if (viewMonth === 0) { setVY(y=>y-1); setVM(11); } else setVM(m=>m-1); };
  const nextMonth = () => { if (viewMonth === 11) { setVY(y=>y+1); setVM(0); } else setVM(m=>m+1); };

  const todayStr  = ymd(today);
  const selStr    = selDay ? `${viewYear}-${pad(viewMonth+1)}-${pad(selDay)}` : "";
  const cells     = buildGrid(viewYear, viewMonth);

  const triggerStyle = {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    background: "rgba(15, 23, 42, 0.55)",
    border: "1px solid rgba(255, 255, 255, 0.08)",
    borderRadius: "8px",
    padding: "9px 14px",
    cursor: disabled ? "not-allowed" : "pointer",
    color: value ? "#ffffff" : "#64748b",
    fontSize: "14px",
    width: "100%",
    minWidth: dateOnly ? "145px" : "210px",
    whiteSpace: "nowrap",
    transition: "all 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
    opacity: disabled ? 0.5 : 1,
    userSelect: "none",
  };

  const popupStyle = {
    position: "fixed",
    zIndex: 9999999,
    top: popupCoords.top,
    left: popupCoords.left,
    background: "#ffffff",
    border: "1.5px solid #a855f7",
    borderRadius: "14px",
    boxShadow: "0 10px 30px rgba(168, 85, 247, 0.15)",
    padding: "10px 12px",
    minWidth: dateOnly ? "230px" : "270px",
    maxWidth: dateOnly ? "240px" : "280px",
    animation: "dtpFadeIn 0.18s ease",
  };

  return (
    <>
      <style>{`
        @keyframes dtpFadeIn {
          from { opacity:0; transform:translateY(-6px); }
          to   { opacity:1; transform:translateY(0); }
        }
        .dtp-day:not(.dtp-day-selected):hover { background: rgba(168, 85, 247, 0.08) !important; color:#a855f7 !important; }
        .dtp-trigger:hover {
          background: rgba(15, 23, 42, 0.75) !important;
          border-color: rgba(168, 85, 247, 0.45) !important;
        }
        .dtp-trigger:focus, .dtp-trigger:focus-within {
          border-color: #a855f7 !important;
          box-shadow: 0 0 0 0.25rem rgba(168, 85, 247, 0.25) !important;
          background: rgba(15, 23, 42, 0.9) !important;
          outline: none;
        }
        .dtp-time-input::-webkit-inner-spin-button, 
        .dtp-time-input::-webkit-outer-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        .dtp-time-input {
          -moz-appearance: textfield;
        }
      `}</style>
      <div ref={wrapRef} style={{ position: "relative", width: "100%" }} className={className}>
        {required && (
          <input
            type="text"
            required={true}
            value={value}
            onChange={() => {}}
            onFocus={() => !disabled && setOpen(true)}
            style={{ position: "absolute", opacity: 0, height: "1px", width: "1px", top: "50%", left: "50%", zIndex: -1 }}
          />
        )}
        {/* Trigger */}
        <div
          className="dtp-trigger"
          style={triggerStyle}
          onClick={() => !disabled && setOpen(o => !o)}
          tabIndex={disabled ? -1 : 0}
          role="button"
          aria-label={name}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setOpen(o=>!o); }}
        >
          {dateOnly
            ? <Calendar size={14} color="#a855f7" style={{flexShrink:0}} />
            : <Clock    size={14} color="#a855f7" style={{flexShrink:0}} />}
          <span style={{flex:1}}>
            {value ? displayStr(value, dateOnly) : (placeholder || (dateOnly ? "DD-MM-YYYY" : "DD-MM-YYYY hh:mm AM/PM"))}
          </span>
          {value && !disabled && (
            <span
              onClick={(e) => { e.stopPropagation(); onChange && onChange(""); setSD(null); }}
              style={{ color:"#64748b", cursor:"pointer", lineHeight:1 }}
              title="Clear"
            ><X size={13}/></span>
          )}
        </div>
        {/* Popup Rendered via Portal */}
        {open && createPortal(
          <div ref={popupRef} style={popupStyle} className="dtp-popup">
            {/* Month/decade nav */}
            <div style={{display:"grid",gridTemplateColumns: pickerView === "days" ? "repeat(7,1fr)" : "auto 1fr auto",alignItems:"center",marginBottom:"8px"}}>
              <button onClick={pickerView === "days" ? prevMonth : prevDecade} style={{gridColumn:"1",justifySelf:"center",background:"none",border:"none",color:"#64748b",cursor:"pointer",padding:"2px",borderRadius:"4px",lineHeight:1}} aria-label={pickerView === "days" ? "Prev month" : "Prev decade"}><ChevronLeft size={14}/></button>
              <div style={{ gridColumn: pickerView === "days" ? "2 / 7" : "2", display: "flex", gap: "2px", alignItems: "center", justifyContent: "center" }}>
                {pickerView === "days" && (
                  <select
                    value={viewMonth}
                    onChange={(e) => setVM(parseInt(e.target.value, 10))}
                    style={{
                      height: "24px",
                      lineHeight: "24px",
                      boxSizing: "border-box",
                      fontWeight: "700",
                      fontSize: "12px",
                      color: "#0f172a",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      outline: "none",
                      textAlign: "center",
                      textAlignLast: "center",
                      padding: "0 14px 0 4px",
                      margin: 0,
                      minWidth: "90px",
                      verticalAlign: "middle"
                    }}
                  >
                    {MONTHS.map((m, idx) => (
                      <option key={idx} value={idx}>{m}</option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => setPickerView(v => v === "days" ? "years" : "days")}
                  style={{
                    height: "24px",
                    lineHeight: "20px",
                    boxSizing: "border-box",
                    fontWeight: "700",
                    fontSize: "12px",
                    color: "#0f172a",
                    background: pickerView === "years" ? "rgba(168, 85, 247, 0.1)" : "none",
                    border: "none",
                    cursor: "pointer",
                    outline: "none",
                    padding: "2px 6px",
                    borderRadius: "4px",
                    whiteSpace: "nowrap",
                    verticalAlign: "middle"
                  }}
                  title="Choose year"
                >
                  {pickerView === "days" ? viewYear : `${decadeStart} – ${decadeStart + 9}`}
                </button>
              </div>
              <button onClick={pickerView === "days" ? nextMonth : nextDecade} style={{gridColumn: pickerView === "days" ? "7" : "3",justifySelf:"center",background:"none",border:"none",color:"#475569",cursor:"pointer",padding:"2px",borderRadius:"4px",lineHeight:1}} aria-label={pickerView === "days" ? "Next month" : "Next decade"}><ChevronRight size={14}/></button>
            </div>
            {/* Decade / year grid */}
            {pickerView === "years" && (
              <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:"6px",padding:"4px 0 6px"}}>
                {decadeYears.map(yr => {
                  const isSel = yr === viewYear;
                  return (
                    <div
                      key={yr}
                      className={isSel ? "" : "dtp-day"}
                      onClick={() => { setVY(yr); setPickerView("days"); }}
                      style={{
                        textAlign: "center", padding: "8px 4px", borderRadius: "6px", fontSize: "12px",
                        cursor: "pointer",
                        fontWeight: isSel ? "700" : "500",
                        color: isSel ? "#ffffff" : "#334155",
                        background: isSel ? "#2563eb" : "transparent",
                        border: isSel ? "1px solid #2563eb" : "1px solid transparent",
                        transition: "all 0.15s",
                      }}
                    >{yr}</div>
                  );
                })}
              </div>
            )}
            {/* Day headers */}
            {pickerView === "days" && (
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:"2px",marginBottom:"4px"}}>
              {DAYS.map(d=>(
                <div key={d} style={{textAlign:"center",fontSize:"10px",fontWeight:"600",color:"#475569",padding:"2px 0"}}>{d}</div>
              ))}
            </div>
            )}
            {/* Day cells */}
            {pickerView === "days" && (
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:"2px"}}>
              {cells.map((day, i) => {
                if (!day) return <div key={i}/>;
                const dStr = `${viewYear}-${pad(viewMonth+1)}-${pad(day)}`;
                const isTod = dStr === todayStr;
                const isSel = selStr ? (dStr === selStr) : (parsed ? dStr === ymd(parsed) : false);
                const isBooked = (Array.isArray(disabledDates) && disabledDates.includes(dStr)) || (typeof disabledDates === 'function' && disabledDates(dStr));
                const isOutOfRange = (minDate && dStr < minDate) || (maxDate && dStr > maxDate);
                const isDis = isBooked || isOutOfRange;
                return (
                  <div
                    key={i}
                    className={isDis ? "" : (isSel ? "dtp-day dtp-day-selected" : "dtp-day")}
                    onClick={() => !isDis && handleDayClick(day)}
                    style={{
                      textAlign:"center", padding:"4px 0", height: "26px", width: "26px", margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "center", borderRadius:"6px", fontSize:"11px",
                      cursor: isDis ? "not-allowed" : "pointer",
                      color: isBooked ? "#ef4444" : isOutOfRange ? "#94a3b8" : isSel ? "#ffffff" : isTod ? "#2563eb" : "#334155",
                      background: isBooked ? "rgba(239, 68, 68, 0.12)" : isOutOfRange ? "rgba(148, 163, 184, 0.08)" : isSel ? "#2563eb" : isTod ? "rgba(59,130,246,0.08)" : "transparent",
                      textDecoration: isBooked ? "line-through" : "none",
                      opacity: isOutOfRange ? 0.65 : 1,
                      fontWeight: isSel || isTod ? "700" : "500",
                      border: isBooked ? "1px solid rgba(239,68,68,0.3)" : isOutOfRange ? "1px solid rgba(148, 163, 184, 0.15)" : isTod && !isSel ? "1px solid rgba(59,130,246,0.35)" : "1px solid transparent",
                      transition: "all 0.15s",
                    }}
                  >{day}</div>
                );
              })}
            </div>
            )}
            {/* Time picker */}
            {!dateOnly && pickerView === "days" && (
              <>
                <div style={{height:"1px",background:"#e2e8f0",margin:"8px 0 6px 0"}}/>
                <div style={{display:"flex",alignItems:"center",gap:"6px",justify:"center"}}>
                  <Clock size={12} color="#3b82f6" style={{flexShrink:0}}/>
                  <span style={{fontSize:"10px",color:"#64748b",marginRight:"2px"}}>Time</span>
                  <div style={{display:"flex",gap:"4px",background:"#f8fafc",borderRadius:"6px",padding:"4px 8px",border:"1px solid #cbd5e1", alignItems: "center"}}>
                    <input
                      className="dtp-time-input"
                      type="text"
                      inputMode="numeric"
                      value={hour12}
                      onFocus={(e) => e.target.select()}
                      onClick={(e) => e.target.select()}
                      onChange={(e) => {
                        let raw = e.target.value.replace(/\D/g, '');
                        if (raw === '') {
                          handleHour('');
                          return;
                        }
                        let num = parseInt(raw, 10);
                        let val = raw;
                        if (num > 12) {
                          val = raw.slice(-1);
                        } else if (raw.length > 2) {
                          val = raw.slice(-2);
                        }
                        handleHour(val);
                      }}
                      onBlur={(e) => {
                        let num = parseInt(e.target.value, 10);
                        if (isNaN(num) || num < 1) num = 12;
                        if (num > 12) num = 12;
                        handleHour(pad(num));
                      }}
                      style={{ height: "26px", boxSizing: "border-box", margin: 0, width: "32px", textAlign: "center", border: "1px solid #cbd5e1", borderRadius: "4px", fontSize: "12px", padding: "0", background: "#fff", outline: "none", color: "#0f172a", fontWeight: "600" }}
                    />
                    <div style={{color:"#475569",fontWeight:"700",fontSize:"14px",padding:"0 1px", lineHeight: "26px"}}>:</div>
                    <input
                      className="dtp-time-input"
                      type="text"
                      inputMode="numeric"
                      value={minute}
                      onFocus={(e) => e.target.select()}
                      onClick={(e) => e.target.select()}
                      onChange={(e) => {
                        let raw = e.target.value.replace(/\D/g, '');
                        if (raw === '') {
                          handleMin('');
                          return;
                        }
                        let num = parseInt(raw, 10);
                        let val = raw;
                        if (num > 59) {
                          val = raw.slice(-1);
                        } else if (raw.length > 2) {
                          val = raw.slice(-2);
                        }
                        handleMin(val);
                      }}
                      onBlur={(e) => {
                        let num = parseInt(e.target.value, 10);
                        if (isNaN(num) || num < 0) num = 0;
                        if (num > 59) num = 59;
                        handleMin(pad(num));
                      }}
                      style={{ height: "26px", boxSizing: "border-box", margin: 0, width: "32px", textAlign: "center", border: "1px solid #cbd5e1", borderRadius: "4px", fontSize: "12px", padding: "0", background: "#fff", outline: "none", color: "#0f172a", fontWeight: "600" }}
                    />
                    <div style={{width:"1px",height:"18px",background:"#e2e8f0",margin:"0 2px"}}/>
                    <select
                      value={ampm}
                      onChange={(e) => handleAmPm(e.target.value)}
                      style={{ height: "26px", boxSizing: "border-box", margin: 0, border: "1px solid #cbd5e1", borderRadius: "4px", fontSize: "12px", padding: "0 4px", background: "#fff", outline: "none", color: "#0f172a", fontWeight: "600", cursor: "pointer" }}
                    >
                      <option style={{ background: "#fff", color: "#0f172a" }} value="AM">AM</option>
                      <option style={{ background: "#fff", color: "#0f172a" }} value="PM">PM</option>
                    </select>
                  </div>
                </div>
              </>
            )}
            {/* Done button */}
            {pickerView === "days" && (
            <button
              onClick={() => {
                if (!selDay) {
                  const tYear = today.getFullYear();
                  const tMonth = today.getMonth();
                  const tDay = today.getDate();
                  setVY(tYear);
                  setVM(tMonth);
                  setSD(tDay);

                  let finalH = hour12;
                  let finalM = minute;
                  let finalAp = ampm;

                  if (!dateOnly) {
                    const [validH, validM, validAp] = enforceTimeConstraint(tDay, hour12, minute, ampm);
                    finalH = validH; finalM = validM; finalAp = validAp;
                    if (validH !== hour12 || validM !== minute || validAp !== ampm) {
                      setH(validH); setMin(validM); setAmPm(validAp);
                    }
                  }

                  let h24 = parseInt(finalH, 10) % 12;
                  if (finalAp === "PM") h24 += 12;
                  const d = new Date(tYear, tMonth, tDay, dateOnly ? 0 : h24, dateOnly ? 0 : parseInt(finalM, 10));
                  const iso = dateOnly ? ymd(d) : `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
                  onChange && onChange(iso);
                }
                setOpen(false);
              }}
              style={{width:"100%",marginTop:"8px",padding:"5px",borderRadius:"6px",border:"none",background:"#1e40af",color:"#fff",fontSize:"11px",fontWeight:"600",cursor:"pointer",letterSpacing:"0.5px"}}>
              Done
            </button>
            )}
          </div>,
          document.body
        )}
      </div>
    </>
  );
};

export default DateTimePicker;