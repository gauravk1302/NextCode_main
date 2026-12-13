import test from "node:test";
import assert from "node:assert/strict";
import { ApiError } from "./apiError.js";

test("ApiError stores the supplied status, message and details", () => {
  const details = ["Email is required"];

  const err = new ApiError(400, "Invalid input", details);

  assert.equal(err.statusCode, 400);
  assert.equal(err.message, "Invalid input");
  assert.deepEqual(err.error, ["Email is required"]);
  assert.equal(err.success, false);
  assert.equal(err.data, null);
});


test("ApiError should use default values", () => {
  const err = new ApiError(500);

  assert.equal(err.statusCode, 500);
  assert.equal(err.message, "Something Went Wrong");
  assert.deepEqual(err.error, []);
  assert.equal(err.success, false);
  assert.equal(err.data, null);
});

test("ApiError should preserve custom stack and extend Error", () => {

    const err = new ApiError(
        400,
        "Invalid input",
        [],
        "Custom Stack"
    );

    assert.equal(err.stack, "Custom Stack");
    assert.equal(err instanceof Error, true);
    assert.equal(err instanceof ApiError, true);

});
