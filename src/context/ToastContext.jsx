import { createContext, useCallback, useContext, useState } from "react";

const Ctx = createContext(null);
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback(msg => {
    const id = Math.random();
    setItems(l => [...l, { id, msg }]);
    setTimeout(() => setItems(l => l.filter(i => i.id !== id)), 2600);
  }, []);
  return <Ctx.Provider value={toast}>{children}{items.map(i => <div key={i.id} className="toast" role="status">{i.msg}</div>)}</Ctx.Provider>;
}
