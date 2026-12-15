import useNotation from "../../hooks/useNotation";
import { lineStyle, splitLine } from "../../lib/lyricFormat";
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
 * Parte la línea en palabras y las agrupa: si un acorde cae a mitad de palabra
 * ("Ale[Re]gría"), las dos mitades forman un solo grupo que nunca se separa al
 * cambiar de renglón. El acorde queda sobre la primera palabra de su tramo.
 */
function groupsOf(body) {
  const tokens = [];
  parseLine(body).forEach((s) => {
    const words = s.text.match(/\S+\s*|\s+/g);
    if (!words) tokens.push({ chord: s.chord, text: "" });
    else
      words.forEach((w, i) =>
        tokens.push({ chord: i === 0 ? s.chord : "", text: w }),
      );
  });

  const groups = [];
  let cur = [];
  tokens.forEach((t, i) => {
    cur.push(t);
    if (/\s$/.test(t.text) || i === tokens.length - 1) {
      groups.push(cur);
      cur = [];
    }
  });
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
        {groupsOf(body).map((g, n) => (
          <span className="wd" key={n}>
            {g.map((s, j) => (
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
          </span>
        ))}
      </div>
    );
  };

  // Cantos largos: en pantallas anchas la letra se reparte en columnas (ver responsive.css)
  return (
    <div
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
