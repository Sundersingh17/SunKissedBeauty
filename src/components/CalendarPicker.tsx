'use client';

import { useState } from 'react';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function toISODate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function CalendarPicker({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const initial = value ? new Date(value) : today;
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const startWeekday = firstOfMonth.getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: (number | null)[] = [...Array(startWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  function goPrevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(viewYear - 1); } else { setViewMonth(viewMonth - 1); }
  }
  function goNextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(viewYear + 1); } else { setViewMonth(viewMonth + 1); }
  }

  const canGoPrev = new Date(viewYear, viewMonth, 1) > new Date(today.getFullYear(), today.getMonth(), 1);

  return (
    <div className="calendar-picker">
      <div className="calendar-header">
        <button type="button" onClick={goPrevMonth} disabled={!canGoPrev} aria-label="Previous month">‹</button>
        <span>{MONTH_NAMES[viewMonth]} {viewYear}</span>
        <button type="button" onClick={goNextMonth} aria-label="Next month">›</button>
      </div>
      <div className="calendar-grid calendar-daylabels">
        {DAY_LABELS.map((d, i) => <span key={i}>{d}</span>)}
      </div>
      <div className="calendar-grid">
        {cells.map((day, i) => {
          if (day === null) return <span key={i} />;
          const cellDate = new Date(viewYear, viewMonth, day);
          const iso = toISODate(cellDate);
          const isPast = cellDate < today;
          const isSelected = value === iso;
          return (
            <button
              type="button"
              key={i}
              disabled={isPast}
              onClick={() => onChange(iso)}
              className={`calendar-day ${isSelected ? 'selected' : ''} ${isPast ? 'disabled' : ''}`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
