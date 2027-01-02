import assert from "node:assert/strict";
import test from "node:test";
import {
  badgeLabel,
  currentKoreaMonth,
  dedupeByTjNumber,
  formatCredit,
  dateFromUrlSearch,
  formatMonthLabel,
  groupSongsByPublishedAt,
  isFutureMonth,
  isValidDate,
  isValidMonth,
  latestSongsEndpoint,
  monthFromUrlSearch,
  NATION_FILTERS,
  nationFromQuery,
  nationFromUrlSearch,
  nextLatestPageParam,
  progressPercent,
  shiftMonth,
} from "../src/lib/format-song";

test("쉼표 뒤 공백이 없는 작사·작곡가 문자열에 ', '를 적용한다", () => {
  assert.equal(
    formatCredit("ALWAYS KOALA 1,ALWAYS KOALA 2,ALWAYS KOALA 3,NUBI"),
    "ALWAYS KOALA 1, ALWAYS KOALA 2, ALWAYS KOALA 3, NUBI",
  );
});

test("이미 정리된 작사·작곡가 문자열과 빈 값은 그대로 유지한다", () => {
  assert.equal(formatCredit("김작사, 이작곡"), "김작사, 이작곡");
  assert.equal(formatCredit("  김작사 ,이작곡 , "), "김작사, 이작곡");
  assert.equal(formatCredit(""), "-");
  assert.equal(formatCredit(null), "-");
  assert.equal(formatCredit(undefined), "-");
  assert.equal(formatCredit(" , "), "-");
});

test("EXCLUSIVE 배지를 반주기 전용곡 이름으로 바꾼다", () => {
  assert.equal(badgeLabel("EXCLUSIVE"), "60이상 반주기 전용곡");
  assert.equal(badgeLabel("MV"), "MV");
});

test("한국 시간 기준으로 현재 월을 계산한다", () => {
  assert.equal(currentKoreaMonth(new Date("2026-12-31T14:59:00.000Z")), "2026-12");
  assert.equal(currentKoreaMonth(new Date("2026-12-31T15:00:00.000Z")), "2027-01");
});

test("월을 연도 경계를 넘어 앞뒤로 이동한다", () => {
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2026-12", -1), "2026-11");
});

test("월 표기를 'YYYY년 N월'로 통일한다", () => {
  assert.equal(formatMonthLabel("2026-01"), "2026년 1월");
  assert.equal(formatMonthLabel("2026-12"), "2026년 12월");
});

test("현재 월보다 미래인 달을 판별한다", () => {
  const now = new Date("2026-12-30T10:00:00.000Z");
  assert.equal(isFutureMonth("2027-01", now), true);
  assert.equal(isFutureMonth("2026-12", now), false);
  assert.equal(isFutureMonth("2026-11", now), false);
});

test("월 형식과 URL의 신곡 조회 월을 검증해 복원한다", () => {
  assert.equal(isValidMonth("2026-12"), true);
  assert.equal(isValidMonth("2026-13"), false);
  assert.equal(isValidMonth("2026-1"), false);
  assert.equal(monthFromUrlSearch("?view=latest&month=2026-11&page=3", "2026-12"), "2026-11");
  assert.equal(monthFromUrlSearch("?view=latest&month=invalid", "2026-12"), "2026-12");
  assert.equal(monthFromUrlSearch("?view=latest", "2026-12"), "2026-12");
});

test("신곡 API 주소는 month와 page 계약을 유지한다", () => {
  assert.equal(latestSongsEndpoint("2026-12", 2), "/api/latest-songs?month=2026-12&page=2");
  assert.equal(latestSongsEndpoint("2026-12", 1, "ALL"), "/api/latest-songs?month=2026-12&page=1");
  assert.equal(latestSongsEndpoint("2026-12", 3, "ENG"), "/api/latest-songs?month=2026-12&page=3&nation=ENG");
  assert.equal(latestSongsEndpoint("2026-12", 1, "ALL", "2026-12-20"), "/api/latest-songs?month=2026-12&page=1&date=2026-12-20");
  assert.equal(latestSongsEndpoint("2026-12", 2, "JPN", "2026-12-29"), "/api/latest-songs?month=2026-12&page=2&nation=JPN&date=2026-12-29");
  assert.equal(latestSongsEndpoint("2026-12", 1, "ALL", "2026-12-99"), "/api/latest-songs?month=2026-12&page=1");
});

