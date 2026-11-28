export default function Field({ label, as: Tag = "input", children, ...props }) {
  return <label className="field"><span>{label}</span><Tag {...props}>{children}</Tag></label>;
}
