import { createContext, useContext, useMemo } from "react";
import { COL } from "../config/constants";
import useCollection from "../hooks/useCollection";
import useFlash from "../hooks/useFlash";
import { sortCategories } from "../lib/category";
import { isExpired } from "../lib/dates";

const Ctx = createContext(null);
export const useData = () => useContext(Ctx);

/** Una sola suscripción en tiempo real por colección para toda la app. */
export function DataProvider({ children }) {
  const cats = useCollection(COL.categories),
    songs = useCollection(COL.songs),
    agendas = useCollection(COL.agendas),
    events = useCollection(COL.events),
    notices = useCollection(COL.notices);
  const all = [cats, songs, agendas, events, notices];
  const ready = !all.some((c) => c.loading);
  const sortedCats = useMemo(() => sortCategories(cats.data), [cats.data]);
  const liveEvents = useMemo(
    () => events.data.filter((e) => !isExpired(e)),
    [events.data],
  );
  const sortedNotices = useMemo(
    () =>
      [...notices.data].sort(
        (a, b) =>
          !!b.pinned - !!a.pinned || (b.createdAt || 0) - (a.createdAt || 0),
      ),
    [notices.data],
  );
  const { pending, markSeen } = useFlash(liveEvents, sortedNotices, ready);

  const value = useMemo(() => {
    const getCategory = (id) => cats.data.find((c) => c.id === id);
    return {
      loading: !ready,
      agendasLoading: agendas.loading,
      error: all.find((c) => c.error)?.error || null,
      categories: sortedCats,
      songs: songs.data,
      agendas: agendas.data,
      events: liveEvents,
      notices: sortedNotices,
      pending,
      markSeen,
      getCategory,
      getSong: (id) => songs.data.find((s) => s.id === id),
      getAgenda: (id) => agendas.data.find((a) => a.id === id),
      folderName: (s) => {
        const c = getCategory(s.categoryId),
          b = c?.subs?.find((x) => x.id === s.subId);
        return c ? c.name + (b ? " › " + b.name : "") : "Sin carpeta";
      },
    };
  }, [
    cats.data,
    sortedCats,
    songs.data,
    agendas.data,
    agendas.loading,
    liveEvents,
    sortedNotices,
    ready,
    pending,
    markSeen,
  ]); // eslint-disable-line
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
