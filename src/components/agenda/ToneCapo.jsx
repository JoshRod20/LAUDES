import Field from "../ui/Field";
import useNotation from "../../hooks/useNotation";
import { FRETS, keyName, NOTES, toSharp } from "../../lib/music";

/**
 * Tono y capotrasto de un canto de la agenda, para elegirlos directamente en el canto.
 *  tone    tono con el que se va a cantar (se muestra tal cual, sin "tono original" aparte)
 *  capo    traste del capotrasto (0 = no se usa)
 *  solo    sin recuadro propio (cuando va dentro de un formulario)
 */
export default function ToneCapo({ song, tone, capo, onTone, onCapo, solo }) {
  const [notation] = useNotation();
  return (
    <div className={`tonecapo${solo ? " solo" : ""}`}>
      <Field
        label="Tono"
        as="select"
        value={toSharp(tone || song.key)}
        onChange={(e) => onTone(e.target.value)}
      >
        {NOTES.map((n) => (
          <option key={n} value={n}>
            {keyName(song, n, notation)}
            {n === toSharp(song.key) ? " (original)" : ""}
          </option>
        ))}
      </Field>
      <Field
        label="Capotrasto"
        as="select"
        value={String(capo || 0)}
        onChange={(e) => onCapo(Number(e.target.value))}
      >
        <option value="0">Sin capotrasto</option>
        {FRETS.map((n) => (
          <option key={n} value={n}>
            Capo: {n}
          </option>
        ))}
      </Field>
    </div>
  );
}
