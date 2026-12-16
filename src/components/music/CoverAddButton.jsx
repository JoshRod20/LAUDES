/**
 * Cápsula "Portada" para el coordinador. Se usa cuando la categoría todavía NO tiene portada:
 * va en la esquina superior derecha del encabezado, en el mismo lugar donde (con portada)
 * aparecen las cápsulas de cambiar y quitar la imagen. Al elegir una foto, esta cápsula se oculta.
 */
export default function CoverAddButton({ onClick, busy }) {
  return (
    <button
      type="button"
      className="cvr-pill"
      onClick={busy ? undefined : onClick}
      disabled={busy}
      aria-label="Agregar una imagen de portada"
      title="Agregar portada"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
        <circle cx="9" cy="10" r="1.6" />
        <path d="M4 17l5-4.5 3.5 3 3-2.5L20 16" />
      </svg>
      <span>{busy ? "Subiendo…" : "Portada"}</span>
    </button>
  );
}
