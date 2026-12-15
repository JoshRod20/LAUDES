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
export const MOMENTS = [
  "Entrada",
  "Piedad",
  "Gloria",
  "Salmo",
  "Aleluya/Meditación",
  "Ofertorio",
  "Santo",
  "Padre nuestro",
  "Cordero de Dios",
  "Comunión",
  "Salida",
];
/** Nombres que tenían antes algunos momentos (las agendas ya guardadas los conservan): se leen con el nombre actual. */
export const MOMENT_ALIASES = {
  Aleluya: "Aleluya/Meditación",
  Meditación: "Aleluya/Meditación",
};
export const normMoment = (m) => MOMENT_ALIASES[m] || m;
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
    label: "Adoración",
    choice: "Adoración",
    section: "Momentos de adoración",
    past: "Adoraciones pasadas",
    create: "Registrar adoración",
    color: "#B08A1E",
    moment: "Adoración",
    hint: "Hora santa, exposición del Santísimo…",
    nameLabel: "Nombre de la adoración",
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
    hint: "Junta 2 o 3 partes (agenda normal, animación y adoración) y elige el orden.",
    nameLabel: "Nombre de la agenda mixta",
    namePh: "Vigilia de Navidad",
  },
};
/** Partes que se pueden juntar en una agenda mixta. */
export const PART_LABEL = { mis: "Misa", ad: "Adoración", an: "Animación" };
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
export const MIX_PARTS = Object.keys(PART_LABEL);
export const MIX_SLOTS = ["Primero", "Segundo", "Último (opcional)"];
