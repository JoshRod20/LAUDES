/**
 * Logo de LAUDES.
 *  size  lado del logo en píxeles
 *  name  si es true, escribe también el nombre junto al logo
 * El archivo está en public/logo.png (fondo transparente).
 */
export default function Brand({ size = 32, name = true, className = "" }) {
  return (
    <span
      className={`lockup ${className}`.trim()}
      style={{ "--s": `${size}px` }}
    >
      <img
        src={`${import.meta.env.BASE_URL}logo.png`}
        width={size}
        height={size}
        alt={name ? "" : "LAUDES"}
        decoding="async"
      />
      {name && <span className="name">LAUDES</span>}
    </span>
  );
}
