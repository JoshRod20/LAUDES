import { createContext, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import ChordSheet from "../components/music/ChordSheet";
import { capoText, keyName, semitones } from "../lib/music";

const Ctx = createContext(null);

export const usePrint = () => useContext(Ctx);

/** printSongs([{song, key, capo}]) abre la vista de impresión (Guardar como PDF). */
export function PrintProvider({ children }) {
  const [sheets, setSheets] = useState(null);

  useEffect(() => {
    if (!sheets) return;

    // El nombre del PDF que se guarda sale del título de la página
    const prevTitle = document.title;
    document.title =
      sheets.length === 1 ? `${sheets[0].song.title} · LAUDATIO` : "LAUDATIO";
    const t = setTimeout(() => window.print(), 300);
    return () => {
      clearTimeout(t);
      document.title = prevTitle;
    };
  }, [sheets]);

  useEffect(() => {
    const h = () => setSheets(null);

    addEventListener("afterprint", h);

    return () => removeEventListener("afterprint", h);
  }, []);

  return (
    <Ctx.Provider value={setSheets}>
      {children}

      {sheets &&
        createPortal(
          sheets.map(({ song, key: chosen, capo }, i) => {
            const key = chosen || song.key;
            return (
              <div className="song" key={i}>
                <h1>{song.title}</h1>
                <p>
                  Tono: {keyName(song, key)}
                  {capoText(song, capo) && ` · ${capoText(song, capo)}`}
                </p>

                <ChordSheet
                  lyrics={song.lyrics}
                  steps={semitones(song.key, key)}
                />
              </div>
            );
          }),
          document.getElementById("print-root"),
        )}
    </Ctx.Provider>
  );
}
