import { create } from "zustand";

import { isApiError, services } from "@/services";
import type { CreateDeedInput } from "@repo/shared";
import type { Deed } from "@/types";

import { LIST_KEYS } from "./listKeys";
import { useListStore } from "./listStore";
import type { LoadStatus } from "./types";

type DetailStatus = LoadStatus | "missing";
type Reaction = "liked" | "saved" | "confirmed";
const COUNT_FOR: Record<Reaction, keyof Deed["counts"]> = { liked: "likes", saved: "saves", confirmed: "confirmations" };

interface DeedState {
  /** Every deed the app has seen, by id — lists and pages read from here. */
  byId: Record<string, Deed>;
  detail: Record<string, DetailStatus>;
  keep: (deeds: Deed[]) => void;
  fetch: (id: string) => Promise<void>;
  /** Optimistic like / save / "I was there", rolled back if the API refuses. */
  react: (id: string, reaction: Reaction, on: boolean) => Promise<void>;
  bumpComments: (id: string, delta: number) => void;
  create: (input: CreateDeedInput, actAs?: string) => Promise<Deed>;
  remove: (id: string) => Promise<void>;
  reset: () => void;
}

const SETTERS: Record<Reaction, (id: string, on: boolean) => Promise<void>> = {
  liked: (id, on) => services.deeds.setLiked(id, on),
  saved: (id, on) => services.deeds.setSaved(id, on),
  confirmed: (id, on) => services.deeds.setConfirmed(id, on),
};

export const useDeedStore = create<DeedState>((set, get) => {
  const update = (id: string, change: (deed: Deed) => Deed) => {
    const deed = get().byId[id];
    if (deed) set({ byId: { ...get().byId, [id]: change(deed) } });
  };

  return {
    byId: {},
    detail: {},

    keep: (deeds) => {
      if (deeds.length) set({ byId: { ...get().byId, ...Object.fromEntries(deeds.map((deed) => [deed.id, deed])) } });
    },

    fetch: async (id) => {
      set({ detail: { ...get().detail, [id]: get().byId[id] ? "ready" : "loading" } });
      try {
        const deed = await services.deeds.get(id);
        get().keep([deed]);
        set({ detail: { ...get().detail, [id]: "ready" } });
      } catch (error) {
        set({ detail: { ...get().detail, [id]: isApiError(error) && error.status === 404 ? "missing" : "error" } });
      }
    },

    react: async (id, reaction, on) => {
      const before = get().byId[id];
      if (!before || before.viewer[reaction] === on) return;
      const count = COUNT_FOR[reaction];
      update(id, (deed) => ({
        ...deed,
        viewer: { ...deed.viewer, [reaction]: on },
        counts: { ...deed.counts, [count]: Math.max(0, deed.counts[count] + (on ? 1 : -1)) },
      }));
      try {
        await SETTERS[reaction](id, on);
      } catch (error) {
        update(id, (deed) => ({ ...deed, viewer: before.viewer, counts: { ...deed.counts, [count]: before.counts[count] } }));
        throw error;
      }
      if (reaction === "saved") {
        const lists = useListStore.getState();
        if (on) lists.prepend(LIST_KEYS.saved, id);
        else lists.removeFrom(LIST_KEYS.saved, id);
      }
    },

    bumpComments: (id, delta) => update(id, (deed) => ({ ...deed, counts: { ...deed.counts, comments: Math.max(0, deed.counts.comments + delta) } })),

    create: async (input, actAs) => {
      const deed = await services.deeds.create(input, actAs);
      get().keep([deed]);
      const lists = useListStore.getState();
      for (const scope of ["all", "following"] as const) {
        lists.prepend(LIST_KEYS.feed(scope, "all"), deed.id);
        lists.prepend(LIST_KEYS.feed(scope, deed.category), deed.id);
      }
      lists.prepend(LIST_KEYS.author(deed.author.username), deed.id);
      if (deed.inspiredBy) {
        lists.prepend(LIST_KEYS.ripples(deed.inspiredBy.id), deed.id);
        update(deed.inspiredBy.id, (origin) => ({ ...origin, counts: { ...origin.counts, ripples: origin.counts.ripples + 1 } }));
      }
      return deed;
    },

    remove: async (id) => {
      await services.deeds.remove(id);
      useListStore.getState().removeId(id);
      const { [id]: _removed, ...rest } = get().byId;
      set({ byId: rest, detail: { ...get().detail, [id]: "missing" } });
    },

    reset: () => set({ byId: {}, detail: {} }),
  };
});

