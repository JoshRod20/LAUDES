import { useEffect } from "react";
import ChordSheet from "./ChordSheet";
import Button from "../ui/Button";
import useNotation from "../../hooks/useNotation";
import { capoText, keyName, semitones, toSharp } from "../../lib/music";

/**
 * Vista previa de un canto sin salir de la pantalla (así no se pierden los marcados).
 * La letra sale en el tono y capotrasto elegidos. Sin `onToggle` solo se puede ver.
 */
export default function SongPreviewSheet({ song, tone, capo, selected, onToggle, onClose }) {
  const [notation] = useNotation();
  const current = toSharp(tone || song.key);
  const info = [`Tono: ${keyName(song, current, notation)}`, capoText(song, capo), song.author]
    .filter(Boolean)
    .join(" · ");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    // La pantalla de atrás no se desplaza mientras se lee la letra
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = before;
    };
  }, [onClose]);

  return (
    <div className="sheet-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet preview" role="dialog" aria-modal="true" aria-label={`Vista previa de ${song.title}`}>
        <div className="sheet-grab" aria-hidden="true" />
        <h3>{song.title}</h3>
        <p className="mu preview-info">{info}</p>
        <div className="preview-body">
          <ChordSheet lyrics={song.lyrics} steps={semitones(song.key, current)} />
        </div>
        <div className="preview-act">
          <button type="button" className="btn alt" onClick={onClose} autoFocus>
            Cerrar
          </button>
          {onToggle && (
            <Button
              onClick={() => {
                onToggle();
                onClose();
              }}
            >
              {selected ? "Quitar selección" : "Seleccionar"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}