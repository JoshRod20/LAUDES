export const COL = {
  categories: "categories",
  songs: "songs",
  agendas: "agendas",
  events: "events",
  notices: "notices",
  admins: "admins",
};
export const HISTORY_MONTHS = 3;
export const FLASH_DAYS = 2;
/** Momentos de la misa que son iguales en todos los formatos. */
const ANTES = ["Entrada", "Piedad", "Gloria", "Salmo"];
const DESPUES = [
  "Ofertorio",
  "Santo",
  "Padre nuestro",
  "Cordero de Dios",
  "Comunión",
];

/** Exposición del Santísimo "con estructura": sus momentos, en orden. */
export const AD_STRUCTURE = [
  "Entrada del Santísimo",
  "Oración al Santísimo",
  "Procesión del Santísimo",
  "A tan grande",
  "Adoración al Santísimo",
  "Despedida del Santísimo",
];
/** Misa del Santísimo con estructura (se guarda como formato "santisimo" + `adEst`). */
const SANTISIMO_EST = [
  ...ANTES,
  "Aleluya",
  ...DESPUES,
  ...AD_STRUCTURE,
  "Salida",
];

/**
 * Formato de la misa de una agenda (campo `format`; si falta, es el normal):
 *  - normal: lo de siempre, con "Aleluya".
 *  - cuaresma: en lugar del Aleluya se canta "Honor y gloria" y se agrega el Viacrucis.
 *  - santisimo: después de la comunión, cantos de Exposición del Santísimo, la Procesión del Santísimo, la Bendición y la Salida.
 */
export const MASS_FORMATS = {
  normal: {
    label: "Normal",
    moments: [...ANTES, "Aleluya", ...DESPUES, "Salida"],
  },
  cuaresma: {
    label: "Cuaresmal",
    color: "#6A0DAD",
    moments: [...ANTES, "Honor y gloria", ...DESPUES, "Viacrucis", "Salida"],
  },
  santisimo: {
    label: "Del Santísimo",
    color: "#B08A1E",
    moments: [
      ...ANTES,
      "Aleluya",
      ...DESPUES,
      "Exposición del Santísimo",
      "Procesión del Santísimo",
      "Bendición",
      "Salida",
    ],
  },
};
/** Momentos de la misa de un formato. */
export const momentsFor = (format) =>
  format === "santisimo_est"
    ? SANTISIMO_EST
    : (MASS_FORMATS[format] || MASS_FORMATS.normal).moments;
/** Todos los momentos posibles (estadísticas y agendas guardadas con otro formato). */
export const MOMENTS = [
  "Entrada",
  "Piedad",
  "Gloria",
  "Salmo",
  "Aleluya",
  "Honor y gloria",
  "Ofertorio",
  "Santo",
  "Padre nuestro",
  "Cordero de Dios",
  "Comunión",
  "Viacrucis",
  "Exposición del Santísimo",
  "Procesión del Santísimo",
  "Bendición",
  "Entrada del Santísimo",
  "Oración al Santísimo",
  "A tan grande",
  "Adoración al Santísimo",
  "Despedida del Santísimo",
  "Salida",
];
/** Nombres que tenían antes algunos momentos (las agendas ya guardadas los conservan): se leen con el nombre actual. */
export const MOMENT_ALIASES = {
  "Aleluya/Meditación": "Aleluya",
  Meditación: "Aleluya",
  Adoración: "Exposición del Santísimo",
};
export const normMoment = (m) => MOMENT_ALIASES[m] || m;
/**
 * Nombre que se muestra en pantalla. La clave guardada en las agendas no cambia,
 * para que los cantos ya guardados sigan en su mismo lugar.
 */
