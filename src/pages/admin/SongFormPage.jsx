import { useRef } from "react";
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
import { isOther } from "../../lib/category";
import { NOTES, toSharp } from "../../lib/music";
import { isHttpUrl } from "../../lib/text";
import { mediaOf } from "../../lib/media";
import { create, update } from "../../services/firestore";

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

  const lyrRef = useRef(null);

  // Formato: ** negrita, __ cursiva.
  // Sin marca = quitar formato.
  const format = (mark) => {
    const ta = lyrRef.current;
    if (!ta) return;

    const a = ta.selectionStart,
      b = ta.selectionEnd;

    if (a === b) return toast("Selecciona primero el texto de la letra");

    const sel = v.lyrics.slice(a, b);

    const per = (fn) =>
      sel
        .split("\n")
        .map((l) =>
          l.trim()
            ? l.replace(/^(\s*)([\s\S]*?)(\s*)$/, (_, x, t, y) => x + fn(t) + y)
            : l,
        )
        .join("\n");

    let out;

    if (!mark) {
      out = sel.replace(/\*\*|__/g, "");
    } else {
      const lines = sel.split("\n").filter((l) => l.trim());

      const wrapped =
        lines.length > 0 &&
        lines.every((l) => {
          const t = l.trim();
          return (
            t.length > 2 * mark.length && t.startsWith(mark) && t.endsWith(mark)
          );
        });

      out = per((t) =>
        wrapped ? t.slice(mark.length, -mark.length) : mark + t + mark,
      );
    }

    set("lyrics", v.lyrics.slice(0, a) + out + v.lyrics.slice(b));

    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(a, a + out.length);
    });
  };

  const category = getCategory(v.categoryId),
    subs = category?.subs || [];

  const direct = isOther(category);
  const legacy = !!song && !song.subId;
  const needsSub = !!category && !direct;

  const submit = async (e) => {
    e.preventDefault();

    if (!v.title.trim() || !v.lyrics.trim())
      return toast("Escribe el título y la letra");

    if (!category) return toast("Elige la categoría del canto");

    if (needsSub && !v.subId && !legacy)
      return toast(
        subs.length
          ? "Elige la subcarpeta del canto"
          : "Esta categoría aún no tiene subcarpetas. Crea una primero",
      );

    if (!isHttpUrl(v.audioUrl.trim()) || !isHttpUrl(v.videoUrl.trim()))
      return toast("Los enlaces deben empezar con http");

    const data = {
      title: v.title.trim(),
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
      nav(-1);
    } catch {
      toast("No se pudo guardar");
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

        <Field
          label="Categoría"
          as="select"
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
        </Field>

        {needsSub &&
          (subs.length > 0 ? (
            <Field label="Subcarpeta" as="select" {...bind("subId")}>
              <option value="" disabled={!legacy}>
                {legacy ? "Sin subcarpeta" : "Elige la subcarpeta"}
              </option>
              {subs.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Field>
          ) : (
            <p className="mu hint">
              Esta categoría aún no tiene subcarpetas. Crea una en la categoría
              antes de agregar el canto.
            </p>
          ))}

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
            <label className="field">
              <span>Letra con acordes</span>

              <div
                className="fmt"
                role="toolbar"
                aria-label="Formato del texto seleccionado"
              >
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => format("**")}
                  title="Negrita"
                  aria-label="Negrita"
                >
                  <b>N</b>
                </button>

                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => format("__")}
                  title="Cursiva"
                  aria-label="Cursiva"
                >
                  <i>C</i>
                </button>

                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => format("")}
                  title="Quitar formato"
                  aria-label="Quitar formato"
                >
                  Sin formato
                </button>
              </div>

              <textarea
                ref={lyrRef}
                placeholder="[Re]Letra del canto [Sol]aquí"
                {...bind("lyrics")}
              />
            </label>

            <p className="mu hint">
              Selecciona una parte de la letra y toca N (negrita) o C (cursiva).
            </p>
          </div>

          <div className="preview">
            <h2>Vista previa</h2>

            <div className="card">
              {v.lyrics ? (
                <ChordSheet lyrics={v.lyrics} />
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
