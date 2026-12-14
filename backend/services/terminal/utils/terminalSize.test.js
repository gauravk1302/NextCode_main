import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCols, normalizeRows } from "./terminalSize.js";

test("Should return valid column size", () => {
    const result = normalizeCols(100);

    assert.equal(result, 100);
});

test("Should enforce minimum column size", () => {
    const result = normalizeCols(10);

    assert.equal(result, 20);
});

test("Should enforce maximum column size", () => {
    const result = normalizeCols(600);

    assert.equal(result, 500);
});

test("Should return default column size for invalid input", () => {
    const result = normalizeCols("hello");

    assert.equal(result, 80);
});

test("Should remove decimal from column size", () => {
    const result = normalizeCols(50.9);

    assert.equal(result, 50);
});

test("Should return valid row size", () => {
    const result = normalizeRows(50);

    assert.equal(result, 50);
});

test("Should enforce minimum row size", () => {
    const result = normalizeRows(2);

    assert.equal(result, 5);
});

test("Should enforce maximum row size", () => {
    const result = normalizeRows(300);

    assert.equal(result, 200);
});

test("Should return default row size for invalid input", () => {
    const result = normalizeRows("hello");

    assert.equal(result, 30);
});

test("Should remove decimal from row size", () => {
    const result = normalizeRows(25.9);

    assert.equal(result, 25);
});