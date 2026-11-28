export default function NoticeCard({ notice: n, admin, onDelete }) {
  return (
    <div className="card row">
      <div className="grow">
        <b>{n.title}</b>
        <div>{n.message}</div>
        {n.createdAt && (
          <div className="mu">
            {new Date(n.createdAt).toLocaleDateString("es", {
              day: "numeric",
              month: "long",
            })}
          </div>
        )}
      </div>
      {admin && (
        <button className="x" aria-label="Eliminar" onClick={onDelete}>
          ✕
        </button>
      )}
    </div>
  );
}
