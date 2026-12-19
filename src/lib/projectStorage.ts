import type { SavedProjectEntry } from '../store/useProjectStore';

export interface StoredWorkspacePayload {
  activeProjectId: string;
  projects: SavedProjectEntry[];
  updatedAt: string;
}

const DB_NAME = 'flowweb-db';
const DB_VERSION = 1;
const STORE_NAME = 'workspace';
const KEY = 'projects-v2';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadWorkspaceFromIdb(): Promise<StoredWorkspacePayload | null> {
  try {
    const db = await openDb();
    return await new Promise<StoredWorkspacePayload | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(KEY);
      req.onsuccess = () => {
        const val = req.result as StoredWorkspacePayload | undefined;
        resolve(val && Array.isArray(val.projects) && val.projects.length > 0 ? val : null);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
    });
  } catch {
    return null;
  }
}

export async function saveWorkspaceToIdb(payload: StoredWorkspacePayload): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(payload, KEY);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      const err = tx.error ?? new Error('Failed to save workspace to IndexedDB');
      db.close();
      reject(err);
    };
    tx.onabort = () => {
      const err = tx.error ?? new Error('IndexedDB transaction aborted');
      db.close();
      reject(err);
    };
  });
}
