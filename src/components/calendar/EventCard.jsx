import { eventTime, nextOccurrence } from "../../lib/dates";
import { repeatLabel } from "../../lib/events";

export default function EventCard({ event: e, admin, onPin, onDelete }) {
  const o = nextOccurrence(e);
  return (
    <div className="card row">
      <div className="datebox">
        {o.getDate()}
        <small>{o.toLocaleDateString("es", { month: "short" })}</small>
      </div>
      <div className="grow">
        <b>
          {e.pinned ? "📌 " : ""}
          {e.title}
        </b>
        <div className="mu">
          {eventTime(e)}
          {e.place ? " · " + e.place : ""}
        </div>
        {e.repeat && <div className="mu">↻ {repeatLabel(e)}</div>}
      </div>
      {admin && (
        <>
          <button className="x" onClick={onPin} aria-label="Fijar o soltar">
            {e.pinned ? "📍" : "📌"}
          </button>
          <button className="x" onClick={onDelete} aria-label="Eliminar">
            ✕
          </button>
        </>
      )}
    </div>
  );
}
