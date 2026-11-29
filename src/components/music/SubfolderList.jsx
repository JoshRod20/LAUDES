import { useEffect, useState } from "react";
import ListCard from "../ui/ListCard";
import { useToast } from "../../context/ToastContext";
import useDragSort from "../../hooks/useDragSort";
import { saveSubfolderOrder } from "../../services/catalog";

/** Subcarpetas de una categoría. El coordinador puede ordenarlas arrastrando el asa de la derecha. */
export default function SubfolderList({ cat, songs, isAdmin }) {
  const toast = useToast();
  const [dragIds, setDragIds] = useState(null);

  const subs = cat.subs || [];
  const baseIds = subs.map((b) => b.id);
  const key = baseIds.join();
  const ids = dragIds || baseIds;

  // Cuando los datos guardados ya reflejan el nuevo orden, se suelta el orden temporal.
  useEffect(() => {
    if (dragIds && dragIds.join() === key) setDragIds(null);
  }, [dragIds, key]);

  const { ref, start, dragging } = useDragSort({
    ids,
    setIds: setDragIds,
    onDrop: (next) => {
      if (next.join() !== key) {
        saveSubfolderOrder(cat, next).catch(() => {
          toast("No se pudo guardar el orden");
          setDragIds(null);
        });
      }
    },
  });

  return ids
    .map((id) => subs.find((b) => b.id === id))
    .filter(Boolean)
    .map((b) => (
      <div
        key={b.id}
        ref={ref(b.id)}
        className={`sortrow ${dragging === b.id ? "dragging" : ""}`}
      >
        <ListCard
          to={`/cancionero/${cat.id}/${b.id}`}
          folder
          title={b.name}
          badge={songs.filter((s) => s.subId === b.id).length}
        />

        {isAdmin && (
          <button
            type="button"
            className="grip"
            aria-label={`Mover ${b.name}`}
            onPointerDown={(e) => start(b.id, e)}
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
