import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getErrorMessage, setErrorLanguage, HTTP_STATUS_MESSAGES, BUSINESS_ERROR_CODES } from "../getErrorMessage";

describe("getErrorMessage - Centralized API Error Formatter", () => {
  it("should return fallback when error is null or undefined", () => {
    assert.equal(getErrorMessage(null), "Đã có lỗi xảy ra. Vui lòng thử lại sau.");
    assert.equal(getErrorMessage(undefined), "Đã có lỗi xảy ra. Vui lòng thử lại sau.");
    assert.equal(getErrorMessage(null, "Custom fallback"), "Custom fallback");
  });

  it("should return direct string errors as-is", () => {
    assert.equal(getErrorMessage("Mật khẩu không chính xác"), "Mật khẩu không chính xác");
    assert.equal(getErrorMessage("   "), "Đã có lỗi xảy ra. Vui lòng thử lại sau.");
  });

  it("should handle canceled requests", () => {
    const cancelErr = { name: "CanceledError" };
    assert.equal(getErrorMessage(cancelErr), "Yêu cầu đã bị hủy.");

    const errCanceled = { code: "ERR_CANCELED" };
    assert.equal(getErrorMessage(errCanceled), "Yêu cầu đã bị hủy.");
  });

  it("should map network offline errors", () => {
    const networkErr = { code: "ERR_NETWORK" };
    assert.equal(getErrorMessage(networkErr), "Không có kết nối mạng. Vui lòng kiểm tra lại kết nối Internet.");

    const axiosNetworkErr = { message: "Network Error" };
    assert.equal(getErrorMessage(axiosNetworkErr), "Không có kết nối mạng. Vui lòng kiểm tra lại kết nối Internet.");

    const offlineErr = { message: "Device is offline" };
    assert.equal(getErrorMessage(offlineErr), "Không có kết nối mạng. Vui lòng kiểm tra lại kết nối Internet.");
  });

  it("should map timeout errors", () => {
    const timeoutCode = { code: "ECONNABORTED" };
    assert.equal(getErrorMessage(timeoutCode), "Kết nối máy chủ quá thời gian chờ. Vui lòng thử lại sau.");

    const timeoutMsg = { message: "timeout of 10000ms exceeded" };
    assert.equal(getErrorMessage(timeoutMsg), "Kết nối máy chủ quá thời gian chờ. Vui lòng thử lại sau.");
  });

  it("should map backend business error codes", () => {
    const backendCode = {
      response: {
        data: { code: "ORDER_ALREADY_ACCEPTED" },
      },
    };
    assert.equal(getErrorMessage(backendCode), BUSINESS_ERROR_CODES.ORDER_ALREADY_ACCEPTED);

    const directCode = { code: "INSUFFICIENT_BALANCE" };
    assert.equal(getErrorMessage(directCode), BUSINESS_ERROR_CODES.INSUFFICIENT_BALANCE);
  });

  it("should handle validation error arrays from backend (e.g. class-validator)", () => {
    const validationErr = {
      response: {
        data: {
          message: ["Email không đúng định dạng", "Mật khẩu phải từ 6 ký tự"],
        },
      },
    };
    assert.equal(getErrorMessage(validationErr), "Email không đúng định dạng. Mật khẩu phải từ 6 ký tự");
  });

  it("should handle single backend message", () => {
    const singleMsg = {
      response: {
        data: {
          message: "Số điện thoại đã được đăng ký",
        },
      },
    };
    assert.equal(getErrorMessage(singleMsg), "Số điện thoại đã được đăng ký");
  });

  it("should fallback to HTTP status code messages when response body has no message", () => {
    assert.equal(getErrorMessage({ response: { status: 401 } }), HTTP_STATUS_MESSAGES[401]);
    assert.equal(getErrorMessage({ response: { status: 403 } }), HTTP_STATUS_MESSAGES[403]);
    assert.equal(getErrorMessage({ response: { status: 404 } }), HTTP_STATUS_MESSAGES[404]);
    assert.equal(getErrorMessage({ response: { status: 429 } }), HTTP_STATUS_MESSAGES[429]);
    assert.equal(getErrorMessage({ response: { status: 500 } }), HTTP_STATUS_MESSAGES[500]);
    assert.equal(getErrorMessage({ response: { status: 503 } }), HTTP_STATUS_MESSAGES[503]);
  });

  it("should handle standard Error instances", () => {
    const standardError = new Error("Lỗi xác thực ngân hàng");
    assert.equal(getErrorMessage(standardError), "Lỗi xác thực ngân hàng");
  });

  it("speaks English where the app asks for it", () => {
    setErrorLanguage("en");
    assert.equal(getErrorMessage(null), "Something went wrong. Please try again later.");
    assert.equal(getErrorMessage({ response: { status: 403 } }), "You are not allowed to do this.");
    assert.equal(getErrorMessage({ code: "INSUFFICIENT_BALANCE" }), "The wallet balance is not enough.");
    assert.equal(getErrorMessage({ code: "ERR_NETWORK" }), "No connection. Please check your internet.");
    setErrorLanguage("vi");
    assert.equal(getErrorMessage({ response: { status: 403 } }), HTTP_STATUS_MESSAGES[403]);
  });
});
