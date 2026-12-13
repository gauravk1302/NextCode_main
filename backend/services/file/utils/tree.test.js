import test from "node:test";
import assert from "node:assert/strict";
import { buildTree } from "./tree.js";

function createMockFile(id, name, parentId = null) {
  return {
    _id: id,
    name: name,
    parentId: parentId,

    toObject() {
      return {
        _id: id,
        name: name,
        parentId: parentId,
      };
    },
  };
}

test("Should return empty tree for empty files", () => {
  const files = [];

  const result = buildTree(files);

  assert.deepEqual(result, []);
});

test("Should add root folder to tree", () => {
  const files = [createMockFile("1", "src")];

  const result = buildTree(files);

  assert.equal(result.length, 1);
  assert.equal(result[0].name, "src");
  assert.deepEqual(result[0].children, []);
});

test("Should add child file inside parent folder", () => {
  const files = [
    createMockFile("1", "src"),
    createMockFile("2", "App.jsx", "1"),
  ];

  const result = buildTree(files);

  assert.equal(result.length, 1);
  assert.equal(result[0].name, "src");
  assert.equal(result[0].children.length, 1);
  assert.equal(result[0].children[0].name, "App.jsx");
});

test("Should create nested folder structure", () => {

    const files = [
        createMockFile("1", "src"),
        createMockFile("2", "components", "1"),
        createMockFile("3", "Header.jsx", "2")
    ];

    const result = buildTree(files);

    assert.equal(result.length, 1);
    assert.equal(result[0].name, "src");
    assert.equal(result[0].children.length, 1);
    assert.equal(result[0].children[0].name, "components");
    assert.equal(result[0].children[0].children.length, 1);
    assert.equal(result[0].children[0].children[0].name, "Header.jsx");

});


test("Should ignore file when parent does not exist", () => {

    const files = [
        createMockFile("1", "src"),
        createMockFile("2", "App.jsx", "999")
    ];

    const result = buildTree(files);

    assert.equal(result.length, 1);
    assert.equal(result[0].name, "src");
    assert.deepEqual(result[0].children, []);

});
