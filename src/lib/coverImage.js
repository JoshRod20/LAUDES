/**
 * Portada de una categoría: la foto que elige el coordinador se reduce y se comprime en el propio
 * teléfono, y queda guardada dentro de la categoría (no hace falta ningún servicio extra).
 * La foto se guarda COMPLETA (sin recortar): el encuadre (mover y acercar) se ajusta aparte, en el
 * editor de portada, y se guarda como números (coverPos, coverX, coverZoom). Así siempre se puede corregir.
 * Resultado: JPEG de 1200 px como máximo por el lado más largo y ~110 KB, así carga rápido y funciona sin internet.
 */
const MAX_SIDE = 1200; // lado más largo
const MAX_CHARS = 150_000; // tamaño máximo del texto de la imagen (~110 KB)

/** Encuadre inicial de una portada nueva */
export const COVER_DEFAULT = { pos: 50, x: 50, zoom: 1 };

/**
 * Proporción (ancho / alto) de la portada: a todo el ancho y baja, igual para todas las fotos.
 * Súbela (p. ej. 2.4) para una portada más baja o bájala (p. ej. 1.8) para una más alta.
 */
export const frameRatio = () => 2.1;

/**
 * Imagen y encuadre de la TARJETA del cancionero. Si no se eligió nada aparte, usa los de la portada.
 * `cardCover`: imagen propia de la tarjeta ("" = la de la portada).
 * `cardFrame`: { pos, x, zoom } propio de la tarjeta (null = el de la portada).
 */
export const cardOf = (c = {}) => {
  const own = c.cardFrame || (c.cardCover ? COVER_DEFAULT : null);
  const num = (v, d) => (typeof v === "number" ? v : d);
  return {
    cover: c.cover ? c.cardCover || c.cover : "",
    coverPos: num(own ? own.pos : c.coverPos, COVER_DEFAULT.pos),
    coverX: num(own ? own.x : c.coverX, COVER_DEFAULT.x),
    coverZoom: num(own ? own.zoom : c.coverZoom, COVER_DEFAULT.zoom),
  };
};

/** Estilo de la <img> de una portada según su encuadre: mover (x, pos en %) y acercar (zoom ≥ 1) */
export const coverImgStyle = ({ pos = 50, x = 50, zoom = 1 } = {}) => ({
  objectPosition: `${x}% ${pos}%`,
  transformOrigin: `${x}% ${pos}%`,
  transform: zoom > 1 ? `scale(${zoom})` : undefined,
});

const loadBitmap = async (file) => {
  if (typeof createImageBitmap === "function") {
    try {
      // "from-image": respeta la orientación con la que se tomó la foto
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      /* se intenta con <img> */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((ok, fail) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => fail(new Error("No se pudo leer la imagen"));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
};

/** Convierte el archivo elegido en el texto (data URL) que se guarda. Lanza un Error con mensaje legible si falla. */
export async function fileToCover(file) {
  if (!file || !/^image\//.test(file.type))
    throw new Error("Elige un archivo de imagen");
  const bmp = await loadBitmap(file);
  const sw = bmp.width || bmp.naturalWidth,
    sh = bmp.height || bmp.naturalHeight;
  if (!sw || !sh) throw new Error("No se pudo leer la imagen");

  let scale = Math.min(1, MAX_SIDE / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  let out = "";
  for (let round = 0; round < 5; round++) {
    canvas.width = Math.max(1, Math.round(sw * scale));
    canvas.height = Math.max(1, Math.round(sh * scale));
    ctx.fillStyle = "#fff"; // las imágenes con transparencia (PNG) quedan sobre blanco
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, sw, sh, 0, 0, canvas.width, canvas.height);
    for (const q of [0.8, 0.7, 0.6, 0.5]) {
      out = canvas.toDataURL("image/jpeg", q);
      if (out.length <= MAX_CHARS) break;
    }
    if (out.length <= MAX_CHARS) break;
    scale *= 0.8; // todavía pesa mucho: se reduce un poco más
  }
  bmp.close?.();
  if (!out.startsWith("data:image/jpeg"))
    throw new Error("Este navegador no pudo preparar la imagen");
  return out;
}
