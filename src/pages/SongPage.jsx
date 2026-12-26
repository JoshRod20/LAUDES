import { momentLabel } from "../config/constants";
import { useEffect, useLayoutEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Page from "../components/layout/Page";
import NotFound from "../components/layout/NotFound";
import AutoScroll from "../components/music/AutoScroll";
import ChordSheet from "../components/music/ChordSheet";
import NotationToggle from "../components/music/NotationToggle";
import MediaPlayer from "../components/music/MediaPlayer";
import SongFullscreen from "../components/music/SongFullscreen";
import SongShareSheet from "../components/music/SongShareSheet";
import Transposer from "../components/music/Transposer";
import ActionBar from "../components/ui/ActionBar";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useToast, useConfirm } from "../context/ToastContext";
import useNotation from "../hooks/useNotation";
import useSongView from "../hooks/useSongView";
import { playlistOf } from "../lib/agenda";
import { mediaOf } from "../lib/media";
import MediaButtons from "../components/music/MediaButtons";
import {
  capoOf,
  capoText,
  isKey,
  keyName,
  semitones,
  toSharp,
} from "../lib/music";
import { remove } from "../services/firestore";
import { COL } from "../config/constants";

export default function SongPage() {
  const { songId } = useParams();
  const [params, setParams] = useSearchParams();
  const { getSong, getAgenda, loading } = useData();
  const { isAdmin } = useAuth();
  const toast = useToast(),
    ask = useConfirm(),
    nav = useNavigate();
  const [notation] = useNotation();
  const view = useSongView("page");
  const [navH, setNavH] = useState(64);
  const [shareOpen, setShareOpen] = useState(false);
  const [openId, setOpenId] = useState(null); // reproductor abierto: "audio" | "video" | null
  const song = getSong(songId);
  const agendaId = params.get("a");
  const ix = params.get("i");
  const fs = params.get("fs") === "1"; // canto en pantalla completa (va en la dirección para que sobreviva al cambiar de canto)

  const setFs = (on) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        if (on) n.set("fs", "1");
        else n.delete("fs");
        return n;
      },
      { replace: true },
    );
  // Sin la pantalla completa del navegador: así no sale su aviso arriba
  const openFs = () => setFs(true);
  const closeFs = () => {
    setFs(false);
    if (document.fullscreenElement)
      document.exitFullscreen?.()?.catch?.(() => {});
  };

  // Al pasar a otro canto, la pantalla vuelve al inicio.
  useEffect(() => {
    window.scrollTo(0, 0);
    setOpenId(null); // el reproductor se cierra al cambiar de canto
  }, [songId, ix]);
  // Si se sale de la pantalla completa del dispositivo (tecla Esc, gesto), se cierra también la vista
  useEffect(() => {
    if (!fs) return;
    const onChange = () => {
      if (!document.fullscreenElement) setFs(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [fs]); // eslint-disable-line react-hooks/exhaustive-deps
  // La barra anterior/siguiente se coloca justo encima del menú inferior (solo en el celular:
  // en tablet y computadora el menú es lateral y no ocupa la parte de abajo).
  useLayoutEffect(() => {
    const measure = () => {
      const n = document.getElementById("nav");
      setNavH(n && n.offsetHeight < 140 ? n.offsetHeight : 0);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  if (!song) return <NotFound loading={loading} />;

  const k = params.get("k"),
    current = toSharp(isKey(k) ? k : song.key);

  // Si se abrió desde una agenda: cantos de la agenda en el orden en que se cantan.
  const agenda = agendaId ? getAgenda(agendaId) : null;
  const list = agenda ? playlistOf(agenda, getSong) : [];
  let pos = list.findIndex((x) => String(x.ix) === ix && x.songId === song.id);
  if (pos < 0) pos = list.findIndex((x) => x.songId === song.id);
  const prev = pos > 0 ? list[pos - 1] : null,
    next = pos >= 0 && pos < list.length - 1 ? list[pos + 1] : null;
  // Momento en que se agregó a la agenda (Piedad, Gloria…): solo si se abrió desde una agenda.
  const moment = pos >= 0 ? list[pos].moment : "";

  // Capotrasto: el que se guardó para este canto en la agenda; fuera de la agenda, el del cancionero.
  const item = agenda?.items?.[Number(ix)];
  const capo = capoOf(song, item?.songId === song.id ? item.capo : undefined);
  // Audio y video del canto (el icono del botón depende del tipo de enlace)
  const sources = [
    { id: "audio", role: "Audio de ensayo", media: mediaOf(song.audioUrl) },
    { id: "video", role: "Video", media: mediaOf(song.videoUrl) },
  ].filter((s) => s.media);
  const playing = sources.find((s) => s.id === openId);

  const go = (x) =>
    nav(
      `/canto/${x.songId}?k=${encodeURIComponent(x.key || x.song.key)}&a=${encodeURIComponent(agenda.id)}&i=${x.ix}${fs ? "&fs=1" : ""}`,
      { replace: true },
    );

  const del = async () => {
    if (
      !(await ask({
        title: "¿Eliminar este canto?",
        message: "Esta acción no se puede deshacer.",
        confirmLabel: "Eliminar",
      }))
    )
      return;

    try {
      await remove(COL.songs, song.id);
      toast("Canto eliminado");
      nav(-1);
    } catch {
      toast("No se pudo eliminar");
    }
  };

  return (
    <Page
      title={moment ? `${momentLabel(moment)}: ${song.title}` : song.title}
      subtitle={`Tono original: ${keyName(song, song.key, notation)}`}
      meta={song.author}
      back
    >
      <Transposer
        song={song}
        current={current}
        onFullscreen={openFs}
        onChange={(key) =>
          setParams(
            (p) => {
              const n = new URLSearchParams(p);
              n.set("k", key);
              return n;
            },
            { replace: true },
          )
        }
      >
        <NotationToggle
          before={
            <MediaButtons
              media={sources}
              openId={playing?.id}
              onMedia={(id) => setOpenId((cur) => (cur === id ? null : id))}
            />
          }
        >
          <div
            className="notation-seg"
            role="group"
            aria-label="Tamaño de la letra"
          >
            <button
              type="button"
              onClick={view.smaller}
              disabled={!view.canSmaller}
              aria-label="Letra más pequeña"
            >
              A−
            </button>
            <button
              type="button"
              onClick={view.bigger}
              disabled={!view.canBigger}
              aria-label="Letra más grande"
            >
              A+
            </button>
          </div>
          <button
            type="button"
            className="cols-btn"
            onClick={view.toggleTwo}
            aria-pressed={view.two}
            aria-label="Ver en dos columnas"
            title="Dos columnas"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="4" y="4" width="16" height="16" rx="2.5" />
              <path d="M12 4v16" />
            </svg>
          </button>
        </NotationToggle>
      </Transposer>

      {playing && (
        <MediaPlayer
          key={playing.id + playing.media.url}
          media={playing.media}
          title={playing.role}
          onClose={() => setOpenId(null)}
        />
      )}

      {capo > 0 && <p className="capo-info">{capoText(song, capo)}</p>}

      <ChordSheet
        lyrics={song.lyrics}
        steps={semitones(song.key, current)}
        size={view.size}
        twoColumns={view.two}
      />

      <ActionBar
        items={[
          {
            icon: "share",
            label: "Compartir",
            full: "Compartir canto",
            onClick: () => setShareOpen(true),
          },
          ...(isAdmin
            ? [
                {
                  icon: "edit",
                  label: "Editar",
                  full: "Editar canto",
                  to: `/admin/canto/${song.id}/editar`,
                },
                {
                  icon: "del",
                  label: "Eliminar",
                  full: "Eliminar canto",
                  onClick: del,
                  danger: true,
                },
              ]
            : []),
        ]}
      />

      {shareOpen && (
        <SongShareSheet
          song={song}
          current={current}
          steps={semitones(song.key, current)}
          capo={capo}
          notation={notation}
          onClose={() => setShareOpen(false)}
        />
      )}

      <div className="autoscroll-space" />
      {!fs && (
        <AutoScroll
          key={`${song.id}-${ix}`}
          getTarget={() => document.scrollingElement}
          className={pos >= 0 && list.length > 1 ? "with-nav" : ""}
          style={{ "--nav-h": `${navH}px` }}
        />
      )}

      {pos >= 0 && list.length > 1 && (
        <>
          <div className="songnav-space" />
          <div
            className="songnav"
            style={{ "--nav-h": `${navH}px` }}
            role="navigation"
            aria-label="Cantos de la agenda"
          >
            <div className="songnav-in">
              <button
                type="button"
                disabled={!prev}
                onClick={() => go(prev)}
                title="Canto anterior"
                aria-label={prev ? `Anterior: ${prev.song.title}` : "Anterior"}
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <span className="songnav-pos">
                {pos + 1} de {list.length}
              </span>
              <button
                type="button"
                disabled={!next}
                onClick={() => go(next)}
                title="Canto siguiente"
                aria-label={
                  next ? `Siguiente: ${next.song.title}` : "Siguiente"
                }
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </>
      )}

      {fs && (
        <SongFullscreen
          song={song}
          current={current}
          steps={semitones(song.key, current)}
          capo={capo}
          moment={moment}
          pos={pos}
          total={list.length}
          onPrev={prev ? () => go(prev) : null}
          onNext={next ? () => go(next) : null}
          onClose={closeFs}
        />
      )}
    </Page>
  );
}