/** Uploaded media lives in the browser (IndexedDB) until there is real storage on a server. */
export type MediaItem = { id: string; name: string; folder: string; type: string; size: number; at: number; blob: Blob };
const open = () => new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open("aarot-media", 1); r.onupgradeneeded = () => r.result.createObjectStore("files", { keyPath: "id" }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const tx = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => { const db = await open(); return new Promise<T>((res, rej) => { const r = f(db.transaction("files", mode).objectStore("files")); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); };
export const listMedia = () => tx<MediaItem[]>("readonly", (s) => s.getAll() as IDBRequest<MediaItem[]>);
export const putMedia = (m: MediaItem) => tx("readwrite", (s) => s.put(m));
export const deleteMedia = (id: string) => tx("readwrite", (s) => s.delete(id));
