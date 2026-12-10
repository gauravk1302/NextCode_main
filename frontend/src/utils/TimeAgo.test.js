import test from "node:test";
import assert from "node:assert/strict";
import { timeAgo } from "./TimeAgo.js";

test("Should return recently for missing date", () => {
  assert.equal(timeAgo(null), "recently");
});

test("Should return just now for 30 seconds ago", () => {
  assert.equal(timeAgo(Date.now() - 30000), "just now");
});

test("Should return 5m ago for 5 minutes", () => {
  assert.equal(timeAgo(Date.now() - 5 * 60 * 1000), "5m ago");
});

test("Should return 2h ago for 2 hours", () => {
  assert.equal(timeAgo(Date.now() - 2 * 60 * 60 * 1000), "2h ago");
});

test("Should return 3d ago for 3 days", () => {
  assert.equal(timeAgo(Date.now() - 3 * 24 * 60 * 60 * 1000), "3d ago");
});