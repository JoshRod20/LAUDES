import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { coverImgStyle, frameRatio } from "../../lib/coverImage";

const P = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

/**
 * La foto con el nombre en una cápsula y los datos en cápsulas pequeñas, tal como se ve en la categoría.
 * Se usa en la portada real (CoverHero) y en la vista previa del editor (CoverEditor).
 * `pos`, `x`, `zoom`: encuadre de la foto. `ar`: proporción (ancho/alto) de la foto, para que el marco
 * siga su formato en el celular. `onRatio` avisa la proporción real cuando la foto termina de cargar.
 */
export function CoverFrame({
  cover,
  pos = 50,
  x = 50,
  zoom = 1,
  ar,
  color,
  title,
  chips = [],
  busy,
  onRatio,
}) {
  return (
    <section
      className="cvr"
      style={{ ...(color ? { "--cc": color } : null), "--ar": frameRatio(ar) }}
    >
      <div className={`cvr-img${busy ? " busy" : ""}`}>
        <img
          src={cover}
          alt=""
          decoding="async"
          draggable="false"
          style={coverImgStyle({ pos, x, zoom })}
          onLoad={(e) => {
            const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
            if (w && h) onRatio?.(w / h);
          }}
        />
        {busy && (
          <span className="cvr-wait" role="status">
            Guardando imagen…
          </span>
        )}
      </div>
      <div className="cvr-info">
        <h1 className="cvr-cap">
          <i className="cvr-dot" aria-hidden="true" />
          <span>{title}</span>
        </h1>
        {chips.length > 0 && (
          <ul className="cvr-chips">
            {chips.map((c) => (
              <li key={c} className="cvr-chip">
                {c}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/**
 * Portada de una categoría (cuando el coordinador le puso imagen): la foto a todo el ancho, con el
 * nombre en una cápsula de vidrio oscuro abajo y, debajo de ella, los datos (cantos, subcarpetas…)
 * en cápsulas pequeñas. Una línea con el color del tiempo litúrgico cierra el borde inferior.
 * El botón "Volver" flota sobre la foto y se queda a la vista al bajar por la lista.
 * Solo el coordinador recibe `onEdit` (ajustar o cambiar la imagen) y `onRemove` (quitarla): van arriba
 * a la derecha, juntos en una cápsula. Sin portada, ese mismo lugar lo ocupa la cápsula "Portada"
 * (ver CoverAddButton), por eso aquí nunca se muestran las dos cosas a la vez.
 * `chips` es una lista de textos cortos, p. ej. ["24 cantos", "3 subcarpetas"].
 * Va como hermano de <main> (no dentro), igual que el encabezado normal.
 */
export default function CoverHero({
  cover,
  pos = 50,
  x = 50,
  zoom = 1,
  ar,
  color,
  title,
  chips = [],
  onEdit,
  onRemove,
  busy,
}) {
  const nav = useNavigate();
  // Portadas guardadas antes de este cambio no tienen proporción: se toma de la propia foto al cargar
  const [auto, setAuto] = useState(null);
  return (
    <>
      <div className="cvr-bar">
        <button
          type="button"
          className="cvr-btn cvr-back"
          onClick={() => nav(-1)}
          aria-label="Volver"
          title="Volver"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            aria-hidden="true"
            {...P}
            strokeWidth="2.6"
          >
            <path d="M14.5 6l-6 6 6 6" />
          </svg>
        </button>
        {(onEdit || onRemove) && (
          <div className="cvr-tools" role="group" aria-label="Portada">
            {onEdit && (
              <button
                type="button"
                className="cvr-tool"
                onClick={onEdit}
                disabled={busy}
                aria-label="Ajustar o cambiar la imagen de la portada"
                title="Ajustar o cambiar imagen"
              >
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  {...P}
                >
                  <path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z" />
                  <path d="M14.5 7.5l3 3" />
                </svg>
              </button>
            )}
            {onEdit && onRemove && <span className="cvr-sep" aria-hidden="true" />}
            {onRemove && (
              <button
                type="button"
                className="cvr-tool dg"
                onClick={onRemove}
                disabled={busy}
                aria-label="Quitar la portada"
                title="Quitar portada"
              >
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  {...P}
                >
                  <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />
                  <path d="M10.5 11v5M13.5 11v5" />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>
      <CoverFrame
        cover={cover}
        pos={pos}
        x={x}
        zoom={zoom}
        ar={ar ?? auto}
        color={color}
        title={title}
        chips={chips}
        busy={busy}
        onRatio={ar ? undefined : setAuto}
      />
    </>
  );
}