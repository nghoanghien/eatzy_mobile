/**
 * Jest Mock for react-native-mmkv (v4.x)
 * Provides in-memory storage simulation for unit and integration tests.
 */

export interface MockMMKVInstance {
  id: string;
  readonly length: number;
  readonly size: number;
  readonly byteSize: number;
  readonly isReadOnly: boolean;
  readonly isEncrypted: boolean;
  clearAll: () => void;
  remove: (key: string) => boolean;
  delete: (key: string) => boolean;
  set: (key: string, value: boolean | string | number | ArrayBuffer) => void;
  getString: (key: string) => string | undefined;
  getNumber: (key: string) => number | undefined;
  getBoolean: (key: string) => boolean | undefined;
  getBuffer: (key: string) => ArrayBuffer | undefined;
  getAllKeys: () => string[];
  contains: (key: string) => boolean;
  recrypt: (key: string | undefined) => void;
  encrypt: (key: string) => void;
  decrypt: () => void;
  trim: () => void;
  checkContentChanged: () => void;
  addOnValueChangedListener: (listener: (key: string) => void) => { remove: () => void };
  importAllFrom: (other: MockMMKVInstance) => number;
}

const instances = new Map<string, MockMMKVInstance>();

export function createMockMMKV(config: { id?: string } = { id: "mmkv.default" }): MockMMKVInstance {
  const instanceId = config.id || "mmkv.default";
  const existing = instances.get(instanceId);
  if (existing) {
    return existing;
  }

  const storage = new Map<string, string | number | boolean | ArrayBuffer>();
  const listeners = new Set<(key: string) => void>();

  const notifyListeners = (key: string) => {
    listeners.forEach((listener) => listener(key));
  };

  const instance: MockMMKVInstance = {
    id: instanceId,
    get length() {
      return storage.size;
    },
    get size() {
      return this.byteSize;
    },
    get byteSize() {
      return JSON.stringify(Array.from(storage.entries())).length;
    },
    isReadOnly: false,
    isEncrypted: false,
    clearAll: () => {
      const keys = Array.from(storage.keys());
      storage.clear();
      keys.forEach((key) => notifyListeners(key));
    },
    remove: (key: string) => {
      const deleted = storage.delete(key);
      if (deleted) {
        notifyListeners(key);
      }
      return deleted;
    },
    delete: (key: string) => {
      return instance.remove(key);
    },
    set: (key: string, value: boolean | string | number | ArrayBuffer) => {
      if (!key) throw new Error("Cannot set a value for an empty key!");
      storage.set(key, value);
      notifyListeners(key);
    },
    getString: (key: string) => {
      const val = storage.get(key);
      return typeof val === "string" ? val : undefined;
    },
    getNumber: (key: string) => {
      const val = storage.get(key);
      return typeof val === "number" ? val : undefined;
    },
    getBoolean: (key: string) => {
      const val = storage.get(key);
      return typeof val === "boolean" ? val : undefined;
    },
    getBuffer: (key: string) => {
      const val = storage.get(key);
      return val instanceof ArrayBuffer ? val : undefined;
    },
    getAllKeys: () => Array.from(storage.keys()),
    contains: (key: string) => storage.has(key),
    recrypt: () => {},
    encrypt: () => {},
    decrypt: () => {},
    trim: () => {},
    checkContentChanged: () => {},
    addOnValueChangedListener: (listener: (key: string) => void) => {
      listeners.add(listener);
      return {
        remove: () => {
          listeners.delete(listener);
        },
      };
    },
    importAllFrom: (other: MockMMKVInstance) => {
      const keys = other.getAllKeys();
      keys.forEach((k) => {
        const val = other.getString(k);
        if (val !== undefined) storage.set(k, val);
      });
      return keys.length;
    },
  };

  instances.set(instanceId, instance);
  return instance;
}

export const createMMKV = createMockMMKV;

export function deleteMMKV(id: string = "mmkv.default"): boolean {
  const instance = instances.get(id);
  if (instance) {
    instance.clearAll();
    instances.delete(id);
    return true;
  }
  return false;
}

export function existsMMKV(id: string = "mmkv.default"): boolean {
  return instances.has(id);
}
