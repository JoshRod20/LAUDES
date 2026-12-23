import { useDeferredValue, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Page from "../../components/layout/Page";
import NotFound from "../../components/layout/NotFound";
import ChordSheet from "../../components/music/ChordSheet";
import Button from "../../components/ui/Button";
import Empty from "../../components/ui/Empty";
import Field from "../../components/ui/Field";
import { COL } from "../../config/constants";
import { useData } from "../../context/DataContext";
import { useToast } from "../../context/ToastContext";
import useForm from "../../hooks/useForm";
import useUnsavedGuard from "../../hooks/useUnsavedGuard"; // CAMBIOS SIN GUARDAR
import { isOther } from "../../lib/category";
import {
  BULLETS,
  BULLET_IDS,
  BULLET_LABELS,
  INDENT,
  SIZE,
  SPACINGS,
  clearLine,
  patchLine,
  splitLine,
} from "../../lib/lyricFormat";
import { NOTES, toSharp } from "../../lib/music";
import { isHttpUrl } from "../../lib/text";
import { mediaOf } from "../../lib/media";
import { create, update } from "../../services/firestore";
import SelectSheet from "../../components/ui/SelectSheet";

const FRETS = Array.from({ length: 12 }, (_, i) => String(i + 1));

/** Avisa qué tipo de enlace se detectó y si se podrá reproducir dentro de la app. */
function MediaHint({ url }) {
  const m = mediaOf(url);
  if (!String(url || "").trim()) return null;
  return (
    <p className="mu hint">
      {!m
        ? "El enlace debe empezar con http."
        : m.src
          ? `Detectado: ${m.label}. Se reproducirá dentro de la app.`
          : `Detectado: ${m.label}. No se puede reproducir dentro de la app; se abrirá fuera.`}
    </p>
  );
}

const Ico = ({ d }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

const ALIGN_BTNS = [
  {
    id: "izq",
    label: "Alinear a la izquierda",
    d: "M4 6h16M4 10h10M4 14h16M4 18h10",
  },
  { id: "centro", label: "Centrar", d: "M4 6h16M7 10h10M4 14h16M7 18h10" },
  {
    id: "der",
    label: "Alinear a la derecha",
    d: "M4 6h16M10 10h10M4 14h16M10 18h10",
  },
  { id: "just", label: "Justificar", d: "M4 6h16M4 10h16M4 14h16M4 18h16" },
];

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

/** Desde el inicio de la primera línea tocada hasta el final de la última (sin contar el salto de línea). */
function lineRange(text, a, b) {
  const start = a === 0 ? 0 : text.lastIndexOf("\n", a - 1) + 1;
  // Si la selección termina justo al empezar una línea, esa última línea no cuenta
  const end = b > a && text[b - 1] === "\n" ? b - 1 : b;
  const nl = text.indexOf("\n", end);
  return [start, nl < 0 ? text.length : nl];
}

export default function SongFormPage() {
  const { songId } = useParams();
  const { getSong, categories, loading } = useData();
  const song = songId && getSong(songId);

  if (songId && !song) return <NotFound loading={loading} />;
  if (loading) return <NotFound loading />;

  if (!categories.length)
    return (
      <Page title="Nuevo canto" back>
        <Empty>Primero crea una categoría en el Cancionero.</Empty>
      </Page>
    );

  return <SongForm song={song || null} />;
}

function SongForm({ song }) {
  const { categories, getCategory } = useData();
  const toast = useToast(),
    nav = useNavigate();

  const {
    values: v,
    bind,
    set,
  } = useForm({
    title: song?.title || "",
    author: song?.author || "",
    key: toSharp(song?.key) || "Do",
    minor: song?.minor ? "1" : "0",
    capoOn: song?.capo > 0 ? "1" : "0",
    capo: song?.capo > 0 ? String(song.capo) : "1",
    categoryId: song?.categoryId || "",
    subId: song?.subId || "",
    audioUrl: song?.audioUrl || "",
    videoUrl: song?.videoUrl || "",
    lyrics: song?.lyrics || "",
  });

  // CAMBIOS SIN GUARDAR: se compara con lo que había al abrir la pantalla.
  const [start] = useState(() => JSON.stringify(v));
  const dirty = JSON.stringify(v) !== start;

  const lyrRef = useRef(null);
  const previewLyrics = useDeferredValue(v.lyrics);

  // Formato de la línea donde está el cursor (para marcar los botones)
  const [cur, setCur] = useState({});
  const syncSel = (ta) => {
    const [s, e] = lineRange(ta.value, ta.selectionStart, ta.selectionStart);
    const next = splitLine(ta.value.slice(s, e)).attrs;
    // Solo se vuelve a dibujar si cambió algo (mover el cursor no debe costar nada)
    setCur((p) => (JSON.stringify(p) === JSON.stringify(next) ? p : next));
  };
  const curSize = cur.size || SIZE.normal;

  // Un cambio de formato no debe mover la pantalla ni el cuadro de texto, ni abrir el teclado:
  // se guarda dónde estaba todo y se deja igual.
  const snapshot = (ta) => ({
    top: ta.scrollTop,
    y: window.scrollY,
    focused: document.activeElement === ta,
  });
  const settle = (ta, snap, a, b) =>
    requestAnimationFrame(() => {
      if (snap.focused) ta.focus({ preventScroll: true });
      ta.setSelectionRange(a, b);
      ta.scrollTop = snap.top;
      if (window.scrollY !== snap.y) window.scrollTo(window.scrollX, snap.y);
      syncSel(ta);
    });

  // Formato de texto: ** negrita, __ cursiva (sobre el texto seleccionado).
  const format = (mark) => {
    const ta = lyrRef.current;
    if (!ta) return;

    const a = ta.selectionStart,
      b = ta.selectionEnd;

    if (a === b) return toast("Selecciona primero el texto de la letra");

    const snap = snapshot(ta);
    const sel = v.lyrics.slice(a, b);

    // El bloque de formato de párrafo {tam=…} del inicio de cada línea no se toca
    const per = (fn) =>
      sel
        .split("\n")
        .map((l) => {
          const { head, body } = splitLine(l);
          return body.trim()
            ? head +
                body.replace(
                  /^(\s*)([\s\S]*?)(\s*)$/,
                  (_, x, t, y) => x + fn(t) + y,
                )
            : l;
        })
        .join("\n");

    const lines = sel
      .split("\n")
      .map((l) => splitLine(l).body)
      .filter((l) => l.trim());

    const wrapped =
      lines.length > 0 &&
      lines.every((l) => {
        const t = l.trim();
        return (
          t.length > 2 * mark.length && t.startsWith(mark) && t.endsWith(mark)
        );
      });

    const out = per((t) =>
      wrapped ? t.slice(mark.length, -mark.length) : mark + t + mark,
    );

    set("lyrics", v.lyrics.slice(0, a) + out + v.lyrics.slice(b));
    settle(ta, snap, a, a + out.length);
  };

  // Formato de párrafo (tamaño, alineación, sangría, interlineado): actúa sobre
  // las líneas de la selección, o sobre la línea del cursor si no hay selección.
  const applyLines = (fn) => {
    const ta = lyrRef.current;
    if (!ta) return;

    const a = ta.selectionStart,
      b = ta.selectionEnd;
    const snap = snapshot(ta);
    const [s, e] = lineRange(v.lyrics, a, b);
    const lines = v.lyrics.slice(s, e).split("\n");

    if (!lines.some((l) => splitLine(l).body.trim()))
      return toast("Pon el cursor en una línea con letra");

    const out = lines
      .map((l) => (splitLine(l).body.trim() ? fn(l) : l))
      .join("\n");

    set("lyrics", v.lyrics.slice(0, s) + out + v.lyrics.slice(e));

    const first = out.split("\n")[0];
    const delta = first.length - lines[0].length;
    const headLen = splitLine(first).head.length;

    if (a === b) {
      const p = Math.max(s + headLen, a + delta);
      settle(ta, snap, p, p);
    } else settle(ta, snap, s, s + out.length);
  };

  const stepSize = (d) =>
    applyLines((l) => {
      const n = clamp(
        (splitLine(l).attrs.size || SIZE.normal) + d,
        SIZE.min,
        SIZE.max,
      );
      return patchLine(l, { size: n === SIZE.normal ? null : n });
    });

  const stepIndent = (d) =>
    applyLines((l) => {
      const n = clamp(
        (splitLine(l).attrs.indent || 0) + d,
        INDENT.min,
        INDENT.max,
      );
      return patchLine(l, { indent: n || null });
    });

  const setAlign = (id) =>
    applyLines((l) => patchLine(l, { align: id === "izq" ? null : id }));

  // Viñeta al inicio de la línea (de la línea del cursor o de todas las seleccionadas)
  const setBullet = (id) =>
    applyLines((l) => patchLine(l, { bullet: id || null }));

  const setSpacing = (val) =>
    applyLines((l) =>
      patchLine(l, { spacing: val === "" ? null : Number(val) }),
    );

  // Quitar formato: con texto seleccionado quita también negrita y cursiva de esa parte
  const clearFormat = () => {
    const ta = lyrRef.current;
    if (!ta) return;

    const a = ta.selectionStart,
      b = ta.selectionEnd;
    const snap = snapshot(ta);
    const [s, e] = lineRange(v.lyrics, a, b);
    const bb = Math.min(b, e);

    const block =
      a === b
        ? v.lyrics.slice(s, e)
        : v.lyrics.slice(s, a) +
          v.lyrics.slice(a, bb).replace(/\*\*|__/g, "") +
          v.lyrics.slice(bb, e);

    const out = block.split("\n").map(clearLine).join("\n");

    set("lyrics", v.lyrics.slice(0, s) + out + v.lyrics.slice(e));

    if (a === b) {
      const p = Math.max(s, a - (block.length - out.length));
      settle(ta, snap, p, p);
    } else settle(ta, snap, s, s + out.length);
  };

  // Los botones no le quitan el foco (ni el teclado) a la letra
  const keep = { onMouseDown: (e) => e.preventDefault() };

  const category = getCategory(v.categoryId),
    subs = category?.subs || [];

  const direct = isOther(category);
  const legacy = !!song && !song.subId;
  const needsSub = !!category && !direct;

  /** CAMBIOS SIN GUARDAR: valida y guarda. Devuelve true si se guardó. No navega. */
  const persist = async () => {
    if (!v.title.trim() || !v.lyrics.trim()) {
      toast("Escribe el título y la letra");
      return false;
    }

    if (!category) {
      toast("Elige la categoría del canto");
      return false;
    }

    if (needsSub && !v.subId && !legacy) {
      toast(
        subs.length
          ? "Elige la subcarpeta del canto"
          : "Esta categoría aún no tiene subcarpetas. Crea una primero",
      );
      return false;
    }

    if (!isHttpUrl(v.audioUrl.trim()) || !isHttpUrl(v.videoUrl.trim())) {
      toast("Los enlaces deben empezar con http");
      return false;
    }

    const data = {
      title: v.title.trim(),
      author: v.author.trim(),
      key: v.key,
      minor: v.minor === "1",
      capo: v.capoOn === "1" ? Number(v.capo) : 0,
      categoryId: v.categoryId,
      subId: direct ? "" : v.subId,
      audioUrl: v.audioUrl.trim(),
      videoUrl: v.videoUrl.trim(),
      lyrics: v.lyrics.trim(),
    };

    try {
      song
        ? await update(COL.songs, song.id, data)
        : await create(COL.songs, data);

      toast("Canto guardado");
      return true;
    } catch {
      toast("No se pudo guardar");
      return false;
    }
  };

  // CAMBIOS SIN GUARDAR: aviso al salir con cambios (Guardar / Descartar / Seguir editando).
  const { allowLeave } = useUnsavedGuard(dirty, persist);

  const submit = async (e) => {
    e.preventDefault();
    if (await persist()) {
      allowLeave();
      nav(-1);
    }
  };

  return (
    <Page
      title={song ? "Editar canto" : "Nuevo canto"}
      subtitle="Escribe los acordes entre corchetes"
      back
    >
      <form onSubmit={submit}>
        <Field label="Título" maxLength={80} {...bind("title")} />

        <Field
          label="Autor (opcional)"
          maxLength={60}
          placeholder="Nombre del autor o compositor"
          autoComplete="off"
          {...bind("author")}
        />

        <Field label="Tono original" as="select" {...bind("key")}>
          {NOTES.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </Field>

        <Field label="Modo" as="select" {...bind("minor")}>
          <option value="0">Mayor</option>
          <option value="1">Menor</option>
        </Field>

        <Field label="¿Usa capotrasto?" as="select" {...bind("capoOn")}>
          <option value="0">No</option>
          <option value="1">Sí</option>
        </Field>

        {v.capoOn === "1" && (
          <Field label="Número de traste" as="select" {...bind("capo")}>
            {FRETS.map((n) => (
              <option key={n} value={n}>
                Traste {n}
              </option>
            ))}
          </Field>
        )}

        <div className="ss-pair">
          <SelectSheet
            label="Categoría"
            value={v.categoryId}
            onChange={(e) => {
              set("categoryId", e.target.value);
              set("subId", "");
            }}
          >
            <option value="" disabled>
              Elige la categoría
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectSheet>

          {needsSub &&
            (subs.length > 0 ? (
              <SelectSheet label="Subcarpeta" {...bind("subId")}>
                <option value="" disabled={!legacy}>
                  {legacy ? "Sin subcarpeta" : "Elige la subcarpeta"}
                </option>
                {subs.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </SelectSheet>
            ) : (
              <p className="mu hint">
                Esta categoría aún no tiene subcarpetas. Crea una en la categoría
                antes de agregar el canto.
              </p>
            ))}
        </div>

        <Field
          label="Audio de ensayo (mp3, Drive, YouTube o TikTok · opcional)"
          type="url"
          placeholder="https://"
          {...bind("audioUrl")}
        />
        <MediaHint url={v.audioUrl} />

        <Field
          label="Video (YouTube o TikTok · opcional)"
          type="url"
          placeholder="https://"
          {...bind("videoUrl")}
        />
        <MediaHint url={v.videoUrl} />

        {/* Letra con barra de formato + vista previa (lado a lado en pantallas anchas) */}
        <div className="editsplit">
          <div>
            <label className="field" htmlFor="song-lyrics">
              <span>Letra con acordes</span>

              <div
                className="fmtbar"
                role="toolbar"
                aria-label="Formato de la letra"
              >
                <div
                  className="grp"
                  role="group"
                  aria-label="Tamaño de la línea"
                >
                  <button
                    type="button"
                    {...keep}
                    onClick={() => stepSize(-SIZE.step)}
                    disabled={curSize <= SIZE.min}
                    title="Reducir el tamaño de la línea"
                    aria-label="Reducir tamaño"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    className="sz"
                    {...keep}
                    onClick={() =>
                      applyLines((l) => patchLine(l, { size: null }))
                    }
                    title="Volver al tamaño normal"
                    aria-label={`Tamaño ${curSize}%. Tocar para volver al normal`}
                  >
                    {curSize}%
                  </button>
                  <button
                    type="button"
                    {...keep}
                    onClick={() => stepSize(SIZE.step)}
                    disabled={curSize >= SIZE.max}
                    title="Aumentar el tamaño de la línea"
                    aria-label="Aumentar tamaño"
                  >
                    +
                  </button>
                </div>

                <div className="grp" role="group" aria-label="Estilo del texto">
                  <button
                    type="button"
                    {...keep}
                    onClick={() => format("**")}
                    title="Negrita (texto seleccionado)"
                    aria-label="Negrita"
                  >
                    <b>B</b>
                  </button>
                  <button
                    type="button"
                    {...keep}
                    onClick={() => format("__")}
                    title="Cursiva (texto seleccionado)"
                    aria-label="Cursiva"
                  >
                    <i>I</i>
                  </button>
                </div>

                <div className="grp" role="group" aria-label="Alineación">
                  {ALIGN_BTNS.map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      {...keep}
                      onClick={() => setAlign(x.id)}
                      aria-pressed={(cur.align || "izq") === x.id}
                      title={x.label}
                      aria-label={x.label}
                    >
                      <Ico d={x.d} />
                    </button>
                  ))}
                </div>

                <div className="grp" role="group" aria-label="Sangría">
                  <button
                    type="button"
                    {...keep}
                    onClick={() => stepIndent(-1)}
                    disabled={!cur.indent}
                    title="Disminuir sangría"
                    aria-label="Disminuir sangría"
                  >
                    <Ico d="M4 6h16M12 10h8M12 14h8M4 18h16M8 9l-3 3 3 3" />
                  </button>
                  <button
                    type="button"
                    {...keep}
                    onClick={() => stepIndent(1)}
                    disabled={(cur.indent || 0) >= INDENT.max}
                    title="Aumentar sangría"
                    aria-label="Aumentar sangría"
                  >
                    <Ico d="M4 6h16M12 10h8M12 14h8M4 18h16M5 9l3 3-3 3" />
                  </button>
                </div>

                <div className="grp" role="group" aria-label="Viñetas">
                  <button
                    type="button"
                    {...keep}
                    onClick={() => setBullet(cur.bullet ? "" : "punto")}
                    aria-pressed={!!cur.bullet}
                    title="Poner o quitar la viñeta de la línea"
                    aria-label="Viñeta"
                  >
                    <Ico d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
                  </button>
                  <select
                    value={cur.bullet || ""}
                    onChange={(e) => setBullet(e.target.value)}
                    title="Estilo de la viñeta"
                    aria-label="Estilo de la viñeta"
                  >
                    <option value="">Sin viñeta</option>
                    {BULLET_IDS.map((id) => (
                      <option key={id} value={id}>
                        {BULLETS[id]} {BULLET_LABELS[id]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grp">
                  <select
                    value={cur.spacing != null ? String(cur.spacing) : ""}
                    onChange={(e) => setSpacing(e.target.value)}
                    title="Interlineado de la línea"
                    aria-label="Interlineado"
                  >
                    <option value="">Interlineado</option>
                    {SPACINGS.map((n) => (
                      <option key={n} value={String(n)}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grp">
                  <button
                    type="button"
                    {...keep}
                    onClick={clearFormat}
                    title="Quitar el formato de las líneas (y negrita/cursiva del texto seleccionado)"
                    aria-label="Quitar formato"
                  >
                    Sin formato
                  </button>
                </div>
              </div>

              <textarea
                id="song-lyrics"
                ref={lyrRef}
                placeholder="[Re]Letra del canto [Sol]aquí"
                {...bind("lyrics")}
                onChange={(e) => {
                  set("lyrics", e.target.value);
                  syncSel(e.target);
                }}
                onSelect={(e) => syncSel(e.target)}
              />
            </label>

            <p className="mu hint">
              Tamaño, alineación, sangría, viñeta e interlineado se aplican a la
              línea donde está el cursor (o a todas las líneas seleccionadas).
              Para negrita o cursiva, selecciona antes el texto. Si una línea
              queda muy apretada, bájale el tamaño: las palabras no se cortan.
            </p>
          </div>

          <div className="preview">
            <h2>Vista previa</h2>

            <div className="card">
              {v.lyrics ? (
                <ChordSheet lyrics={previewLyrics} />
              ) : (
                <span className="mu">Aquí verás la letra con los acordes.</span>
              )}
            </div>
          </div>
        </div>

        <Button type="submit">Guardar canto</Button>
      </form>
    </Page>
  );
}