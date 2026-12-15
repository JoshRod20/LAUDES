import { useLayoutEffect, useRef } from "react";
import useNotation from "../../hooks/useNotation";
import { watchChords } from "../../lib/chordLayout";
import { BULLETS, lineStyle, splitLine } from "../../lib/lyricFormat";
import { parseLine, transposeChord } from "../../lib/music";

/** Aplica las marcas **negrita** y __cursiva__; el estado pasa de un acorde al siguiente dentro de la línea. */
function pieces(text, st) {
  const out = [];
  text.split(/(\*\*|__)/).forEach((p) => {
    if (p === "**") st.b = !st.b;
    else if (p === "__") st.i = !st.i;
    else if (p) out.push({ text: p, b: st.b, i: st.i });
  });
  return out;
}

/**
 * Parte la línea en "palabras". Cada palabra es un grupo de elementos
 * ({ chord } o { text }) que nunca se separa al cambiar de renglón.
 * Un acorde a mitad de palabra ("Ale[Re]gría") queda dentro de su grupo, y un
 * acorde entre palabras queda al inicio de la palabra que sigue.
 * Los acordes no ocupan lugar: la letra se ve y se parte exactamente igual que sin ellos.
 */
function groupsOf(body) {
  const groups = [];
  let cur = [];
  const close = () => {
    if (cur.length) groups.push(cur);
    cur = [];
  };

  parseLine(body).forEach((s) => {
    if (s.chord) cur.push({ chord: s.chord });
    (s.text.match(/\S+\s*|\s+/g) || []).forEach((w) => {
      cur.push({ text: w });
      if (/\s$/.test(w)) close();
    });
  });
  close();
  return groups;
}

/** `notation` es opcional: si no se pasa, usa el cifrado que eligió la persona. */
export default function ChordSheet({
  lyrics = "",
  steps = 0,
  notation,
  size, // si se pasa, la letra se puede agrandar o achicar
  twoColumns = false,
}) {
  const [chosen] = useNotation();
  const system = notation || chosen;
  const lines = lyrics.split("\n");
  const root = useRef(null);

  // Después de pintar, se mide dónde cayó cada acorde y se separan los que chocan
  useLayoutEffect(
    () => watchChords(root.current),
    [lyrics, steps, system, size, twoColumns],
  );

  // Cada estrofa (líneas seguidas, separadas por renglones en blanco) va en su
  // propio bloque para que las columnas nunca la partan por la mitad.
  const stanzas = [];
  let open = false;
  lines.forEach((line, i) => {
    if (!splitLine(line).body.trim()) {
      open = false;
      if (stanzas.length) stanzas[stanzas.length - 1].gaps += 1;
      return;
    }
    if (!open) stanzas.push({ start: i, lines: [], gaps: 0 });
    open = true;
    stanzas[stanzas.length - 1].lines.push(line);
  });

  const renderLine = (line, i) => {
    const { body, attrs } = splitLine(line);
    const { style, className } = lineStyle(attrs);
    const st = { b: false, i: false };
    return (
      <div
        key={i}
        className={`ln${className ? " " + className : ""}`}
        style={style}
      >
        {attrs.bullet && (
          // Viñeta: ocupa el margen izquierdo de la línea (ver .vn en lyrics.css)
          <span className="wd vn" aria-hidden="true">
            <b className="ch cr" />
            <span className="tx">{BULLETS[attrs.bullet]}</span>
          </span>
        )}
        {groupsOf(body).map((g, n) => (
          <span className="wd" key={n}>
            {/* Reserva la altura de los acordes encima de cada renglón */}
            <b className="ch cr" aria-hidden="true" />
            <span className="tx">
              {g.map((it, j) =>
                it.chord !== undefined ? (
                  <b className="ch cx" key={j}>
                    {transposeChord(it.chord, steps, system)}
                  </b>
                ) : (
                  pieces(it.text, st).map((p, k) =>
                    p.b || p.i ? (
                      <span
                        key={`${j}-${k}`}
                        className={`${p.b ? "bd" : ""} ${p.i ? "it" : ""}`.trim()}
                      >
                        {p.text}
                      </span>
                    ) : (
                      p.text
                    ),
                  )
                ),
              )}
            </span>
          </span>
        ))}
      </div>
    );
  };

  // Cantos largos: en pantallas anchas la letra se reparte en columnas (ver responsive.css)
  return (
    <div
      ref={root}
      className={`lyr${lines.length > 28 ? " long" : ""}${size ? " sz" : ""}${twoColumns ? " two" : ""}`}
      style={size ? { "--fs": size } : undefined}
    >
      {stanzas.map((st) => (
        <div className="est" key={st.start} style={{ "--gaps": st.gaps }}>
          {st.lines.map(renderLine)}
        </div>
      ))}
    </div>
  );
}
