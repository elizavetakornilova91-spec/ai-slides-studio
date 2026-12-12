import { Presentation, PresentationStyle } from '@/types/presentation';
import { DEMO_PRESENTATIONS } from './demo-data';

const DB_NAME = 'ai-slides-studio-db';
const DB_VERSION = 1;
const STORE_PRESENTATIONS = 'presentations';
const STORE_CUSTOM_STYLES = 'customStyles';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is not available'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PRESENTATIONS)) {
        db.createObjectStore(STORE_PRESENTATIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_CUSTOM_STYLES)) {
        db.createObjectStore(STORE_CUSTOM_STYLES, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadPresentations(): Promise<Presentation[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PRESENTATIONS, 'readonly');
      const store = tx.objectStore(STORE_PRESENTATIONS);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as Presentation[]) ?? [];
        if (items.length === 0) {
          resolve(DEMO_PRESENTATIONS);
        } else {
          resolve(items.sort((a, b) => b.updatedAt - a.updatedAt));
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return DEMO_PRESENTATIONS;
  }
}

export async function savePresentation(presentation: Presentation): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PRESENTATIONS, 'readwrite');
      tx.objectStore(STORE_PRESENTATIONS).put(presentation);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback silently if IndexedDB is unavailable
  }
}

export async function deletePresentationFromDB(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PRESENTATIONS, 'readwrite');
      tx.objectStore(STORE_PRESENTATIONS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export async function loadCustomStyles(): Promise<PresentationStyle[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CUSTOM_STYLES, 'readonly');
      const req = tx.objectStore(STORE_CUSTOM_STYLES).getAll();
      req.onsuccess = () => resolve((req.result as PresentationStyle[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveCustomStyle(style: PresentationStyle): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CUSTOM_STYLES, 'readwrite');
      tx.objectStore(STORE_CUSTOM_STYLES).put(style);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export async function deleteCustomStyle(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CUSTOM_STYLES, 'readwrite');
      tx.objectStore(STORE_CUSTOM_STYLES).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export function loadLocalSetting<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveLocalSetting<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore
  }
}
