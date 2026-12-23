import { momentLabel } from "../../config/constants";
import { useEffect, useRef, useState } from "react";
import Button from "../ui/Button";
import Empty from "../ui/Empty";
import Field from "../ui/Field";
import ListCard from "../ui/ListCard";
import ToneCapo from "./ToneCapo";
import { useConfirm } from "../../context/ToastContext";
import useNotation from "../../hooks/useNotation";
import { capoText, keyName } from "../../lib/music";
import { byTitle, filterSongs } from "../../lib/text";
import SelectSheet from "../ui/SelectSheet";
import "../../styles/board.css";

const PAGE = 40; // cantos que se muestran de una vez en la hoja

const countText = (n) =>
  n === 0 ? "Sin cantos" : n === 1 ? "1 canto" : `${n} cantos`;

/**
 * "Varios momentos": una tarjeta por momento con sus cantos (guardados y por guardar).
 * Cada canto se despliega para cambiar tono, capotrasto o momento, verlo o quitarlo.
 * "Agregar canto" abre una hoja con buscador y filtro por carpeta y subcarpeta.
 */
export default function MomentBoard({
  moments,
  added, // guardados: [{ ix, songId, moment, key, capo, song }]
  mine, // por guardar: [{ songId, moment, key, capo }]
  songs,
  getSong,
  categories,
  folderName,
  cat,
  sub,
  onFilter, // (clave, valor) para "cat" y "sub"
  onAdd, // (momento, songId)
  onRemovePending, // (song)
  onAdjust, // (songId, cambios)
  onUpdateSaved, // (ix, cambios)
  onRemoveSaved, // (ix)
  onPreview, // ({ id, tone, capo, moment })
  previewOpen,
}) {
  const ask = useConfirm();
  const [notation] = useNotation();
  const [openRow, setOpenRow] = useState(null);
  const [adding, setAdding] = useState(null); // momento de la hoja abierta

  const rows = [
    ...added.map((i) => ({ ...i, id: `s${i.ix}`, saved: true })),
    ...mine.map((i) => ({ ...i, id: `p${i.songId}`, song: getSong(i.songId) })),
  ].filter((r) => r.song);
  // Marcados antes de elegir el momento (o con uno que ya no existe)
  const loose = rows.filter((r) => !r.saved && !moments.includes(r.moment));
  const covered = moments.filter((m) => rows.some((r) => r.moment === m)).length;

  const patch = (r, changes) =>
    r.saved ? onUpdateSaved(r.ix, changes) : onAdjust(r.songId, changes);

  const remove = async (r) => {
    if (r.saved) {
      const ok = await ask({
        title: "Quitar canto",
        message: `“${r.song.title}” se quitará de ${momentLabel(r.moment)}.`,
        confirmLabel: "Quitar",
        danger: true,
      });
      if (!ok) return;
      onRemoveSaved(r.ix);
    } else onRemovePending(r.song);
    setOpenRow(null);
  };

  const renderRow = (r) => {
    const open = openRow === r.id;
    const meta = [
      keyName(r.song, r.key || r.song.key, notation),
      capoText(r.song, r.capo),
      String(r.song.author || "").trim(),
    ]
      .filter(Boolean)
      .join(" · ");
    return (
      <li key={r.id} className={`mb-song${open ? " open" : ""}`}>
        <div className="mb-line">
          <button
            type="button"
            className="mb-name"
            aria-expanded={open}
            onClick={() => setOpenRow(open ? null : r.id)}
          >
            <b>{r.song.title}</b>
            <span className="mu">{meta}</span>
          </button>
          {!r.saved && <span className="mb-new">Por guardar</span>}
          <span className="mb-arrow" aria-hidden="true">
            ▾
          </span>
        </div>
        {open && (
          <div className="mb-panel">
            <ToneCapo
              song={r.song}
              tone={r.key}
              capo={r.capo}
              onTone={(key) => patch(r, { key })}
              onCapo={(capo) => patch(r, { capo })}
              solo
            />
            <Field
              label="Momento"
              as="select"
              value={moments.includes(r.moment) ? r.moment : ""}
              onChange={(e) => {
                patch(r, { moment: e.target.value });
                setOpenRow(null);
              }}
            >
              <option value="" disabled>
                Elige el momento
              </option>
              {moments.map((m) => (
                <option key={m} value={m}>
                  {momentLabel(m)}
                </option>
              ))}
            </Field>
            <div className="mb-actions">
              <button
                type="button"
                onClick={() =>
                  onPreview({ id: r.songId, tone: r.key, capo: r.capo })
                }
              >
                Ver letra
              </button>
              <button type="button" className="dg" onClick={() => remove(r)}>
                Quitar
              </button>
            </div>
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="mb">
      <p className="mb-summary">
        {covered} de {moments.length} momentos con canto
      </p>
      <progress
        className="mb-progress"
        max={moments.length}
        value={covered}
        aria-label="Momentos con canto"
      />
      <div className="mb-grid">
        {loose.length > 0 && (
          <section className="mb-card warn">
            <header>
              <h3>Falta elegir el momento</h3>
              <span className="mu">{countText(loose.length)}</span>
            </header>
            <ul>{loose.map(renderRow)}</ul>
          </section>
        )}
        {moments.map((m) => {
          const list = rows.filter((r) => r.moment === m);
          return (
            <section key={m} className={`mb-card${list.length ? " has" : ""}`}>
              <header>
                <h3>{momentLabel(m)}</h3>
                <span className="mu">{countText(list.length)}</span>
              </header>
              {list.length > 0 && <ul>{list.map(renderRow)}</ul>}
              <button
                type="button"
                className="mb-add"
                onClick={() => setAdding(m)}
                aria-label={`Agregar canto en ${momentLabel(m)}`}
              >
                + Agregar canto
              </button>
            </section>
          );
        })}
      </div>
      {adding && (
        <AddSheet
          moment={adding}
          rows={rows}
          songs={songs}
          categories={categories}
          folderName={folderName}
          cat={cat}
          sub={sub}
          onFilter={onFilter}
          onAdd={onAdd}
          onRemovePending={onRemovePending}
          onPreview={onPreview}
          paused={previewOpen}
          onClose={() => setAdding(null)}
        />
      )}
    </div>
  );
}

/** Hoja para elegir cantos de un momento: buscador, carpeta, subcarpeta y lista. */
function AddSheet({
  moment,
  rows,
  songs,
  categories,
  folderName,
  cat,
  sub,
  onFilter,
  onAdd,
  onRemovePending,
  onPreview,
  paused,
  onClose,
}) {
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const back = useRef(null);
  const listRef = useRef(null);
  const live = useRef({});
  live.current = { paused, onClose };

  const subs = categories.find((c) => c.id === cat)?.subs || [];
  const all = byTitle(
    filterSongs(
      songs.filter(
        (s) => (!cat || s.categoryId === cat) && (!sub || s.subId === sub),
      ),
      q,
    ),
  );
  const count = rows.filter((r) => !r.saved && r.moment === moment).length;

  // Al cambiar la búsqueda o la carpeta, la lista vuelve a empezar arriba
  useEffect(() => {
    setLimit(PAGE);
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [q, cat, sub]);

  useEffect(() => {
    const onKey = (e) =>
      e.key === "Escape" && !live.current.paused && live.current.onClose();
    window.addEventListener("keydown", onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // La hoja se ajusta a lo que deja libre el teclado del celular
    const vv = window.visualViewport;
    const fit = () => {
      back.current?.style.setProperty("--vv-h", `${vv.height}px`);
      back.current?.style.setProperty("--vv-top", `${vv.offsetTop}px`);
    };
    if (vv) {
      fit();
      vv.addEventListener("resize", fit);
      vv.addEventListener("scroll", fit);
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = before;
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
    };
  }, []);

  return (
    <div
      ref={back}
      className="sheet-back mb-back"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="sheet mb-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={`Agregar canto en ${momentLabel(moment)}`}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <h3>{momentLabel(moment)}</h3>
        <div className="mb-filters">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre o letra"
            aria-label="Buscar canto por nombre o letra"
          />
          <div className="ss-pair">
            <SelectSheet
              value={cat}
              onChange={(e) => onFilter("cat", e.target.value)}
              hideLabel label="Carpeta"
            >
              <option value="">Todas las carpetas</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectSheet>
            {subs.length > 0 && (
              <SelectSheet
                value={sub}
                onChange={(e) => onFilter("sub", e.target.value)}
                hideLabel label="Subcarpeta"
              >
                <option value="">Todas las subcarpetas</option>
                {subs.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </SelectSheet>
            )}
          </div>
        </div>
        <p className="mu mb-found" aria-live="polite">
          {all.length === 1 ? "1 resultado" : `${all.length} resultados`}
        </p>
        <div className="mb-list" ref={listRef}>
          {all.slice(0, limit).map((s) => {
            const r = rows.find((x) => x.songId === s.id);
            const here = !!r && !r.saved && r.moment === moment;
            const taken = !!r && !here;
            return (
              <div key={s.id} className="pick">
                <ListCard
                  title={s.title}
                  subtitle={
                    r?.saved
                      ? `Ya está en ${momentLabel(r.moment)}`
                      : taken
                        ? `Marcado en ${momentLabel(r.moment) || "otro momento"}`
                        : [folderName(s), String(s.author || "").trim()]
                            .filter(Boolean)
                            .join(" · ")
                  }
                  badge={keyName(s, here ? r.key : s.key)}
                  selected={here}
                  done={taken}
                  onClick={() =>
                    here ? onRemovePending(s) : onAdd(moment, s.id)
                  }
                />
                <button
                  type="button"
                  className="ib peek"
                  onClick={() =>
                    onPreview({
                      id: s.id,
                      tone: r?.key,
                      capo: r?.capo,
                      moment,
                    })
                  }
                  aria-label={`Ver letra de “${s.title}”`}
                  title="Ver letra"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </button>
              </div>
            );
          })}
          {!all.length && <Empty>No hay cantos que coincidan.</Empty>}
          {all.length > limit && (
            <button
              type="button"
              className="mb-add"
              onClick={() => setLimit(limit + PAGE)}
            >
              Mostrar más
            </button>
          )}
        </div>
        <Button onClick={onClose}>
          {count ? `Listo (${count} en este momento)` : "Cerrar"}
        </Button>
      </div>
    </div>
  );
}