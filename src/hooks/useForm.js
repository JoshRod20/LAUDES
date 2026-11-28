import { useState } from "react";

export default function useForm(initial) {
  const [values, setValues] = useState(initial);
  const set = (k, v) => setValues(p => ({ ...p, [k]: v }));
  const bind = k => ({ name: k, value: values[k] ?? "", onChange: e => set(k, e.target.value) });
  return { values, set, bind };
}
