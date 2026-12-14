import test from "node:test";
import assert from "node:assert/strict";
import { getTaskType } from "./taskType.js";

test("Should classify error message as debug", () => {
    const result = getTaskType("Fix this error");

    assert.equal(result, "debug");
});

test("Should classify modification as small_edit", () => {
    const result = getTaskType("Change button color");

    assert.equal(result, "small_edit");
});

test("Should classify new project request as plan", () => {
    const result = getTaskType("Create a website");

    assert.equal(result, "plan");
});

test("Should return code for unmatched keywords", () => {
    const result = getTaskType("Explain recursion");

    assert.equal(result, "code");
});

test("Should handle uppercase messages", () => {
    const result = getTaskType("FIX THIS ERROR");

    assert.equal(result, "debug");
});

test("Should handle empty messages", () => {
    const result = getTaskType("");

    assert.equal(result, "code");
});

test("Should prioritize debug over plan", () => {
    const result = getTaskType("Fix error in website");

    assert.equal(result, "debug");
});

test("Should prioritize small_edit over plan", () => {
    const result = getTaskType("Change website color");

    assert.equal(result, "small_edit");
});