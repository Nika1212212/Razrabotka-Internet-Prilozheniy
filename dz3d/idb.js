// Хранение загруженных пользователем GLB-моделей и заявок в IndexedDB.
// Данные остаются в браузере и не отправляются на сервер.

const DB_NAME = 'visa-3d-gallery';
const MODELS_STORE = 'userModels';
const REQUESTS_STORE = 'visaRequests';
const DB_VERSION = 2;

function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = () => {
            const database = request.result;
            if (!database.objectStoreNames.contains(MODELS_STORE)) {
                database.createObjectStore(MODELS_STORE, {
                    keyPath: 'id',
                    autoIncrement: true
                });
            }
            if (!database.objectStoreNames.contains(REQUESTS_STORE)) {
                database.createObjectStore(REQUESTS_STORE, {
                    keyPath: 'id',
                    autoIncrement: true
                });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function runTransaction(mode, action, storeName = MODELS_STORE) {
    return openDatabase().then(database => new Promise((resolve, reject) => {
        const transaction = database.transaction(storeName, mode);
        const store = transaction.objectStore(storeName);
        const request = action(store);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        transaction.onabort = () => reject(transaction.error);
    }));
}

export function saveModel(name, blob) {
    return runTransaction('readwrite', store => store.add({ name, blob }));
}

export function getAllModels() {
    return runTransaction('readonly', store => store.getAll());
}

export function getModel(id) {
    return runTransaction('readonly', store => store.get(Number(id)));
}

export function deleteModel(id) {
    return runTransaction('readwrite', store => store.delete(Number(id)));
}

export function saveRequest(request) {
    return runTransaction(
        'readwrite',
        store => (request.id ? store.put(request) : store.add(request)),
        REQUESTS_STORE
    );
}

export function getAllRequests() {
    return runTransaction('readonly', store => store.getAll(), REQUESTS_STORE);
}

export function getRequest(id) {
    return runTransaction('readonly', store => store.get(Number(id)), REQUESTS_STORE);
}

export function deleteRequest(id) {
    return runTransaction('readwrite', store => store.delete(Number(id)), REQUESTS_STORE);
}
