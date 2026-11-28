/** "Otras categorías": carpeta principal que guarda los cantos directamente, sin subcarpetas. */
export const isOther = (c) => c?.kind === "other";
export const OTHER_COLOR = "#546E7A";

/** Orden elegido por el coordinador (campo `order`); las que no tienen orden van al final, por nombre. */
export const sortCategories = (list) =>
  [...list].sort(
    (a, b) =>
      (a.order ?? Infinity) - (b.order ?? Infinity) ||
      a.name.localeCompare(b.name, "es"),
  );
/**
 * Clasificación de categorías del Cancionero.
 */

// Categorías que utilizan subcarpetas.
export const isNormal = (category) => category?.kind !== "other";
