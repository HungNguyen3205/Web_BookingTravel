"use client";
import { createContext, useContext, useSyncExternalStore } from "react";
import type { AssetView } from "@/lib/blog/types";
import type { UploadTask, Uploads } from "./uploads";

/** Photos this article uses, by id. Uploads and library picks add to it; nodes only keep the id. */
export class AssetStore {
  private map: ReadonlyMap<string, AssetView>;
  private listeners = new Set<() => void>();
  constructor(list: AssetView[]) {
    this.map = new Map(list.map((a) => [a.id, a]));
  }
  add = (...list: AssetView[]) => {
    this.map = new Map([...this.map, ...list.map((a) => [a.id, a] as const)]);
    this.listeners.forEach((fn) => fn());
  };
  get = () => this.map;
  subscribe = (fn: () => void) => (this.listeners.add(fn), () => void this.listeners.delete(fn));
}

export type StudioCtx = {
  assets: AssetStore;
  uploads: Uploads;
  editable: boolean;
  /** open the photo dialog to fill or swap one place */
  choosePhoto: (slotId: string, swap: boolean) => void;
  startDrag: (event: React.DragEvent, pos: number) => void;
  move: (pos: number, step: -1 | 1) => void;
  duplicate: (pos: number) => void;
  remove: (pos: number) => void;
};
const Ctx = createContext<StudioCtx | null>(null);
export const StudioProvider = Ctx.Provider;
export const useStudio = () => useContext(Ctx)!;
export const useAsset = (id: string | null): AssetView | null => {
  const { assets } = useStudio();
  const map = useSyncExternalStore(assets.subscribe, assets.get, assets.get);
  return (id && map.get(id)) || null;
};
export const useUpload = (slotId: string): UploadTask | null => {
  const { uploads } = useStudio();
  const map = useSyncExternalStore(uploads.subscribe, uploads.get, uploads.get);
  return map.get(slotId) ?? null;
};