export const MOMENT_LABELS = {
  "Oración al Santísimo": "Adoración al Santísimo",
  "Adoración al Santísimo": "Bendición del Santísimo",
};
export const momentLabel = (m) => MOMENT_LABELS[m] || m;
/** Al cambiar el formato de una agenda, el momento equivalente en el otro formato. */
export const MOMENT_SWAPS = {
  Aleluya: "Honor y gloria",
  "Honor y gloria": "Aleluya",
  Viacrucis: "Comunión",
  "Exposición del Santísimo": ["Oración al Santísimo", "Comunión"],
  "Procesión del Santísimo": "Comunión",
  Bendición: ["A tan grande", "Comunión"],
  "Entrada del Santísimo": ["Exposición del Santísimo", "Comunión"],
  "Oración al Santísimo": ["Exposición del Santísimo", "Comunión"],
  "A tan grande": ["Bendición", "Comunión"],
  "Adoración al Santísimo": ["Exposición del Santísimo", "Comunión"],
  "Despedida del Santísimo": ["Exposición del Santísimo", "Comunión"],
};
export const REPEAT = {
  d: "Todos los días",
  w: "Cada semana",
  m: "Cada mes",
  y: "Cada año",
};
export const AGENDA_TYPES = {
  mis: {
    label: "Agendas",
    choice: "Agenda normal",
    section: "Próximas misas",
    past: "Agendas pasadas",
    create: "Nueva agenda de misa",
    color: "var(--acc)",
    moment: null,
    hint: "Misa dominical, boda, XV años…",
    nameLabel: "Nombre de la agenda",
    namePh: "Misa dominical",
  },
  ad: {
    label: "Exposición del Santísimo",
    choice: "Exposición del Santísimo",
    section: "Exposiciones del Santísimo",
    past: "Exposiciones pasadas",
    create: "Registrar exposición",
    color: "#B08A1E",
    moment: "Exposición del Santísimo",
    hint: "Hora santa, exposición del Santísimo…",
    nameLabel: "Nombre de la exposición",
    namePh: "Hora santa",
  },
  an: {
    label: "Animación",
    choice: "Animación",
    section: "Momentos de animación",
    past: "Animaciones pasadas",
    create: "Registrar animación",
    color: "#C4691A",
    moment: "Animación",
    hint: "Animación previa, retiros, convivios…",
    nameLabel: "Nombre de la animación",
    namePh: "Animación previa",
  },
  mix: {
    label: "Mixtas",
    choice: "Mixta",
    section: "Agendas mixtas",
    past: "Mixtas pasadas",
    create: "Nueva agenda mixta",
    color: "#6B4FA0",
    moment: null,
    hint: "Junta de 2 a 4 partes (misa, posadas, exposición del Santísimo, adoración a la cruz, lavatorio, adoración al Niño o animación) y elige el orden.",
    nameLabel: "Nombre de la agenda mixta",
    namePh: "Vigilia de Navidad",
  },
};
/**
 * Opciones del selector "Tipo de agenda". Las tres primeras son agendas de misa (type "mis")
 * con distinto formato; el resto coincide con AGENDA_TYPES.
 */
export const AGENDA_CHOICES = [
  { id: "mis", type: "mis", format: "normal", label: AGENDA_TYPES.mis.choice },
  {
    id: "cua",
    type: "mis",
    format: "cuaresma",
    label: "Agenda cuaresmal",
    hint: "Misas de Cuaresma: en lugar del Aleluya se canta Honor y gloria.",
    namePh: "Misa de Cuaresma",
  },
  {
    id: "san",
    type: "mis",
    format: "santisimo",
    label: "Agenda del Santísimo",
    hint: "Después de la comunión: cantos de exposición del Santísimo, bendición y salida.",
    namePh: "Misa con exposición del Santísimo",
  },
  ...["ad", "an", "mix"].map((k) => ({
    id: k,
    type: k,
    format: "normal",
    label: AGENDA_TYPES[k].choice,
  })),
];
/** Partes que se pueden juntar en una agenda mixta. */
export const PART_LABEL = {
  mis: "Misa",
  ad: "Exposición del Santísimo",
  an: "Animación",
  po: "Posadas",
  cr: "Adoración a la cruz",
  lv: "Lavatorio",
  nino: "Adoración al Niño",
};
/** Partes que no son de misa: sus cantos tienen un solo momento, fijo. */
export const FIXED_MOMENTS = {
  ad: AGENDA_TYPES.ad.moment,
  an: AGENDA_TYPES.an.moment,
  po: "Posadas",
  cr: "Adoración a la cruz",
  lv: "Lavatorio",
  nino: "Adoración al Niño",
};
export const fixedMomentOf = (part) => FIXED_MOMENTS[part] || null;
/** Secciones que se muestran en Inicio (las mixtas van dentro de "mis"). */
export const GROUPS = ["mis", "ad", "an"];

/** Colores de las categorías del cancionero, según el tiempo litúrgico. */
export const LITURGICAL = [
  {
    id: "ordinario",
    label: "Tiempo Ordinario",
    name: "Verde",
    color: "#008000",
  },
  { id: "adviento", label: "Adviento", name: "Morado", color: "#6A0DAD" },
  { id: "navidad", label: "Navidad", name: "Rosado", color: "#F4A7B9" },
  { id: "cuaresma", label: "Cuaresma", name: "Morado", color: "#6A0DAD" },
  { id: "pascua", label: "Pascua", name: "Rojo", color: "#C8102E" },
];
/** "ex" era un apartado aparte, igual a "ad": las agendas guardadas se leen como "ad". */
export const normPart = (p) => (p === "ex" ? "ad" : p);
export const MIX_PARTS = Object.keys(PART_LABEL);
export const MIX_SLOTS = [
  "Primero",
  "Segundo",
  "Tercero (opcional)",
  "Cuarto (opcional)",
];
