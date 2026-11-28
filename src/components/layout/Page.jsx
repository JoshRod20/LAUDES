import PageHeader from "./PageHeader";

export default function Page({ children, ...header }) {
  return <><PageHeader {...header} /><main>{children}</main></>;
}
