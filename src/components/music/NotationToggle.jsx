import useNotation from "../../hooks/useNotation";

/** Selector minimalista del cifrado de los acordes: Do Re Mi (español) o C D E (inglés). */
export default function NotationToggle({ before, children }) {
  const [notation, setNotation] = useNotation();

  const option = (value, label) => (
    <button
      type="button"
      className={notation === value ? "on" : ""}
      aria-pressed={notation === value}
      onClick={() => setNotation(value)}
    >
      {label}
    </button>
  );

  return (
    <div className="notation">
            {/* Controles que van antes del cifrado (audio y video). */}
      {before}
      <span className="notation-label sr" id="notation-label">
        Cifrado
      </span>

      <div
        className="notation-seg"
        role="group"
        aria-labelledby="notation-label"
      >
        {option("es", "Es")}
        {option("en", "Eng")}
      </div>

      {/* Controles que van a la par del cifrado (p. ej. dos columnas). */}
      {children}

      {/* Ayuda para quienes no conocen el cifrado inglés. */}
      {/*
        {notation === "en" && (
        <p className="mu hint">
          Do = C · Re = D · Mi = E · Fa = F · Sol = G · La = A · Si = B
        </p>
      )}
      */}
    </div>
  );
}
