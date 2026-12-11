import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Page from "../../components/layout/Page";
import Segmented from "../../components/ui/Segmented";
import {
  BarList,
  ChartCard,
  Columns,
  Donut,
  Legend,
  Tile,
  TipProvider,
} from "../../components/stats/charts";
import { useData } from "../../context/DataContext";
import useNotation from "../../hooks/useNotation";
import { noteName } from "../../lib/music";
import { computeStats, TYPE_COLOR } from "../../lib/stats";
import { AGENDA_TYPES, HISTORY_MONTHS } from "../../config/constants";

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Panel de estadísticas del coordinador: todo se calcula en el momento con los datos de la app. */
export default function StatsPage() {
  const { songs, categories, agendas, events, notices, loading } = useData();
  const [notation] = useNotation();
  const st = useMemo(
    () => computeStats({ songs, categories, agendas, events, notices }),
    [songs, categories, agendas, events, notices],
  );

  const [season, setSeason] = useState(null); // filtro por tiempo litúrgico
  const [catId, setCatId] = useState(null); // categoría abierta para ver sus subcarpetas
  const [sortBy, setSortBy] = useState("count");
  const [momentId, setMomentId] = useState(null);
  const [hiddenTypes, setHiddenTypes] = useState([]);
  const [usedTab, setUsedTab] = useState("top");
  const [allAuthors, setAllAuthors] = useState(false);
  const toggle = (setter) => (id) =>
    setter((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
    );

  const t = st.totals;
  const pick = (cur, set) => (row) => set(cur === row.id ? null : row.id);

  /* ── Categorías (filtradas por tiempo y ordenadas) ── */
  const cats = st.byCategory
    .filter((c) => !season || c.season === season)
    .sort(
      (a, b) =>
        (sortBy === "count" ? b.count - a.count : 0) ||
        a.name.localeCompare(b.name, "es"),
    );
  const openCat = cats.find((c) => c.id === catId) || null;
  const seasonLabel = st.bySeason.find((s) => s.id === season)?.label;

  /* ── Momentos ── */
  const moments = st.byMoment.filter((m) => m.count > 0);
  const openMoment = moments.find((m) => m.id === momentId) || null;

  /* ── Agendas por mes (según los tipos que están encendidos) ── */
  const typeSeries = Object.fromEntries(
    Object.keys(AGENDA_TYPES).map((k) => [k, { name: AGENDA_TYPES[k].label }]),
  );
  const monthData = st.byMonth.map((m) => ({
    key: m.key,
    label: m.label,
    parts: m.parts
      .filter((p) => !hiddenTypes.includes(p.id))
      .map((p) => ({ ...p, color: TYPE_COLOR[p.id] })),
  }));

  /* ── Tonos ── */
  const keyData = st.keys.map((k, i) => ({
    key: String(i),
    label: noteName(i, notation),
    parts: [
      { id: "major", value: k.major, color: "#257de0" },
      { id: "minor", value: k.minor, color: "#f47230" },
    ],
  }));

  const mediaSlices = [
    {
      id: "both",
      label: "Audio y video",
      value: st.media.both,
      color: "#257de0",
    },
    {
      id: "audio",
      label: "Solo audio",
      value: st.media.audio,
      color: "#f47230",
    },
    {
      id: "video",
      label: "Solo video",
      value: st.media.video,
      color: "#00b894",
    },
    {
      id: "none",
      label: "Sin recursos",
      value: st.media.none,
      color: "#9AA4B7",
    },
  ];
  const chordSlices = [
    { id: "yes", label: "Con acordes", value: t.withChords, color: "#257de0" },
    {
      id: "no",
      label: "Solo letra",
      value: t.songs - t.withChords,
      color: "#9AA4B7",
    },
  ];
  const capoRows = [
    {
      id: 0,
      label: "Sin capotrasto",
      value: t.songs - t.withCapo,
      color: "#9AA4B7",
    },
    ...st.capoCount.map((c) => ({
      id: c.fret,
      label: `Traste ${c.fret}`,
      value: c.count,
    })),
  ];

  const authors = allAuthors ? st.authors : st.authors.slice(0, 10);

  if (loading)
    return (
      <Page title="Estadísticas" subtitle="Panel del coordinador" back>
        <p className="mu">Cargando…</p>
      </Page>
    );
  if (!t.songs && !t.agendas)
    return (
      <Page title="Estadísticas" subtitle="Panel del coordinador" back>
        <p className="mu st-empty">
          Aún no hay cantos ni agendas registrados para mostrar estadísticas.
        </p>
      </Page>
    );

  return (
    <Page title="Estadísticas" subtitle="Panel del coordinador" back>
      <TipProvider>
        <div className="st">
          <div className="st-tiles">
            <Tile
              value={t.songs}
              label="Cantos"
              hint={`${plural(t.categories, "categoría", "categorías")} · ${plural(t.subs, "subcarpeta", "subcarpetas")}`}
            />
            <Tile
              value={t.agendas}
              label="Agendas guardadas"
              hint={`${t.items} cantos programados`}
            />
            <Tile
              value={t.unused}
              label="Cantos sin usar"
              hint="en ninguna agenda guardada"
            />
            <Tile
              value={t.authors}
              label="Autores"
              hint={
                t.noAuthor
                  ? `${t.noAuthor} cantos sin autor`
                  : "todos con autor"
              }
            />
            <Tile
              value={t.events}
              label="Actividades"
              hint="en el calendario"
            />
            <Tile value={t.notices} label="Avisos" hint="publicados" />
          </div>

          {t.orphans > 0 && (
            <p className="st-note">
              {plural(t.orphans, "canto está", "cantos están")} en una categoría
              que ya no existe y no aparece en las gráficas por carpeta.
            </p>
          )}

          <div className="st-grid2">
            <ChartCard
              title="Cantos por tiempo litúrgico"
              sub="Toca un tiempo para filtrar las categorías."
              table={{
                head: ["Tiempo", "Categorías", "Cantos"],
                rows: st.bySeason.map((s) => [s.label, s.cats, s.count]),
              }}
            >
              <Donut
                slices={st.bySeason.map((s) => ({
                  id: s.id,
                  label: s.label,
                  value: s.count,
                  color: s.color,
                }))}
                selectedId={season}
                onSelect={pick(season, (v) => {
                  setSeason(v);
                  setCatId(null);
                })}
                center={{ big: t.songs, small: "cantos" }}
              />
            </ChartCard>

            <ChartCard
              title={
                openCat
                  ? `Subcarpetas de ${openCat.name}`
                  : "Cantos por categoría"
              }
              sub={
                openCat
                  ? plural(openCat.count, "canto", "cantos") + " en total"
                  : seasonLabel
                    ? `Solo ${seasonLabel}. Toca una categoría para ver sus subcarpetas.`
                    : "Toca una categoría para ver sus subcarpetas."
              }
              tools={
                openCat ? (
                  <button
                    type="button"
                    className="btn alt sm"
                    onClick={() => setCatId(null)}
                  >
                    ← Categorías
                  </button>
                ) : (
                  <>
                    {season && (
                      <button
                        type="button"
                        className="btn alt sm"
                        onClick={() => setSeason(null)}
                      >
                        Quitar filtro
                      </button>
                    )}
                    <Segmented
                      label="Orden"
                      value={sortBy}
                      options={[
                        ["count", "Más cantos"],
                        ["name", "A–Z"],
                      ]}
                      onChange={setSortBy}
                    />
                  </>
                )
              }
              table={
                openCat
                  ? {
                      head: ["Subcarpeta", "Cantos"],
                      rows: openCat.subs.map((s) => [s.name, s.count]),
                    }
                  : {
                      head: ["Categoría", "Tiempo", "Cantos"],
                      rows: cats.map((c) => [
                        c.name,
                        st.bySeason.find((s) => s.id === c.season)?.label,
                        c.count,
                      ]),
                    }
              }
            >
              {openCat ? (
                <BarList
                  rows={[...openCat.subs]
                    .sort(
                      (a, b) =>
                        (sortBy === "count" ? b.count - a.count : 0) ||
                        a.name.localeCompare(b.name, "es"),
                    )
                    .map((s) => ({
                      id: s.id || "_",
                      label: s.name,
                      value: s.count,
                      color: openCat.color,
                    }))}
                  total={openCat.count}
                  empty="Esta categoría no tiene subcarpetas."
                />
              ) : (
                <BarList
                  rows={cats.map((c) => ({
                    id: c.id,
                    label: c.name,
                    value: c.count,
                    color: c.color,
                    extra: [{ label: "Subcarpetas", value: c.subs.length }],
                  }))}
                  total={t.songs}
                  onSelect={(r) => setCatId(r.id)}
                  empty="No hay categorías en este tiempo."
                />
              )}
            </ChartCard>
          </div>

          <ChartCard
            title="Momentos de la misa"
            sub="Cuántas veces se ha programado un canto en cada momento. Toca uno para ver los más cantados."
            table={{
              head: ["Momento", "Cantos programados"],
              rows: st.byMoment.map((m) => [m.name, m.count]),
            }}
          >
            <BarList
              rows={moments.map((m) => ({
                id: m.id,
                label: m.name,
                value: m.count,
                unit: "Programados",
              }))}
              total={t.items}
              selectedId={momentId}
              onSelect={pick(momentId, setMomentId)}
              empty="Aún no hay cantos programados en agendas."
            />
            {openMoment && (
              <div className="st-sub">
                <h4>Más cantados en {openMoment.name}</h4>
                <ol className="st-rank">
                  {openMoment.top.map((r) => (
                    <li key={r.song.id}>
                      <Link to={`/canto/${r.song.id}`}>{r.song.title}</Link>
                      <em>{plural(r.count, "vez", "veces")}</em>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </ChartCard>

          <ChartCard
            title="Agendas por mes"
            sub={`Solo se conservan las agendas de los últimos ${HISTORY_MONTHS} meses y las próximas. Usa la leyenda para mostrar u ocultar tipos.`}
            tools={
              <Legend
                items={st.byType.map((x) => ({
                  id: x.id,
                  label: `${x.label} (${x.count})`,
                  color: x.color,
                }))}
                hidden={hiddenTypes}
                onToggle={toggle(setHiddenTypes)}
              />
            }
            table={{
              head: ["Mes", ...st.byType.map((x) => x.label)],
              rows: st.byMonth.map((m) => [
                m.label,
                ...m.parts.map((p) => p.value),
              ]),
            }}
          >
            <Columns data={monthData} series={typeSeries} unit="Agendas" />
          </ChartCard>

          <ChartCard
            title="Uso de los cantos"
            sub="Según las agendas guardadas."
            tools={
              <Segmented
                label="Lista"
                value={usedTab}
                options={[
                  ["top", "Más usados"],
                  ["unused", `Sin usar (${t.unused})`],
                ]}
                onChange={setUsedTab}
              />
            }
            table={{
              head: ["Canto", "Veces en agendas"],
              rows: st.usedRank
                .slice(0, 20)
                .map((r) => [r.song.title, r.count]),
            }}
          >
            {usedTab === "top" ? (
              <BarList
                rows={st.usedRank
                  .slice(0, 10)
                  .map((r) => ({
                    id: r.song.id,
                    label: r.song.title,
                    value: r.count,
                    unit: "Veces",
                  }))}
                empty="Aún no hay cantos programados en agendas."
                onSelect={null}
              />
            ) : st.unused.length ? (
              <ul className="st-chips">
                {st.unused.map((s) => (
                  <li key={s.id}>
                    <Link to={`/canto/${s.id}`}>{s.title}</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mu st-empty">
                Todos los cantos se han usado en alguna agenda.
              </p>
            )}
          </ChartCard>

          <ChartCard
            title="Tonos de los cantos"
            sub="Tono original con el que está guardado cada canto."
            tools={
              <Legend
                items={[
                  { id: "major", label: "Mayor", color: "#257de0" },
                  { id: "minor", label: "Menor", color: "#f47230" },
                ]}
              />
            }
            table={{
              head: ["Tono", "Mayor", "Menor"],
              rows: st.keys.map((k, i) => [
                noteName(i, notation),
                k.major,
                k.minor,
              ]),
            }}
          >
            <Columns
              data={keyData}
              series={{ major: { name: "Mayor" }, minor: { name: "Menor" } }}
              slot={40}
            />
          </ChartCard>

          <div className="st-grid2">
            <ChartCard
              title="Audio y video"
              sub="Cantos con enlace de ensayo."
              table={{
                head: ["Recursos", "Cantos"],
                rows: mediaSlices.map((s) => [s.label, s.value]),
              }}
            >
              <Donut
                slices={mediaSlices}
                center={{
                  big: st.media.both + st.media.audio + st.media.video,
                  small: "con recursos",
                }}
              />
            </ChartCard>
            <ChartCard
              title="Letra con acordes"
              sub="Cantos que tienen acordes escritos."
              table={{
                head: ["Tipo", "Cantos"],
                rows: chordSlices.map((s) => [s.label, s.value]),
              }}
            >
              <Donut
                slices={chordSlices}
                center={{
                  big: t.songs
                    ? `${Math.round((t.withChords / t.songs) * 100)}%`
                    : "0%",
                  small: "con acordes",
                }}
              />
            </ChartCard>
          </div>

          <div className="st-grid2">
            <ChartCard
              title="Capotrasto"
              sub="Traste que usa cada canto."
              table={{
                head: ["Capotrasto", "Cantos"],
                rows: capoRows.map((r) => [r.label, r.value]),
              }}
            >
              <BarList rows={capoRows} total={t.songs} />
            </ChartCard>
            <ChartCard
              title="Autores"
              sub={
                st.noAuthor
                  ? `${plural(st.noAuthor, "canto no tiene", "cantos no tienen")} autor.`
                  : "Cantos por autor."
              }
              tools={
                st.authors.length > 10 && (
                  <button
                    type="button"
                    className="btn alt sm"
                    onClick={() => setAllAuthors((v) => !v)}
                  >
                    {allAuthors ? "Ver menos" : `Ver los ${st.authors.length}`}
                  </button>
                )
              }
              table={{
                head: ["Autor", "Cantos"],
                rows: st.authors.map((a) => [a.name, a.count]),
              }}
            >
              <BarList
                rows={authors.map((a) => ({
                  id: a.name,
                  label: a.name,
                  value: a.count,
                }))}
                total={t.songs}
                empty="Ningún canto tiene autor."
              />
            </ChartCard>
          </div>

          <ChartCard
            title="Cantos agregados por mes"
            sub={
              st.noDate
                ? `${plural(st.noDate, "canto es", "cantos son")} anteriores al registro de fechas y no se cuentan aquí.`
                : "Fecha en que se registró cada canto."
            }
            table={{
              head: ["Mes", "Cantos nuevos"],
              rows: st.added.map((m) => [m.label, m.value]),
            }}
          >
            <Columns
              data={st.added.map((m) => ({
                key: m.key,
                label: m.label,
                parts: [{ id: "n", value: m.value, color: "var(--st-1)" }],
              }))}
              series={{ n: { name: "Cantos nuevos" } }}
            />
          </ChartCard>
        </div>
      </TipProvider>
    </Page>
  );
}
