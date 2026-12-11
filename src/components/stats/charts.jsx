import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/* ───────────── Globo de datos (tooltip) compartido por todas las gráficas ───────────── */

const TipCtx = createContext({ show() {}, hide() {} });

/** content: { title, lines: [{ color?, label, value }] } */
export function TipProvider({ children }) {
  const [tip, setTip] = useState(null);
  const show = useCallback((e, content) => {
    const x = e.clientX ?? e.currentTarget?.getBoundingClientRect().left;
    const y = e.clientY ?? e.currentTarget?.getBoundingClientRect().top;
    setTip({ x, y, content });
  }, []);
  const hide = useCallback(() => setTip(null), []);
  const value = useMemo(() => ({ show, hide }), [show, hide]);
  const flip = tip && tip.x > window.innerWidth - 220;
  return (
    <TipCtx.Provider value={value}>
      {children}
      {tip && (
        <div
          className="st-tip"
          role="status"
          style={{
            left: flip ? tip.x - 14 : tip.x + 14,
            top: Math.max(8, tip.y - 12),
            transform: flip ? "translateX(-100%)" : undefined,
          }}
        >
          {tip.content.title && <b>{tip.content.title}</b>}
          {tip.content.lines.map((l, i) => (
            <div key={i} className="st-tip-l">
              {l.color && <i style={{ background: l.color }} />}
              <span>{l.label}</span>
              <em>{l.value}</em>
            </div>
          ))}
        </div>
      )}
    </TipCtx.Provider>
  );
}
const useTip = () => useContext(TipCtx);

/** Props de ratón, toque y teclado para que un elemento muestre su globo. */
function useHover(content) {
  const { show, hide } = useTip();
  return {
    onMouseEnter: (e) => show(e, content),
    onMouseMove: (e) => show(e, content),
    onMouseLeave: hide,
    onFocus: (e) => show(e, content),
    onBlur: hide,
  };
}

/* ───────────── Contenedor de cada gráfica ───────────── */

