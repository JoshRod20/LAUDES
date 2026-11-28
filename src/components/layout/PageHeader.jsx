import { useNavigate } from "react-router-dom";
import Brand from "../ui/Brand";

/**
 * Encabezado de cada pantalla.
 * Con `brand` (Inicio): el logo y el nombre de LAUDATIO a la izquierda, bien grandes,
 * y a la derecha el nombre de la pantalla y quién está conectado.
 */
export default function PageHeader({ title, subtitle, back, color, brand }) {
  const nav = useNavigate();
  const style = color ? { "--acc": color, background: color } : undefined;

  if (brand)
    return (
      <header className="top has-brand" style={style}>
        <Brand size={64} />
        <div className="hd-side">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </header>
    );

  return (
    <header className="top" style={style}>
      {back && (
        <button className="back" onClick={() => nav(-1)}>
          ‹ Volver
        </button>
      )}
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </header>
  );
}
