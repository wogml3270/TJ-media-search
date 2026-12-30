import assert from "node:assert/strict";
import test from "node:test";
import { topSetlistArtists } from "../src/lib/setlist-artists";

test("셋리스트 가수는 담긴 곡 수가 많은 순서로 뽑고 최대 개수를 지킨다", () => {
  const songs = [
    { artist: "장범준" },
    { artist: "아이유" },
    { artist: "장범준" },
    { artist: "성시경" },
    { artist: "아이유" },
    { artist: "장범준" },
    { artist: "back number" },
    { artist: "tuki." },
    { artist: "김광석" },
  ];
  assert.deepEqual(topSetlistArtists(songs, 6), ["장범준", "아이유", "성시경", "back number", "tuki.", "김광석"]);
  assert.deepEqual(topSetlistArtists(songs, 2), ["장범준", "아이유"]);
});

test("같은 가수의 공백·대소문자 표기 차이를 합치고 빈 이름은 뺀다", () => {
  const songs = [
    { artist: "  " },
    { artist: " Back   Number " },
    { artist: "back number" },
    { artist: "BACK NUMBER" },
    { artist: "윤도현" },
  ];
  assert.deepEqual(topSetlistArtists(songs), ["Back Number", "윤도현"]);
});

test("곡 수가 같으면 셋리스트에 먼저 나온 가수를 앞에 두고 빈 셋리스트는 빈 배열을 반환한다", () => {
  assert.deepEqual(topSetlistArtists([{ artist: "나" }, { artist: "가" }, { artist: "다" }]), ["나", "가", "다"]);
  assert.deepEqual(topSetlistArtists([]), []);
  assert.deepEqual(topSetlistArtists([{ artist: "가수" }], 0), []);
});