/** `table`: { head: [...], rows: [[...]] } para la vista de datos (accesible y sin depender del color). */
export function ChartCard({ title, sub, tools, table, children }) {
  return (
    <section className="card st-card">
      <header className="st-hd">
        <div>
          <h3>{title}</h3>
          {sub && <p className="mu">{sub}</p>}
        </div>
        {tools && <div className="st-tools">{tools}</div>}
      </header>
      {children}
      {table && table.rows.length > 0 && (
        <details className="st-data">
          <summary>Ver datos</summary>
          <div className="st-tbl">
            <table>
              <thead>
                <tr>
                  {table.head.map((h, i) => (
                    <th key={i}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((c, j) => (
                      <td key={j}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}

export function Tile({ value, label, hint, onClick, active }) {
  const inner = (
    <>
      <b>{value}</b>
      <span>{label}</span>
      {hint && <small>{hint}</small>}
    </>
  );
  return onClick ? (
    <button
      type="button"
      className={`st-tile${active ? " on" : ""}`}
      onClick={onClick}
      aria-pressed={!!active}
    >
      {inner}
    </button>
  ) : (
    <div className="st-tile">{inner}</div>
  );
}

/* ───────────── Barras horizontales ───────────── */

function BarRow({ row, max, selected, dim, onSelect, total }) {
  const pct = total ? Math.round((row.value / total) * 100) : null;
  const hover = useHover({
    title: row.label,
    lines: [
      { color: row.color, label: row.unit || "Cantos", value: row.value },
      ...(pct !== null ? [{ label: "Del total", value: `${pct}%` }] : []),
      ...(row.extra || []),
    ],
  });
  const w = max ? (row.value / max) * 100 : 0;
  const Tag = onSelect ? "button" : "div";
  return (
    <Tag
      type={onSelect ? "button" : undefined}
      className={`st-bar${selected ? " on" : ""}${dim ? " dim" : ""}`}
      onClick={onSelect ? () => onSelect(row) : undefined}
      aria-pressed={onSelect ? !!selected : undefined}
      {...hover}
    >
      <span className="st-bar-l">{row.label}</span>
      <span className="st-bar-t">
        <span
          className="st-bar-f"
          style={{
            width: `${Math.max(w, row.value ? 1.5 : 0)}%`,
            background: row.color || "var(--st-1)",
          }}
        />
      </span>
      <span className="st-bar-v">{row.value}</span>
    </Tag>
  );
}

/** rows: [{ id, label, value, color?, extra? }] */
export function BarList({
  rows,
  selectedId,
  onSelect,
  total,
  empty = "Todavía no hay datos.",
}) {
  if (!rows.length) return <p className="mu st-empty">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="st-bars">
      {rows.map((r) => (
        <BarRow
          key={r.id}
          row={r}
          max={max}
          total={total}
          onSelect={onSelect}
          selected={selectedId === r.id}
          dim={selectedId != null && selectedId !== r.id}
        />
      ))}
    </div>
  );
}

/* ───────────── Dona ───────────── */

function Slice({ s, r, C, start, len, selected, dim, onSelect, total }) {
  const hover = useHover({
    title: s.label,
    lines: [
      { color: s.color, label: s.unit || "Cantos", value: s.value },
      { label: "Del total", value: `${Math.round((s.value / total) * 100)}%` },
    ],
  });
  const gap = len > 4 ? 2 : 0;
  return (
    <circle
      cx="100"
      cy="100"
      r={r}
      fill="none"
      stroke={s.color}
      strokeWidth={selected ? 34 : 28}
      strokeDasharray={`${Math.max(len - gap, 0.5)} ${C - Math.max(len - gap, 0.5)}`}
      strokeDashoffset={-start}
      className={`st-slice${dim ? " dim" : ""}`}
      tabIndex={onSelect ? 0 : undefined}
      role={onSelect ? "button" : undefined}
      aria-label={`${s.label}: ${s.value}`}
      aria-pressed={onSelect ? selected : undefined}
      onClick={onSelect ? () => onSelect(s) : undefined}
      onKeyDown={
        onSelect
          ? (e) =>
              (e.key === "Enter" || e.key === " ") &&
              (e.preventDefault(), onSelect(s))
          : undefined
      }
      {...hover}
    />
  );
}

/** slices: [{ id, label, value, color }] — la leyenda va a un lado con los números. */
export function Donut({ slices, selectedId, onSelect, center }) {
  const list = slices.filter((s) => s.value > 0);
  const total = list.reduce((n, s) => n + s.value, 0);
  if (!total) return <p className="mu st-empty">Todavía no hay datos.</p>;
  const r = 66,
    C = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="st-donut">
      <svg
        viewBox="0 0 200 200"
        role="img"
        aria-label="Gráfica de dona"
        className="st-donut-svg"
      >
        <g transform="rotate(-90 100 100)">
          {list.map((s) => {
            const len = (s.value / total) * C;
            const el = (
              <Slice
                key={s.id}
                s={s}
                r={r}
                C={C}
                start={acc}
                len={len}
                total={total}
                onSelect={onSelect}
                selected={selectedId === s.id}
                dim={selectedId != null && selectedId !== s.id}
              />
            );
            acc += len;
            return el;
          })}
        </g>
        {center && (
          <>
            <text x="100" y="104" textAnchor="middle" className="st-donut-big">
              {center.big}
            </text>
            <text x="100" y="124" textAnchor="middle" className="st-donut-sm">
              {center.small}
            </text>
          </>
        )}
      </svg>
      <ul className="st-legend v">
        {list.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              className={`st-lg${selectedId === s.id ? " on" : ""}`}
              onClick={onSelect ? () => onSelect(s) : undefined}
              disabled={!onSelect}
            >
              <i style={{ background: s.color }} />
              <span>{s.label}</span>
              <em>{s.value}</em>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────── Columnas (apiladas o simples) ───────────── */

const niceMax = (v) => {
  if (v <= 4) return 4;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (v <= m * p) return m * p;
  return 10 * p;
};
const topRound = (x, y, w, h, r) => {
  const k = Math.min(r, h, w / 2);
  return `M${x},${y + h}V${y + k}Q${x},${y} ${x + k},${y}H${x + w - k}Q${x + w},${y} ${x + w},${y + k}V${y + h}Z`;
};

function Col({ c, i, x, slot, H, T, scale, series, unit, selected, onSelect }) {
  const total = c.parts.reduce((n, p) => n + p.value, 0);
  const hover = useHover({
    title: c.label,
    lines: [
      ...c.parts
        .filter((p) => p.value)
        .map((p) => ({
          color: p.color,
          label: series[p.id]?.name || unit,
          value: p.value,
        })),
      ...(c.parts.filter((p) => p.value).length > 1
        ? [{ label: "Total", value: total }]
        : []),
    ],
  });
  let y = H + T;
  const bw = Math.min(slot - 10, 36);
  const last = [...c.parts].reverse().find((p) => p.value > 0);
  return (
    <g
      className={`st-col${selected ? " on" : ""}`}
      tabIndex={0}
      role="img"
      aria-label={`${c.label}: ${total}`}
      onClick={onSelect ? () => onSelect(c) : undefined}
      {...hover}
    >
      <rect x={x} y={T} width={slot} height={H} fill="transparent" />
      {c.parts.map((p) => {
        if (!p.value) return null;
        const h = p.value * scale;
        y -= h;
        const d =
          p === last ? topRound(x + (slot - bw) / 2, y, bw, h, 4) : null;
        return d ? (
          <path
            key={p.id}
            d={d}
            fill={p.color}
            stroke="var(--sf)"
            strokeWidth="2"
          />
        ) : (
          <rect
            key={p.id}
            x={x + (slot - bw) / 2}
            y={y}
            width={bw}
            height={h}
            fill={p.color}
            stroke="var(--sf)"
            strokeWidth="2"
          />
        );
      })}
      <text
        x={x + slot / 2}
        y={H + T + 18}
        textAnchor="middle"
        className="st-xl"
      >
        {c.label}
      </text>
    </g>
  );
}

/**
 * data: [{ key, label, parts: [{ id, value, color }] }]
 * series: { [id]: { name } } para el globo de datos.
 */
export function Columns({
  data,
  series = {},
  unit = "Cantos",
  height = 170,
  slot: minSlot = 46,
  selectedKey,
  onSelect,
}) {
  const box = useRef(null);
  const [boxW, setBoxW] = useState(0);
  // En pantallas anchas las columnas se reparten todo el ancho de la tarjeta.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setBoxW(el.clientWidth);
    read();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", read);
      return () => window.removeEventListener("resize", read);
    }
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  if (!data.length) return <p className="mu st-empty">Todavía no hay datos.</p>;
  const slot = Math.max(
    minSlot,
    Math.min(96, Math.floor((boxW - 40) / data.length)) || minSlot,
  );
  const T = 10,
    L = 34,
    B = 26;
  const peak = Math.max(
    ...data.map((c) => c.parts.reduce((n, p) => n + p.value, 0)),
    1,
  );
  const top = niceMax(peak);
  const scale = height / top;
  const W = L + data.length * slot + 6;
  const ticks = [0, 1, 2, 3, 4].map((i) => (top / 4) * i);
  return (
    <div className="st-scroll" ref={box}>
      <svg
        width={W}
        height={height + T + B}
        viewBox={`0 0 ${W} ${height + T + B}`}
        className="st-cols"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={L}
              x2={W}
              y1={T + height - t * scale}
              y2={T + height - t * scale}
              className="st-grid"
            />
            <text
              x={L - 6}
              y={T + height - t * scale + 4}
              textAnchor="end"
              className="st-yl"
            >
              {Number.isInteger(t) ? t : t.toFixed(1)}
            </text>
          </g>
        ))}
        {data.map((c, i) => (
          <Col
            key={c.key}
            c={c}
            i={i}
            x={L + i * slot}
            slot={slot}
            H={height}
            T={T}
            scale={scale}
            series={series}
            unit={unit}
            selected={selectedKey === c.key}
            onSelect={onSelect}
          />
        ))}
      </svg>
    </div>
  );
}

/** Leyenda que también enciende y apaga series. items: [{ id, label, color }] */
export function Legend({ items, hidden = [], onToggle }) {
  return (
    <ul className="st-legend h">
      {items.map((s) => (
        <li key={s.id}>
          <button
            type="button"
            className={`st-lg${hidden.includes(s.id) ? " off" : ""}`}
            aria-pressed={!hidden.includes(s.id)}
            onClick={onToggle ? () => onToggle(s.id) : undefined}
            disabled={!onToggle}
          >
            <i style={{ background: s.color }} />
            <span>{s.label}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
