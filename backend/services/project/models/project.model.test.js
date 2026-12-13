import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Project from "./project.model.js";

test("Project trims the name and applies defaults", async () => {
  const project = new Project({
    owner: new mongoose.Types.ObjectId(),
    name: " NextCode ",
  });

  await project.validate();

  assert.equal(project.name, "NextCode");
  assert.equal(project.description, "");
  assert.equal(project.color, "#3B82F6");
  assert.equal(project.starred, false);
});

test("Project should reject missing name", async () => {

    const project = new Project({
        owner: new mongoose.Types.ObjectId()
    });

    await assert.rejects(
        project.validate(),
        (error) => {
            return error.name === "ValidationError" &&
                   error.errors.name?.kind === "required";
        }
    );

});

test("Project should reject missing owner",async ()=>{
    const project =  new Project({
        name: "NextCode",
    })

    await assert.rejects(
        project.validate(),
        (error)=>{
            return error.name === "ValidationError" && error.errors.owner?.kind === "required";
        }
    )
})

test("Project should reject name longer than 100 characters", async () => {
    const project = new Project({
        owner: new mongoose.Types.ObjectId(),
        name: "A".repeat(101)
    });

    await assert.rejects(
        project.validate(),
        (error) => {
            return error.name === "ValidationError" &&
                   error.errors.name?.kind === "maxlength";
        }
    );
});

test("Project should reject description longer than 500 characters", async () => {
    const project = new Project({
        owner: new mongoose.Types.ObjectId(),
        name: "NextCode",
        description: "A".repeat(502)
    });

    await assert.rejects(
        project.validate(),
        (error) => {
            return error.name === "ValidationError" &&
                   error.errors.description?.kind === "maxlength";
        }
    );
});