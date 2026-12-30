import assert from "node:assert/strict";
import test from "node:test";
import { readViewMode, VIEW_MODE_STORAGE_KEY, writeViewMode } from "../src/lib/view-mode";

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

test("보기 모드는 저장된 값이 없으면 리스트를 기본으로 사용한다", () => {
  const storage = createMemoryStorage();
  assert.equal(readViewMode(storage), "list");
});

test("보기 모드를 그리드·리스트로 저장하고 다시 복원한다", () => {
  const storage = createMemoryStorage();
  assert.equal(writeViewMode(storage, "grid"), "grid");
  assert.equal(storage.getItem(VIEW_MODE_STORAGE_KEY), "grid");
  assert.equal(readViewMode(storage), "grid");

  assert.equal(writeViewMode(storage, "list"), "list");
  assert.equal(readViewMode(storage), "list");
});

test("손상된 보기 모드 값은 리스트로 복구하고 저장소 오류에도 안전하다", () => {
  const storage = createMemoryStorage();
  storage.setItem(VIEW_MODE_STORAGE_KEY, "columns");
  assert.equal(readViewMode(storage), "list");

  const broken = {
    getItem: () => { throw new Error("blocked"); },
    setItem: () => { throw new Error("blocked"); },
  };
  assert.equal(readViewMode(broken), "list");
  assert.equal(writeViewMode(broken, "grid"), "grid");
});
