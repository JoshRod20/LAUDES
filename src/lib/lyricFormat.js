/**
 * Formato de párrafo de la letra, guardado dentro del propio texto del canto.
 *
 * Al inicio de una línea puede ir un bloque entre llaves, por ejemplo:
 *     {tam=120,alin=centro,sang=2,int=1.15,vin=punto}[Re]Letra del [Sol]canto
 *
 *   tam   tamaño de la línea en %      (50 a 250, normal = 100)
 *   alin  alineación                   (izq · centro · der · just, normal = izq)
 *   sang  sangría en pasos             (0 a 12, normal = 0)
 *   int   interlineado                 (1 a 3, normal = el de la app)
 *   vin   viñeta al inicio de la línea (punto · guion · circulo · cuadro, normal = sin viñeta)
 *
 * Los cantos que no tienen este bloque se ven exactamente igual que antes.
 */

export const SIZE = { min: 50, max: 250, step: 10, normal: 100 };
export const INDENT = { min: 0, max: 12 };
export const ALIGNS = ["izq", "centro", "der", "just"];
export const SPACINGS = [1, 1.15, 1.5, 2, 2.5, 3];
export const BULLETS = {
  punto: "•",
  guion: "–",
  circulo: "○",
  cuadro: "▪",
};
export const BULLET_IDS = Object.keys(BULLETS);
export const BULLET_LABELS = {
  punto: "Punto",
  guion: "Guion",
  circulo: "Círculo",
  cuadro: "Cuadro",
};

const KEYS = ["tam", "alin", "sang", "int", "vin"];
// Un bloque válido: solo claves conocidas, así una "{" cualquiera de la letra no se confunde
const HEAD_RE =
  /^\{\s*(?:(?:tam|alin|sang|int|vin)\s*=\s*[^,;\s{}]+\s*[,;]?\s*)+\}/;

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

/** Separa el bloque de formato del resto de la línea: { head: "{tam=120}", body: "[Re]Letra", attrs } */
export function splitLine(line) {
  const text = String(line ?? "");
  const m = text.match(HEAD_RE);
  if (!m) return { head: "", body: text, attrs: {} };

  const attrs = {};
  m[0]
    .slice(1, -1)
    .split(/[,;\s]+/)
    .filter(Boolean)
    .forEach((pair) => {
      const [k, raw] = pair.split("=");
      const n = Number(String(raw).replace(",", "."));
      if (k === "tam" && Number.isFinite(n))
        attrs.size = clamp(Math.round(n), SIZE.min, SIZE.max);
      else if (k === "alin" && ALIGNS.includes(raw)) attrs.align = raw;
      else if (k === "sang" && Number.isFinite(n))
        attrs.indent = clamp(Math.round(n), INDENT.min, INDENT.max);
      else if (k === "int" && Number.isFinite(n))
        attrs.spacing = clamp(n, 1, 3);
      else if (k === "vin" && BULLET_IDS.includes(raw)) attrs.bullet = raw;
    });

  return { head: m[0], body: text.slice(m[0].length), attrs };
}

/** Arma el bloque de formato; lo que está en su valor normal no se escribe. */
export function buildHead({ size, align, indent, spacing, bullet } = {}) {
  const parts = [];
  if (size && size !== SIZE.normal) parts.push(`tam=${size}`);
  if (align && align !== "izq") parts.push(`alin=${align}`);
  if (indent > 0) parts.push(`sang=${indent}`);
  if (spacing) parts.push(`int=${spacing}`);
  if (bullet && BULLET_IDS.includes(bullet)) parts.push(`vin=${bullet}`);
  return parts.length ? `{${parts.join(",")}}` : "";
}

/** Cambia el formato de una línea sin tocar el resto. `patch` con valor null/undefined = volver al normal. */
export function patchLine(line, patch) {
  const { body, attrs } = splitLine(line);
  const next = { ...attrs };
  for (const k of Object.keys(patch)) {
    if (patch[k] === null || patch[k] === undefined) delete next[k];
    else next[k] = patch[k];
  }
  return buildHead(next) + body;
}

/** Quita el bloque de formato de una línea. */
export const clearLine = (line) => splitLine(line).body;

/** Quita los bloques de formato de todo un texto (para buscar, por ejemplo). */
export const stripHeads = (text) =>
  String(text ?? "")
    .split("\n")
    .map(clearLine)
    .join("\n");

/** Estilo CSS de una línea según su formato. */
export function lineStyle(attrs) {
  const style = {};
  const cls = [];
  if (attrs.size && attrs.size !== SIZE.normal) style.zoom = attrs.size / 100;
  if (attrs.align === "centro") style.textAlign = "center";
  else if (attrs.align === "der") style.textAlign = "right";
  else if (attrs.align === "just") cls.push("just");
  // Con viñeta, el texto se separa 1.4em del borde para que la viñeta quede "colgando" a la izquierda
  const pad =
    (attrs.indent > 0 ? attrs.indent * 1.5 : 0) + (attrs.bullet ? 1.4 : 0);
  if (pad > 0) style.paddingLeft = `${pad}em`;
  if (attrs.bullet) cls.push("vin");
  if (attrs.spacing) {
    style["--lh"] = attrs.spacing;
    cls.push("lh");
  }
  return { style, className: cls.join(" ") };
}

export { KEYS as FORMAT_KEYS };
