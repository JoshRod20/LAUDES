import { useLayoutEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Brand from "../ui/Brand";

/**
 * Encabezado de cada pantalla.
 * Con `brand` (Inicio): el logo y el nombre de LAUDES a la izquierda, bien grandes,
 * y a la derecha el nombre de la pantalla y quién está conectado.
 * Con `meta` (p. ej. el autor de un canto): se muestra a la par del subtítulo, a la derecha.
 * Si `meta` viene vacío, no aparece nada.
 * Con `action` (un botón en cápsula, p. ej. "Portada") se muestra en la esquina superior derecha.
 */
export default function PageHeader({
  title,
  subtitle,
  meta,
  back,
  color,
  brand,
  action,
}) {
  const nav = useNavigate();
  const ref = useRef(null);
  const style = color ? { "--acc": color, background: color } : undefined;
  const author = typeof meta === "string" ? meta.trim() : "";

  // Publica el alto real del encabezado (--hdr-h) para que las barras pegajosas
  // (como la del tono) queden justo debajo, sin huecos ni solapes.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = () =>
      root.style.setProperty("--hdr-h", `${el.offsetHeight}px`);
    publish();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", publish);
      return () => {
        window.removeEventListener("resize", publish);
        root.style.removeProperty("--hdr-h");
      };
    }
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--hdr-h");
    };
  }, [title, subtitle, author, back, brand, !!action]);

  if (brand)
    return (
      <header className="top has-brand" style={style} ref={ref}>
        <Brand size={64} />
        <div className="hd-side">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </header>
    );

  return (
    <header
      className={`top${action ? " has-tool" : ""}`}
      style={style}
      ref={ref}
    >
      {action && <div className="hd-tool">{action}</div>}
      {back && (
        <button
          type="button"
          className="back"
          onClick={() => nav(-1)}
          aria-label="Volver"
          title="Volver"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14.5 6l-6 6 6 6" />
          </svg>
        </button>
      )}
      <h1>{title}</h1>
      {author ? (
        <p className="hd-sub">
          {subtitle && <span className="hd-sub-main">{subtitle}</span>}
          <span
            className="hd-meta"
            title={`Autor: ${author}`}
            aria-label={`Autor: ${author}`}
          >
            {author}
          </span>
        </p>
      ) : (
        subtitle && <p>{subtitle}</p>
      )}
    </header>
  );
}
