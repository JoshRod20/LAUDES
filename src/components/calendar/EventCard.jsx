import CardActions, { PinIcon } from "../ui/CardActions";
import { eventTime, nextOccurrence } from "../../lib/dates";
import { repeatLabel } from "../../lib/events";

export default function EventCard({ event: e, admin, onPin, onDelete }) {
  const o = nextOccurrence(e);
  return (
    <div className={`card row has-actions${e.pinned ? " is-pinned" : ""}`}>
      <div className="datebox">
        {o.getDate()}
        <small>{o.toLocaleDateString("es", { month: "short" })}</small>
      </div>
      <div className="grow">
        <b>
          {e.pinned && <PinIcon filled size={15} className="pin-mark" />}
          {e.title}
        </b>
        <div className="mu">
          {eventTime(e)}
          {e.place ? " · " + e.place : ""}
        </div>
        {e.repeat && <div className="mu">↻ {repeatLabel(e)}</div>}
      </div>
      {admin && (
        <CardActions
          pinned={e.pinned}
          onPin={onPin}
          editTo={`/admin/evento/${e.id}/editar`}
          onDelete={onDelete}
        />
      )}
    </div>
  );
}