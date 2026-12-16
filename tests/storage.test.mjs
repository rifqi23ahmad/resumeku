import test from "node:test";
import assert from "node:assert/strict";

import { createLocalStorageRepository } from "../js/core/storage.js";

function memoryBackend(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key)
  };
}

const KEY = "resumeku.cv.v1";

test("load mengembalikan null saat kosong", () => {
  const repository = createLocalStorageRepository(KEY, memoryBackend());
  assert.equal(repository.load(), null);
});

test("save lalu load mengembalikan data yang sama", () => {
  const repository = createLocalStorageRepository(KEY, memoryBackend());
  assert.equal(repository.save({ name: "Rifqi", exp: [] }), true);
  assert.deepEqual(repository.load(), { name: "Rifqi", exp: [] });
});

test("JSON rusak tidak melempar error", () => {
  const repository = createLocalStorageRepository(KEY, memoryBackend({ [KEY]: "{bukan json" }));
  assert.equal(repository.load(), null);
});

test("clear menghapus data", () => {
  const repository = createLocalStorageRepository(KEY, memoryBackend());
  repository.save({ name: "A" });
  repository.clear();
  assert.equal(repository.load(), null);
});

test("backend yang melempar error ditangani tanpa crash", () => {
  const hostile = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("quota");
    },
    removeItem() {
      throw new Error("blocked");
    }
  };
  const repository = createLocalStorageRepository(KEY, hostile);
  assert.equal(repository.load(), null);
  assert.equal(repository.save({ name: "A" }), false);
  assert.equal(repository.clear(), false);
});

test("tanpa backend (mode privat) semua operasi aman", () => {
  const repository = createLocalStorageRepository(KEY, null);
  assert.equal(repository.available, false);
  assert.equal(repository.load(), null);
  assert.equal(repository.save({ name: "A" }), false);
  assert.equal(repository.clear(), false);
});
