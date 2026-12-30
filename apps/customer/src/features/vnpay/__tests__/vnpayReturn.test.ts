import assert from "node:assert/strict";
import { test } from "node:test";
import { describeFailure, isAppLink, readVnpayReturn } from "../vnpayReturn";

const PAY =
  "https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html?vnp_Amount=1000&vnp_ReturnUrl=https%3A%2F%2Featzy.example%2Fhome&vnp_TxnRef=7_a";

test("the way back is known by its address and the code of VNPay", () => {
  const query = "vnp_Amount=1000&vnp_ResponseCode=00&vnp_TxnRef=7_a&vnp_SecureHash=abc";
  assert.deepEqual(readVnpayReturn(`https://eatzy.example/home?${query}`, PAY), { code: "00", query });
  assert.equal(readVnpayReturn("https://eatzy.example/home/?vnp_ResponseCode=24#top", PAY)?.code, "24");
});

test("pages of VNPay and of anybody else go on in the browser", () => {
  assert.equal(readVnpayReturn(PAY, PAY), null);
  assert.equal(readVnpayReturn("https://sandbox.vnpaytest.vn/x?vnp_ResponseCode=00", PAY), null);
  assert.equal(readVnpayReturn("https://eatzy.example/home", PAY), null);
  assert.equal(readVnpayReturn("https://eatzy.example.evil.test/home?vnp_ResponseCode=00", PAY), null);
});

test("only links of apps leave the app", () => {
  assert.ok(isAppLink("vnpayqr://pay?x=1"));
  assert.ok(isAppLink("intent://pay#Intent;end"));
  assert.ok(!isAppLink("https://sandbox.vnpaytest.vn/"));
  assert.ok(!isAppLink("about:blank"));
});

test("going back at VNPay is not a failure", () => {
  assert.equal(describeFailure("24").title, "Payment cancelled");
  assert.equal(describeFailure("99").title, "Payment failed");
});
