import { useEffect, useLayoutEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Page from "../components/layout/Page";
import NotFound from "../components/layout/NotFound";
import ChordSheet from "../components/music/ChordSheet";
import NotationToggle from "../components/music/NotationToggle";
import MediaPlayer from "../components/music/MediaPlayer";
import Transposer from "../components/music/Transposer";
import ActionBar from "../components/ui/ActionBar";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { usePrint } from "../context/PrintContext";
import { useToast } from "../context/ToastContext";
import useNotation from "../hooks/useNotation";
import { playlistOf } from "../lib/agenda";
import { mediaOf } from "../lib/media";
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
  const print = usePrint(),
    toast = useToast(),
    nav = useNavigate();
  const [notation] = useNotation();
  const [navH, setNavH] = useState(64);
  const [openId, setOpenId] = useState(null); // reproductor abierto: "audio" | "video" | null
  const song = getSong(songId);
  const agendaId = params.get("a");
  const ix = params.get("i");

  // Al pasar a otro canto, la pantalla vuelve al inicio.
  useEffect(() => {
    window.scrollTo(0, 0);
    setOpenId(null); // el reproductor se cierra al cambiar de canto
  }, [songId, ix]);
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
      `/canto/${x.songId}?k=${encodeURIComponent(x.key || x.song.key)}&a=${encodeURIComponent(agenda.id)}&i=${x.ix}`,
      { replace: true },
    );

  const del = async () => {
    if (!confirm("¿Eliminar este canto?")) return;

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
      title={moment ? `${moment}: ${song.title}` : song.title}
      subtitle={`Tono original: ${keyName(song, song.key, notation)}`}
      back
    >
      <Transposer
        song={song}
        current={current}
        media={sources}
        openId={playing?.id}
        onMedia={(id) => setOpenId((cur) => (cur === id ? null : id))}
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
      />

      {playing && (
        <MediaPlayer
          key={playing.id + playing.media.url}
          media={playing.media}
          title={playing.role}
          onClose={() => setOpenId(null)}
        />
      )}

      <NotationToggle />

      {capo > 0 && <p className="capo-info">{capoText(song, capo)}</p>}

      <ChordSheet lyrics={song.lyrics} steps={semitones(song.key, current)} />

      <ActionBar
        items={[
          {
            icon: "pdf",
            label: "PDF",
            full: `Descargar PDF en ${keyName(song, current, notation)}`,
            onClick: () => print([{ song, key: current, capo }]),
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
                aria-label={prev ? `Anterior: ${prev.song.title}` : "Anterior"}
              >
                ‹ Anterior
              </button>
              <span className="songnav-pos">
                {pos + 1} de {list.length}
              </span>
              <button
                type="button"
                disabled={!next}
                onClick={() => go(next)}
                aria-label={
                  next ? `Siguiente: ${next.song.title}` : "Siguiente"
                }
              >
                Siguiente ›
              </button>
            </div>
          </div>
        </>
      )}
    </Page>
  );
}
