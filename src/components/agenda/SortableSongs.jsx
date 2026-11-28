import { useEffect, useState } from "react";
import SongRow from "../music/SongRow";
import useDragSort from "../../hooks/useDragSort";
import { capoOf, keyName, semitones } from "../../lib/music";

/**
 * Lista de cantos de un mismo grupo (un momento de la misa o una parte de la agenda).
 * Funciona igual que la lista de carpetas del cancionero: cada canto tiene un id estable,
 * se ordena arrastrando el asa y el orden se guarda al soltar.
 *  items      [{ ix, song, key, capo, moment, part, songId }]  (ix = posición real en agenda.items)
 *  onReorder  recibe los ix en el nuevo orden y devuelve una promesa (rechaza si falla)
 *  onRemove   recibe el ix a quitar
 */
export default function SortableSongs({
  items,
  canEdit,
  agendaId,
  onReorder,
  onRemove,
}) {
  const [dragIds, setDragIds] = useState(null);

  // Id estable por canto (el mismo canto repetido en el grupo se numera): no cambia al reordenar.
  const seen = {};
  const list = items.map((i) => {
    const n = (seen[i.songId] = (seen[i.songId] || 0) + 1);
    return { ...i, id: `${i.songId}#${n}` };
  });

  const baseIds = list.map((i) => i.id);
  const key = baseIds.join();
  const ids = dragIds || baseIds;

  // Cuando ya llegó el orden guardado (o cambió la lista), se suelta el orden provisional.
  useEffect(() => {
    if (
      dragIds &&
      (dragIds.join() === key || dragIds.length !== baseIds.length)
    )
      setDragIds(null);
  }, [dragIds, key]); // eslint-disable-line

  const { ref, start, dragging } = useDragSort({
    ids,
    setIds: setDragIds,
    onDrop: (next) => {
      if (next.join() === key) return;
      const ixs = next.map((id) => list.find((i) => i.id === id)?.ix);
      if (ixs.includes(undefined)) return setDragIds(null);
      Promise.resolve(onReorder(ixs)).catch(() => setDragIds(null));
    },
  });

  const movable = canEdit && list.length > 1;
  return ids
    .map((id) => list.find((i) => i.id === id))
    .filter(Boolean)
    .map((i) => (
      <div
        key={i.id}
        ref={ref(i.id)}
        className={`sortrow songrow${dragging === i.id ? " dragging" : ""}`}
      >
        <SongRow
          song={i.song}
          tone={i.key}
          capo={capoOf(i.song, i.capo)}
          agendaId={agendaId}
          ix={i.ix}
          note={
            semitones(i.song.key, i.key)
              ? `Original en ${keyName(i.song, i.song.key)}`
              : null
          }
          editTo={
            canEdit
              ? `/admin/agenda/${agendaId}/canto/${i.ix}/editar`
              : undefined
          }
          onRemove={canEdit ? () => onRemove(i.ix) : undefined}
        />
        {movable && (
          <button
            type="button"
            className="grip"
            aria-label={`Mover ${i.song.title}`}
            onPointerDown={(e) => start(i.id, e)}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                d="M3 6.25h12M3 11.75h12"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
      </div>
    ));
}
