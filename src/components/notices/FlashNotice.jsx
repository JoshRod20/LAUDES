export default function FlashNotice({ notice, onClose }) {
  return (
    <div className="card row">
      <div className="grow"><div className="mu">{notice.label}</div><b>{notice.title}</b><div className="mu">{notice.text}</div></div>
      <button className="x" onClick={onClose} aria-label="Cerrar">✕</button>
    </div>
  );
}
