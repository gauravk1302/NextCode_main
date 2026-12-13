import test from "node:test";
import assert from "node:assert/strict";
import { getCurrentUser } from "./user.controller.js";

function createMockResponse(){
    return {
        statusCode: null,
        body: null,

        status(code){
            this.statusCode = code;
            return this;

        },
        json(data){
           this.body = data;
           return this;
        }
    }
}

test("Should return current user with status 200", async () => {
    const req = {
        user: {
            userId: "123",
            name: "Gaurav"
        }
    };

    const res = createMockResponse();

    await getCurrentUser(req, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, req.user);
});

test("Should return status 500 when an error occurs", async () => {
    const req = {
        user: {
            userId: "123",
            name: "Gaurav"
        }
    };

    const res = createMockResponse();

    const originalJson = res.json;

    res.json = function (data) {
        if (this.statusCode === 200) {
            throw new Error("Test error");
        }

        return originalJson.call(this, data);
    };

    await getCurrentUser(req, res);

    assert.equal(res.statusCode, 500);

    assert.deepEqual(res.body, {
        message: "Get current user error Error: Test error"
    });
});