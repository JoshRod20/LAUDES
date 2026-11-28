const P = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

/** Icono según el tipo de enlace: YouTube, TikTok, audio, Drive u otro enlace. */
export default function MediaIcon({ kind, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...P}
    >
      {kind === "youtube" && (
        <>
          <rect x="3" y="6" width="18" height="12" rx="3.5" />
          <path d="M10.2 9.6v4.8l4.2-2.4z" fill="currentColor" />
        </>
      )}
      {kind === "tiktok" && (
        <>
          <path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5" />
          <path d="M14 4c.3 2.3 1.9 3.9 4.5 4.1" />
        </>
      )}
      {kind === "audio" && <path d="M5 10v4M9 7v10M13 4v16M17 8v8M21 11v2" />}
      {kind === "drive" && (
        <>
          <path d="M8.5 4h7l5 9-3.5 6h-7z" />
          <path d="M8.5 4l-5.5 9 3.5 6M6.5 19h11M12 13h8.5" />
        </>
      )}
      {kind === "link" && (
        <>
          <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
          <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
        </>
      )}
    </svg>
  );
}
