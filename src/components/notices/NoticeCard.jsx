import CardActions, { PinIcon } from "../ui/CardActions";

export default function NoticeCard({ notice: n, admin, onPin, onDelete }) {
  return (
    <div className={`card row has-actions${n.pinned ? " is-pinned" : ""}`}>
      <div className="grow">
        <b>
          {n.pinned && <PinIcon filled size={15} className="pin-mark" />}
          {n.title}
        </b>
        <div style={{ whiteSpace: "pre-line" }}>{n.message}</div>
        {n.createdAt && (
          <div className="mu">
            {new Date(n.createdAt).toLocaleDateString("es", {
              day: "numeric",
              month: "long",
            })}
            {n.updatedAt ? " · editado" : ""}
          </div>
        )}
      </div>
      {admin && (
        <CardActions
          pinned={n.pinned}
          onPin={onPin}
          editTo={`/admin/aviso/${n.id}/editar`}
          onDelete={onDelete}
        />
      )}
    </div>
  );
}
