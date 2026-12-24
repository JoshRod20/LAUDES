import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

/** Un rey en su camello, mirando a la derecha. */
function Rey({ manto, regalo, retraso }) {
  return (
    <svg
      className="rey"
      viewBox="0 0 44 36"
      width="44"
      height="36"
      style={{ animationDelay: `${retraso}s` }}
    >
      {/* patas */}
      <g stroke="#8a5a2b" strokeWidth="2.2" strokeLinecap="round">
        <path className="pata" d="M12 26l-2 9" />
        <path className="pata b" d="M16 26l1 9" />
        <path className="pata" d="M26 26l-1 9" />
        <path className="pata b" d="M29 26l3 9" />
      </g>
      {/* cuerpo, joroba, cuello, cabeza y cola */}
      <g fill="#b98048">
        <ellipse cx="20" cy="24" rx="12" ry="5" />
        <path d="M11 23q8-13 17 0z" />
        <path d="M29 26q8 0 7-13l3 0q2 13-8 17z" />
        <ellipse cx="39" cy="13" rx="4.5" ry="2.8" />
      </g>
      <path d="M9 23q-4 2-4 7" stroke="#8a5a2b" fill="none" />
      {/* rey: manto, cara, corona y regalo */}
      <path d="M13 22l4-13h5l5 13z" fill={manto} />
      <circle cx="19.5" cy="8" r="3" fill={regalo === "#d9a520" ? "#f1c7a0" : regalo === "#2e9e6b" ? "#8d5a3b" : "#d9a47a"} />
      <path d="M16 6l0-5 2 2.5 1.5-3 1.5 3 2-2.5 0 5z" fill="#f2c230" />
      <rect x="24" y="13" width="5" height="5" rx="1" fill={regalo} />
    </svg>
  );
}

/** Los Reyes Magos caminando sobre la nieve, hacia el Niño Dios. */
export default function Reyes() {
  const ref = useRef(null);

  // Sigue a su elemento (también al hacer scroll o cambiar de pantalla)
  useEffect(() => {
    let frame;
    let anterior;
    const seguir = () => {
      const el = ref.current;
      // Dónde camina: Cancionero → buscador, Inicio → primera agenda, resto → primera tarjeta
      const card =
        document.querySelector(
          '.page main > input[placeholder^="Buscar por nombre"]',
        ) ||
        document.querySelector(
          ".page .home-main section .card, .page .home-main section .empty",
        ) ||
        document.querySelector(".page .card, .page .songcard");
      // El espacio para la caravana se abre solo encima de ese elemento
      if (card !== anterior) {
        anterior?.classList.remove("con-reyes");
        anterior = card;
      }
      card?.classList.add("con-reyes");
      if (el) {
        const r = card?.getBoundingClientRect();
        el.style.display = r && r.width > 220 ? "block" : "none";
        if (r) {
          // Lo que quede detrás del encabezado se recorta: nunca pasan por encima
          const tope =
            document.querySelector(".page header.top")?.getBoundingClientRect()
              .bottom ?? 0;
          const corte = Math.min(Math.max(tope - (r.top - 38), 0), 40);
          el.style.clipPath = `inset(${corte}px 0 0 0)`;
          el.style.width = `${r.width}px`;
          el.style.transform = `translate(${r.left + window.scrollX}px, ${r.top + window.scrollY - 38}px)`;
        }
      }
      frame = requestAnimationFrame(seguir);
    };
    seguir();
    return () => {
      cancelAnimationFrame(frame);
      anterior?.classList.remove("con-reyes");
    };
  }, []);

  return createPortal(
    <div ref={ref} className="reyes" aria-hidden="true">
      <div className="caravana">
        <Rey manto="#7b2d8e" regalo="#d9a520" retraso={0} />
        <Rey manto="#1f5fae" regalo="#c8102e" retraso={-0.3} />
        <Rey manto="#b3202f" regalo="#2e9e6b" retraso={-0.6} />
      </div>
      {/* El pesebre, con la estrella de Belén */}
      <svg className="pesebre" viewBox="0 0 80 40" width="80" height="40">
        {/* La Virgen María, de rodillas, mirando al Niño */}
        <path d="M5 39q0-17 9-20 8 4 9 20z" fill="#e9a1b4" />
        <path d="M7 31q-1-18 8-19 8 1 6 13l-4-7q-5 0-6 5z" fill="#2f6fc0" />
        <circle cx="16" cy="18" r="4" fill="#f1c7a0" />
        <circle cx="15" cy="16" r="7.5" fill="none" stroke="#f2c230" />
        {/* San José, de pie, con su bastón */}
        <path d="M75 8q4-3 3 3v29" fill="none" stroke="#6b4423" strokeWidth="1.8" />
        <path d="M58 39l4-22q4-4 9 0l3 22z" fill="#8a5a2b" />
        <path d="M63 18l-2 21h6z" fill="#c99a52" />
        <circle cx="66" cy="12" r="4.5" fill="#d9a47a" />
        <path d="M61.5 12q0 9 5 9t4-9q-4 4-9 0z" fill="#5a3a22" />
        <circle cx="66" cy="11" r="8" fill="none" stroke="#f2c230" />
        {/* El Niño Dios en el pesebre */}
        <g transform="translate(20 2)">
        <path className="estrella" d="M20 0l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#f7c52b" />
        <path d="M6 28h28l-4 7H10z" fill="#8a5a2b" />
        <path d="M11 35l-3 3M29 35l3 3" stroke="#8a5a2b" strokeWidth="2" />
        <path d="M5 29l6-4 5 3 6-4 6 4 7-3-2 5H7z" fill="#e8c35a" />
        <circle cx="14" cy="23" r="4" fill="#f1c7a0" />
        <circle cx="14" cy="23" r="5.5" fill="none" stroke="#f2c230" />
        <path d="M17 24q10-4 15 3H17z" fill="#fff" stroke="#a9c6e2" />
        </g>
      </svg>
    </div>,
    document.body,
  );
}