import useNotation from "../../hooks/useNotation";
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

/** `notation` es opcional: si no se pasa, usa el cifrado que eligió la persona. */
export default function ChordSheet({ lyrics = "", steps = 0, notation }) {
  const [chosen] = useNotation();
  const system = notation || chosen;
  const lines = lyrics.split("\n");

  // Cantos largos: en pantallas anchas la letra se reparte en columnas (ver responsive.css)
  return (
    <div className={`lyr${lines.length > 28 ? " long" : ""}`}>
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="gap" />;
        const st = { b: false, i: false };
        return (
          <div key={i} className="ln">
            {parseLine(line).map((s, j) => (
              <span className="seg" key={j}>
                <b className="ch">
                  {s.chord ? transposeChord(s.chord, steps, system) : "\u00A0"}
                </b>
                <span className="tx">
                  {pieces(s.text, st).map((p, k) =>
                    p.b || p.i ? (
                      <span
                        key={k}
                        className={`${p.b ? "bd" : ""} ${p.i ? "it" : ""}`.trim()}
                      >
                        {p.text}
                      </span>
                    ) : (
                      p.text
                    ),
                  )}
                </span>
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
