import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_VIEW_MODE, readViewMode, VIEW_MODE_STORAGE_KEY, writeViewMode } from "../src/lib/view-mode";

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

test("보기 모드 기본값은 그리드다", () => {
  assert.equal(DEFAULT_VIEW_MODE, "grid");
  const storage = createMemoryStorage();
  assert.equal(readViewMode(storage), "grid");
});

test("사용자가 직접 저장한 리스트 보기는 기본값이 바뀌어도 그대로 존중한다", () => {
  const storage = createMemoryStorage();
  storage.setItem(VIEW_MODE_STORAGE_KEY, "list");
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

test("손상된 보기 모드 값은 그리드로 복구하고 저장소 오류에도 안전하다", () => {
  const storage = createMemoryStorage();
  storage.setItem(VIEW_MODE_STORAGE_KEY, "columns");
  assert.equal(readViewMode(storage), "grid");

  const broken = {
    getItem: () => { throw new Error("blocked"); },
    setItem: () => { throw new Error("blocked"); },
  };
  assert.equal(readViewMode(broken), "grid");
  assert.equal(writeViewMode(broken, "grid"), "grid");
});
