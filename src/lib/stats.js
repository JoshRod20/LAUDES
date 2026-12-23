import { momentLabel } from "../config/constants";
import {
  AGENDA_TYPES,
  FIXED_MOMENTS,
  LITURGICAL,
  MOMENTS,
} from "../config/constants";
import { isOther } from "./category";
import { itemPart, momentOf } from "./agenda";
import { noteIndex } from "./music";

/** Color de cada tiempo litúrgico en las gráficas (Cuaresma se aclara para no confundirse con Adviento, que es del mismo morado). */
export const SEASON_COLOR = {
  ordinario: "#008000",
  adviento: "#6A0DAD",
  navidad: "#F4A7B9",
  cuaresma: "#A66BD6",
  pascua: "#C8102E",
  otras: "#546E7A",
  none: "#9AA4B7",
};
/** Un color por tipo de agenda, en el orden fijo de la paleta de gráficas. */
export const TYPE_COLOR = {
  mis: "#257de0",
  ad: "#f2a600",
  an: "#f47230",
  mix: "#00b894",
};
export const MONTHS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

const monthKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
export const monthLabel = (k) => {
  const [y, m] = k.split("-");
  return `${MONTHS[Number(m) - 1]} ${y.slice(2)}`;
};
/** Meses consecutivos entre dos claves "AAAA-MM" (ambas incluidas). */
function monthRange(a, b) {
  const out = [];
  let [y, m] = a.split("-").map(Number);
  const [y2, m2] = b.split("-").map(Number);
  while (y < y2 || (y === y2 && m <= m2)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    if (++m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

const tally = (list, keyOf) => {
  const m = new Map();
  list.forEach((x) => {
    const k = keyOf(x);
    m.set(k, (m.get(k) || 0) + 1);
  });
  return m;
};

/** Todos los números del panel, calculados con lo que ya tiene la app en memoria. */
export function computeStats({ songs, categories, agendas, events, notices }) {
  const catById = new Map(categories.map((c) => [c.id, c]));

  /* ── Cantos por categoría y subcarpeta ── */
  const seasonOf = (c) => {
    if (!c) return "none";
    if (isOther(c)) return "otras";
    return LITURGICAL.some((l) => l.id === c.season) ? c.season : "none";
  };
  const perCat = tally(songs, (s) => s.categoryId);
  const perSub = tally(songs, (s) => `${s.categoryId}/${s.subId || ""}`);
  const byCategory = categories.map((c) => {
    const season = seasonOf(c);
    const subs = (c.subs || []).map((b) => ({
      id: b.id,
      name: b.name,
      count: perSub.get(`${c.id}/${b.id}`) || 0,
    }));
    const loose = perSub.get(`${c.id}/`) || 0;
    if (loose)
      subs.push({
        id: "",
        name: isOther(c) ? "Directo en la categoría" : "Sin subcarpeta",
        count: loose,
      });
    return {
      id: c.id,
      name: c.name,
      season,
      color: SEASON_COLOR[season] || c.color,
      count: perCat.get(c.id) || 0,
      subs,
    };
  });
  const orphans = songs.filter((s) => !catById.has(s.categoryId)).length;

  /* ── Cantos por tiempo litúrgico ── */
  const seasonLabel = (id) =>
    id === "otras"
      ? "Otras categorías"
      : id === "none"
        ? "Sin tiempo asignado"
        : LITURGICAL.find((l) => l.id === id)?.label || id;
  const order = [...LITURGICAL.map((l) => l.id), "otras", "none"];
  const bySeason = order
    .map((id) => ({
      id,
      label: seasonLabel(id),
      color: SEASON_COLOR[id],
      count: byCategory
        .filter((c) => c.season === id)
        .reduce((n, c) => n + c.count, 0),
      cats: byCategory.filter((c) => c.season === id).length,
    }))
    .filter((s) => s.count > 0 || s.cats > 0);

  /* ── Uso en agendas ── */
  const useCount = new Map(); // songId -> veces
  const momentSongs = new Map(); // momento -> Map(songId -> veces)
  let items = 0;
  agendas.forEach((a) => {
    (a.items || []).forEach((it) => {
      if (!catById.size && !songs.length) return;
      items++;
      useCount.set(it.songId, (useCount.get(it.songId) || 0) + 1);
      const m = momentOf(itemPart(a, it), it.moment, a);
      if (!momentSongs.has(m)) momentSongs.set(m, new Map());
      const ms = momentSongs.get(m);
      ms.set(it.songId, (ms.get(it.songId) || 0) + 1);
    });
  });
  const songById = new Map(songs.map((s) => [s.id, s]));
  const rank = (m) =>
    [...m.entries()]
      .filter(([id]) => songById.has(id))
      .map(([id, count]) => ({ song: songById.get(id), count }))
      .sort(
        (a, b) =>
          b.count - a.count || a.song.title.localeCompare(b.song.title, "es"),
      );
  const momentNames = [
    ...new Set([...MOMENTS, ...Object.values(FIXED_MOMENTS)]),
  ];
  const byMoment = momentNames.map((name) => {
    const ms = momentSongs.get(name) || new Map();
    return {
      id: name,
      name: momentLabel(name),
      count: [...ms.values()].reduce((n, x) => n + x, 0),
      top: rank(ms).slice(0, 8),
    };
  });
  const usedRank = rank(useCount);
  const unused = songs
    .filter((s) => !useCount.has(s.id))
    .sort((a, b) => a.title.localeCompare(b.title, "es"));

  /* ── Agendas por tipo y por mes ── */
  const typeIds = Object.keys(AGENDA_TYPES);
  const byType = typeIds.map((t) => ({
    id: t,
    label: AGENDA_TYPES[t].label,
    color: TYPE_COLOR[t],
    count: agendas.filter((a) => a.type === t).length,
  }));
  const dated = agendas.filter((a) => a.dateTime);
  const agendaMonths = dated.length
    ? monthRange(
        dated
          .reduce(
            (m, a) => (a.dateTime < m ? a.dateTime : m),
            dated[0].dateTime,
          )
          .slice(0, 7),
        dated
          .reduce(
            (m, a) => (a.dateTime > m ? a.dateTime : m),
            dated[0].dateTime,
          )
          .slice(0, 7),
      )
    : [];
  const perMonthType = tally(
    dated,
    (a) => `${a.dateTime.slice(0, 7)}|${a.type}`,
  );
  const byMonth = agendaMonths.map((k) => ({
    key: k,
    label: monthLabel(k),
    parts: typeIds.map((t) => ({
      id: t,
      value: perMonthType.get(`${k}|${t}`) || 0,
    })),
  }));

  /* ── Tonos y capotrasto ── */
  const keyCount = Array.from({ length: 12 }, () => ({ major: 0, minor: 0 }));
  let noKey = 0;
  songs.forEach((s) => {
    const i = noteIndex(s.key);
    if (i === null) noKey++;
    else keyCount[i][s.minor ? "minor" : "major"]++;
  });
  const capoCount = tally(
    songs.filter((s) => Number(s.capo) > 0),
    (s) => Math.floor(Number(s.capo)),
  );
  const withCapo = songs.filter((s) => Number(s.capo) > 0).length;

  /* ── Recursos ── */
  const hasA = (s) => !!String(s.audioUrl || "").trim(),
    hasV = (s) => !!String(s.videoUrl || "").trim();
  const media = {
    both: songs.filter((s) => hasA(s) && hasV(s)).length,
    audio: songs.filter((s) => hasA(s) && !hasV(s)).length,
    video: songs.filter((s) => !hasA(s) && hasV(s)).length,
    none: songs.filter((s) => !hasA(s) && !hasV(s)).length,
  };
  const chordsIn = (s) => /\[[^\]]+\]/.test(String(s.lyrics || ""));
  const withChords = songs.filter(chordsIn).length;

  /* ── Autores ── */
  const authorMap = new Map();
  songs.forEach((s) => {
    const raw = String(s.author || "").trim();
    if (!raw) return;
    const k = raw.toLowerCase();
    const cur = authorMap.get(k) || { name: raw, count: 0 };
    cur.count++;
    authorMap.set(k, cur);
  });
  const authors = [...authorMap.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"),
  );
  const noAuthor = songs.filter((s) => !String(s.author || "").trim()).length;

  /* ── Altas de cantos por mes ── */
  const created = songs.filter((s) => Number(s.createdAt) > 0);
  const createdKeys = created.map((s) => monthKey(new Date(s.createdAt)));
  const addedMonths = createdKeys.length
    ? monthRange([...createdKeys].sort()[0], [...createdKeys].sort().at(-1))
    : [];
  const addedTally = tally(createdKeys, (k) => k);
  const added = addedMonths.map((k) => ({
    key: k,
    label: monthLabel(k),
    value: addedTally.get(k) || 0,
  }));

  return {
    totals: {
      songs: songs.length,
      categories: categories.length,
      subs: categories.reduce((n, c) => n + (c.subs || []).length, 0),
      agendas: agendas.length,
      items,
      events: events.length,
      notices: notices.length,
      authors: authors.length,
      unused: unused.length,
      withChords,
      withCapo,
      orphans,
    },
    byCategory,
    bySeason,
    byMoment,
    byType,
    byMonth,
    usedRank,
    unused,
    keys: keyCount,
    noKey,
    capoCount: [...capoCount.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([fret, count]) => ({ fret, count })),
    media,
    authors,
    noAuthor,
    added,
    noDate: songs.length - created.length,
  };
}