test("신곡 API 주소는 가나다순일 때만 sort=title을 붙이고 최신순은 기본 주소를 유지한다", () => {
  assert.equal(latestSongsEndpoint("2026-12", 1, "ALL", null, "latest"), "/api/latest-songs?month=2026-12&page=1");
  assert.equal(latestSongsEndpoint("2026-12", 2, "JPN", null, "title"), "/api/latest-songs?month=2026-12&page=2&nation=JPN&sort=title");
  assert.equal(latestSongsEndpoint("2026-12", 1, "ALL", "2026-12-20", "title"), "/api/latest-songs?month=2026-12&page=1&date=2026-12-20&sort=title");
});

test("YYYY-MM-DD 등록일 형식을 검증하고 URL에서 복원한다", () => {
  assert.equal(isValidDate("2026-12-20"), true);
  assert.equal(isValidDate("2026-02-29"), false);
  assert.equal(isValidDate("2024-02-29"), true);
  assert.equal(isValidDate("2026-13-01"), false);
  assert.equal(isValidDate("2026-12-1"), false);
  assert.equal(isValidDate(""), false);
  assert.equal(dateFromUrlSearch("?view=latest&month=2026-12&date=2026-12-20"), "2026-12-20");
  assert.equal(dateFromUrlSearch("?view=latest&date=2026-02-30"), null);
  assert.equal(dateFromUrlSearch("?view=latest&month=2026-12"), null);
});

test("국가 필터 값을 검증하고 URL에서 복원한다", () => {
  assert.deepEqual(NATION_FILTERS.map((filter) => filter.label), ["전체", "국내곡", "팝송", "일본곡"]);
  assert.equal(nationFromQuery("KOR"), "KOR");
  assert.equal(nationFromQuery("ENG"), "ENG");
  assert.equal(nationFromQuery("JPN"), "JPN");
  assert.equal(nationFromQuery("ALL"), "ALL");
  assert.equal(nationFromQuery(null), "ALL");
  assert.equal(nationFromQuery("UNKNOWN"), "ALL");
  assert.equal(nationFromUrlSearch("?view=latest&month=2026-12&nation=JPN"), "JPN");
  assert.equal(nationFromUrlSearch("?view=latest&month=2026-12"), "ALL");
});

test("신곡 다음 페이지와 진행률을 계산한다", () => {
  assert.equal(nextLatestPageParam({ page: 1, totalPages: 3 }), 2);
  assert.equal(nextLatestPageParam({ page: 3, totalPages: 3 }), undefined);
  assert.equal(nextLatestPageParam({ page: 1, totalPages: 1 }), undefined);
  assert.equal(progressPercent(20, 245), 8);
  assert.equal(progressPercent(245, 245), 100);
  assert.equal(progressPercent(0, 0), 0);
});

test("TJ 곡번호 기준으로 중복을 제거한다", () => {
  const songs = dedupeByTjNumber([
    { tj_number: "1", title: "가" },
    { tj_number: "2", title: "나" },
    { tj_number: "1", title: "가(중복)" },
  ]);
  assert.deepEqual(songs.map((song) => song.title), ["가", "나"]);
});

test("연속된 같은 등록일의 곡을 그룹으로 묶는다", () => {
  const groups = groupSongsByPublishedAt([
    { tj_number: "1", published_at: "2026-12-24" },
    { tj_number: "2", published_at: "2026-12-24" },
    { tj_number: "3", published_at: "2026-12-20" },
    { tj_number: "4", published_at: null },
  ]);
  assert.deepEqual(groups.map((group) => [group.date, group.songs.length]), [
    ["2026-12-24", 2],
    ["2026-12-20", 1],
    ["", 1],
  ]);
});
