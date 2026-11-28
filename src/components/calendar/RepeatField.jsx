import { UNITS } from "../../lib/events";

/**
 * Repetición como en el calendario del celular: "No repetir" o "Cada [n] días / semanas / meses / años".
 * onChange recibe { repeat, every }.
 */
export default function RepeatField({ repeat, every, onChange }) {
  return (
    <fieldset className="repeat">
      <legend>Repetir</legend>
      <div className="repeat-opt">
        <label>
          <input
            type="radio"
            name="repeat"
            checked={!repeat}
            onChange={() => onChange({ repeat: "", every: 1 })}
          />
          No repetir
        </label>
      </div>
      {UNITS.map(([k, one, many]) => {
        const on = repeat === k;
        const n = on ? parseInt(every) || 1 : 1;
        return (
          <div className="repeat-opt" key={k}>
            <label>
              <input
                type="radio"
                name="repeat"
                checked={on}
                onChange={() => onChange({ repeat: k, every: 1 })}
              />
              Cada
            </label>
            <input
              type="number"
              min="1"
              max="99"
              inputMode="numeric"
              aria-label={`Cada cuántos ${many}`}
              value={on ? every : 1}
              disabled={!on}
              onChange={(e) => onChange({ repeat: k, every: e.target.value })}
            />
            <span>{n === 1 ? one : many}</span>
          </div>
        );
      })}
    </fieldset>
  );
}
