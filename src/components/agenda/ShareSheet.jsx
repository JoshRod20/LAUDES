import ShareOptionsSheet from "../ui/ShareOptionsSheet";
import { useData } from "../../context/DataContext";
import { agendaImage, agendaText } from "../../lib/shareAgenda";
import { copyText, shareImage, shareLink } from "../../lib/share";

/** Hoja para compartir la agenda: enlace, texto o imagen en formato de bloc de notas. */
export default function ShareSheet({ agenda: a, onClose }) {
  const { getSong } = useData();
  const url = `${window.location.origin}/agenda/${a.id}`;

  const options = [
    {
      id: "link",
      icon: "link",
      title: "Enlace de la agenda",
      desc: "Quien lo abra verá la agenda en la app.",
      copied: "Enlace copiado",
      run: () => shareLink({ title: a.title, text: a.title, url }),
    },
    {
      id: "image",
      icon: "image",
      title: "Imagen",
      desc: "Captura con el formato de bloc de notas.",
      run: async () =>
        shareImage(await agendaImage(a, getSong), `agenda-${a.id}.png`, a.title),
    },
    {
      id: "copy",
      icon: "copy",
      title: "Copiar texto",
      desc: "Momentos y cantos en formato de bloc de notas, listo para pegar.",
      copied: "Texto copiado",
      run: async () =>
        (await copyText(agendaText(a, getSong))) ? "copied" : "failed",
    },
  ];

  return (
    <ShareOptionsSheet
      title="Compartir agenda"
      options={options}
      onClose={onClose}
    />
  );
}
