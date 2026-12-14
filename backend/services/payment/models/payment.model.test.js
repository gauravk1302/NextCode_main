import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Payment from "./payment.model.js";

test("Payment should apply default values", async () => {
    const payment = new Payment({
        userId: new mongoose.Types.ObjectId(),
        plan: "pro",
        amount: 29900,
        credits: 500,
        razorpayOrderId: "order_test_001",
    });

    await payment.validate();

    assert.equal(payment.status, "created");
    assert.equal(payment.currency, "INR");
    assert.equal(payment.razorpayPaymentId, null);
});

function makePayment(overrides = {}) {
    return new Payment({
        userId: new mongoose.Types.ObjectId(),
        plan: "pro",
        amount: 29900,
        credits: 500,
        razorpayOrderId: "order_test_001",
        ...overrides,
    });
}



const requiredFields = [
    "userId",
    "plan",
    "amount",
    "credits",
    "razorpayOrderId"
];

for (const field of requiredFields) {
    test(`Payment should reject missing ${field}`, async () => {
        const payment = makePayment({
            [field]: undefined
        });

        await assert.rejects(
            payment.validate(),
            (error) => {
                return error.name === "ValidationError" &&
                    error.errors[field]?.kind === "required";
            }
        );
    });
}



test("Payment should reject an invalid plan", async () => {
    const payment = makePayment({
        plan: "premium"
    });

    await assert.rejects(
        payment.validate(),
        (error) => {
            return error.name === "ValidationError" &&
                error.errors.plan?.kind === "enum";
        }
    );
});



test("Payment should reject an invalid status", async () => {
    const payment = makePayment({
        status: "pending"
    });

    await assert.rejects(
        payment.validate(),
        (error) => {
            return error.name === "ValidationError" &&
                error.errors.status?.kind === "enum";
        }
    );
});



test("Payment should accept a paid team order", async () => {
    const payment = makePayment({
        plan: "team",
        amount: 79900,
        credits: 2000,
        status: "paid",
        razorpayPaymentId: "pay_test_001",
    });

    await payment.validate();

    assert.equal(payment.plan, "team");
    assert.equal(payment.status, "paid");
    assert.equal(payment.razorpayPaymentId, "pay_test_001");
});



test("Payment should accept failed status", async () => {
    const payment = makePayment({
        status: "failed"
    });

    await payment.validate();

    assert.equal(payment.status, "failed");
});