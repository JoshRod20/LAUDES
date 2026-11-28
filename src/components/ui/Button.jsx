import { Link } from "react-router-dom";

export default function Button({ to, href, variant, danger, className = "", ...rest }) {
  const c = ["btn", variant === "alt" && "alt", danger && "dg", className].filter(Boolean).join(" ");
  if (to) return <Link className={c} to={to} {...rest} />;
  if (href) return <a className={c} href={href} target="_blank" rel="noopener noreferrer" {...rest} />;
  return <button className={c} {...rest} />;
}
