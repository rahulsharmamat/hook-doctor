const test = require("node:test");
const assert = require("node:assert/strict");
const { scoreHook, extractHook, FOLD_CHARS_DESKTOP } = require("../src/scorer.js");

test("checks add up to 100 and the score is their sum", () => {
  const r = scoreHook("We cut cost per lead by 41% in 6 weeks. But not how you think.");
  assert.equal(r.checks.reduce((s, c) => s + c.max_points, 0), 100);
  assert.equal(r.score, r.checks.reduce((s, c) => s + c.points, 0));
});

test("hook is the first three lines, blank rows included", () => {
  assert.equal(extractHook("a\n\nb\nc"), "a\n\nb");
});

test("hook is cut at the desktop fold", () => {
  assert.equal(extractHook("x".repeat(500)).length, FOLD_CHARS_DESKTOP);
});

test("Windows line endings are handled", () => {
  assert.equal(extractHook("a\r\nb\r\nc\r\nd"), "a\nb\nc");
});

test("emoji count once each toward the fold", () => {
  const r = scoreHook("🚀".repeat(10));
  assert.match(r.checks[0].note, /^10 characters/);
});

test("empty post throws", () => {
  assert.throws(() => scoreHook("  \n  "), /empty/);
});
