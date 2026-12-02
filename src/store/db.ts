/** Минимальная обёртка над IndexedDB: одна база, один стор документов. */

const DB_NAME = 'docflow';
const DB_VERSION = 2;
const DOCUMENTS = 'documents';
const VERSIONS = 'versions';

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB недоступен в этом браузере'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DOCUMENTS)) {
        const store = db.createObjectStore(DOCUMENTS, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt');
      }
      if (!db.objectStoreNames.contains(VERSIONS)) {
        const store = db.createObjectStore(VERSIONS, { keyPath: 'id' });
        store.createIndex('documentId', 'documentId');
        store.createIndex('createdAt', 'createdAt');
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Не удалось открыть хранилище'));
    request.onblocked = () => reject(new Error('Хранилище заблокировано другой вкладкой'));
  });

  return dbPromise;
}

async function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T> | Promise<T>,
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result: T;

    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error ?? new Error('Ошибка транзакции'));
    tx.onabort = () => reject(tx.error ?? new Error('Транзакция прервана'));

    try {
      const value = run(store);
      if (value instanceof Promise) {
        value.then((v) => {
          result = v;
        }, reject);
      } else {
        value.onsuccess = () => {
          result = value.result;
        };
      }
    } catch (error) {
      tx.abort();
      reject(error);
    }
  });
}

export async function dbGetAll<T>(store = DOCUMENTS): Promise<T[]> {
  return withStore(store, 'readonly', (objectStore) => objectStore.getAll() as IDBRequest<T[]>);
}

export async function dbGet<T>(id: string, store = DOCUMENTS): Promise<T | undefined> {
  return withStore(store, 'readonly', (objectStore) =>
    objectStore.get(id) as IDBRequest<T | undefined>,
  );
}

export async function dbPut<T>(value: T, store = DOCUMENTS): Promise<void> {
  await withStore(store, 'readwrite', (objectStore) =>
    objectStore.put(value) as IDBRequest<IDBValidKey>,
  );
}

export async function dbDelete(id: string, store = DOCUMENTS): Promise<void> {
  await withStore(store, 'readwrite', (objectStore) =>
    objectStore.delete(id) as IDBRequest<undefined>,
  );
}

/** Только для тестов: закрыть и удалить базу, чтобы каждый тест был чистым. */
export async function __resetDbForTests(): Promise<void> {
  if (dbPromise) {
    try {
      const db = await dbPromise;
      db.close();
    } catch {
      /* база могла не открыться */
    }
  }
  dbPromise = null;
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}
