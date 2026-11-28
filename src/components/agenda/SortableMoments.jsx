import { useEffect, useState } from "react";
import useDragSort from "../../hooks/useDragSort";

/**
 * Bloques que el coordinador puede acomodar arrastrando el asa del título: se mueve el bloque
 * completo, con su título y todo su contenido. Se usa para los momentos de la misa
 * (Entrada, Gloria, Comunión…) y para las partes de una agenda mixta.
 * Mismo funcionamiento que la lista de carpetas del cancionero.
 *  sections   [{ id, title, body, strong? }]  en el orden mostrado (strong = título de parte, más destacado)
 *  onReorder  recibe los ids en el nuevo orden y devuelve una promesa (rechaza si falla)
 */
export default function SortableMoments({ sections, canEdit, onReorder }) {
  const [dragIds, setDragIds] = useState(null);

  const baseIds = sections.map(s => s.id);
  const key = baseIds.join();
  const ids = dragIds || baseIds;

  // Cuando ya llegó el orden guardado (o cambió la lista), se suelta el orden provisional.
  useEffect(() => {
    if (dragIds && (dragIds.join() === key || dragIds.length !== baseIds.length)) setDragIds(null);
  }, [dragIds, key]); // eslint-disable-line

  const { ref, start, dragging } = useDragSort({
    ids,
    setIds: setDragIds,
    onDrop: next => {
      if (next.join() !== key) Promise.resolve(onReorder(next)).catch(() => setDragIds(null));
    },
  });

  const movable = canEdit && sections.length > 1;
  return ids
    .map(id => sections.find(s => s.id === id))
    .filter(Boolean)
    .map(s => (
      <section key={s.id} ref={ref(s.id)} className={`msec${dragging === s.id ? " dragging" : ""}`}>
        <div className="sechead">
          <h2 className={s.strong ? "strong" : undefined}>{s.title}</h2>
          {movable && (
            <button
              type="button"
              className="grip"
              aria-label={`Mover ${s.title} completo`}
              onPointerDown={e => start(s.id, e)}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M3 6.25h12M3 11.75h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
        {s.body}
      </section>
    ));
}