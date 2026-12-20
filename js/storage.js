/* Local persistence layer: localStorage + non-blocking IndexedDB mirror */
window.AppStorage = (function () {
  const STORAGE_KEY = 'preu_pulse_state_v1';
  const DB_NAME = 'PreUPulseDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'kv';

  let idbInstance = null;

  function openIDB() {
    return new Promise((resolve) => {
      if (!('indexedDB' in window)) {
        resolve(null);
        return;
      }
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = (e) => {
          idbInstance = e.target.result;
          resolve(idbInstance);
        };
        req.onerror = () => resolve(null);
      } catch (_err) {
        resolve(null);
      }
    });
  }

  function mirrorToIDB(data) {
    if (!idbInstance) {
      openIDB().then((db) => {
        if (!db) return;
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(data, STORAGE_KEY);
        } catch (_err) {
          /* Ignore mirror error */
        }
      });
      return;
    }
    try {
      const tx = idbInstance.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(data, STORAGE_KEY);
    } catch (_err) {
      /* Ignore mirror error */
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_err) {
      return null;
    }
  }

  function save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_err) {
      /* If quota reached or private mode blocked, still mirror to IndexedDB */
    }
    mirrorToIDB(data);
  }

  function reset() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_err) {
      /* ignore */
    }
    if (idbInstance) {
      try {
        const tx = idbInstance.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(STORAGE_KEY);
      } catch (_err) {
        /* ignore */
      }
    }
  }

  function loadFromIDB() {
    return openIDB().then((db) => {
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(STORAGE_KEY);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (_err) {
          resolve(null);
        }
      });
    });
  }

  // Warm up IndexedDB silently
  openIDB();

  return { load, save, loadFromIDB, reset, STORAGE_KEY };
})();

