import { useEffect, useState } from "react";
import EventCard from "./EventCard";
import useDragSort from "../../hooks/useDragSort";
import { useToast } from "../../context/ToastContext";
import { saveEventOrder } from "../../services/firestore";

/**
 * Actividades fijadas. El coordinador las ordena arrastrando el asa; el orden se guarda al soltar.
 * Funciona igual que la lista de cantos de una agenda.
 */
export default function SortableEvents({ events, admin, onPin, onDelete }) {
  const toast = useToast();
  const [dragIds, setDragIds] = useState(null);

  const baseIds = events.map((e) => e.id);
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
      saveEventOrder(next).catch(() => {
        setDragIds(null);
        toast("No se pudo guardar el orden");
      });
    },
  });

  const movable = admin && events.length > 1;
  return ids
    .map((id) => events.find((e) => e.id === id))
    .filter(Boolean)
    .map((e) => {
      const card = (
        <EventCard
          key={e.id}
          event={e}
          admin={admin}
          onPin={() => onPin(e)}
          onDelete={() => onDelete(e)}
        />
      );
      if (!movable) return card;
      return (
        <div
          key={e.id}
          ref={ref(e.id)}
          className={`sortrow${dragging === e.id ? " dragging" : ""}`}
        >
          {card}
          <button
            type="button"
            className="grip"
            aria-label={`Mover ${e.title}`}
            onPointerDown={(ev) => start(e.id, ev)}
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
        </div>
      );
    });
}
