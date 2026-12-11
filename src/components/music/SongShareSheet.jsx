import { useState } from "react";
import ShareOptionsSheet from "../ui/ShareOptionsSheet";
import Segmented from "../ui/Segmented";
import { songImage, songText } from "../../lib/shareSong";
import { copyText, shareImage, shareLink, shareText } from "../../lib/share";

/**
 * Hoja para compartir un canto: enlace, imagen o texto.
 * Lo compartido sale en el tono y el cifrado que la persona está viendo.
 */
export default function SongShareSheet({
  song,
  current,
  steps,
  capo,
  notation,
  onClose,
}) {
  const [chords, setChords] = useState("1");
  const withChords = chords === "1";
  const opts = { current, steps, notation, capo, chords: withChords };
  const url = `${window.location.origin}/canto/${song.id}?k=${encodeURIComponent(current)}`;

  const options = [
    {
      id: "link",
      icon: "link",
      title: "Enlace del canto",
      desc: "Quien lo abra verá el canto en la app, en este mismo tono.",
      copied: "Enlace copiado",
      run: () => shareLink({ title: song.title, text: song.title, url }),
    },
    {
      id: "image",
      icon: "image",
      title: "Imagen",
      desc: "Captura de la letra con los colores de tu tema.",
      run: async () =>
        shareImage(
          await songImage(song, opts),
          `canto-${song.id}.png`,
          song.title,
        ),
    },
    {
      id: "copy",
      icon: "copy",
      title: "Compartir texto",
      desc: "Letra lista para pegar en un mensaje o documento.",
      copied: "Texto copiado",
      run: async () => {
        const text = songText(song, opts);
        // En el celular abre el menú de compartir; en computadora lo copia.
        if (navigator.share) return shareText(text, song.title);
        return (await copyText(text)) ? "copied" : "failed";
      },
    },
  ];

  return (
    <ShareOptionsSheet
      title="Compartir canto"
      options={options}
      onClose={onClose}
    >
      <div className="sheet-tog">
        <Segmented
          label="Contenido a compartir"
          value={chords}
          options={[
            ["1", "Con acordes"],
            ["0", "Solo letra"],
          ]}
          onChange={setChords}
        />
      </div>
    </ShareOptionsSheet>
  );
}
