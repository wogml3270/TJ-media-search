import assert from "node:assert/strict";
import test from "node:test";
import { getUserAvatarUrl } from "../src/lib/auth-profile";

test("Google user_metadata의 avatar_url을 사용한다", () => {
  assert.equal(getUserAvatarUrl({ user_metadata: { avatar_url: "https://example.com/google.png" } }), "https://example.com/google.png");
});

test("Kakao identity_data의 profile_image도 찾는다", () => {
  assert.equal(getUserAvatarUrl({ identities: [{ identity_data: { profile_image: "https://example.com/kakao.png" } }] }), "https://example.com/kakao.png");
});

test("이미지 동의를 하지 않았거나 URL이 잘못되면 기본 프로필을 사용한다", () => {
  assert.equal(getUserAvatarUrl({ user_metadata: {} }), null);
  assert.equal(getUserAvatarUrl({ user_metadata: { picture: "javascript:alert(1)" } }), null);
});
