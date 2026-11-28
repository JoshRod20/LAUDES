const pad = n => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTES = Array.from({ length: 60 }, (_, i) => pad(i));

/** Selectores de hora (1-12), minutos y AM/PM. value / onChange usan "HH:MM" (24 h). */
export default function TimeField({ label, value, onChange, name }) {
  const [H, M] = (value || "10:00").split(":").map(Number);
  const h24 = H || 0, m = M || 0;
  const h12 = h24 % 12 || 12;
  const pm = h24 >= 12;
  const emit = (hour12, mm, isPM) =>
    onChange({ target: { name, value: `${pad((hour12 % 12) + (isPM ? 12 : 0))}:${pad(mm)}` } });

  return (
    <label className="field">
      <span>{label}</span>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <select aria-label="Hora" value={h12} onChange={e => emit(+e.target.value, m, pm)}>
          {HOURS.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
        <b>:</b>
        <select aria-label="Minutos" value={pad(m)} onChange={e => emit(h12, +e.target.value, pm)}>
          {MINUTES.map(x => <option key={x} value={x}>{x}</option>)}
        </select>
        <select aria-label="AM o PM" value={pm ? "PM" : "AM"} onChange={e => emit(h12, m, e.target.value === "PM")}>
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>
      </div>
    </label>
  );
}