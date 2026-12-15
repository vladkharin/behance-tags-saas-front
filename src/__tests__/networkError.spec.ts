import { describe, expect, it } from "vitest";
import { getNetworkMessage } from "../utils/networkError";

describe("Localized network failures", () => {
  it.each([
    { code: "ECONNABORTED" }, { code: "ETIMEDOUT" }, { name: "TimeoutError" },
    { response: { status: 408 } }, { response: { status: 504 } },
  ])("recognizes timeouts without exposing raw transport errors", error => {
    expect(getNetworkMessage(error, "ru-RU")).toBe("Сервер не ответил вовремя.");
    expect(getNetworkMessage(error, "en")).toContain("too long");
  });
  it("distinguishes a server error from lost connectivity", () => {
    expect(getNetworkMessage({ response: { status: 503 } }, "en-US")).toContain("temporarily unavailable");
    expect(getNetworkMessage({ code: "ERR_NETWORK" }, "ru")).toContain("Проверьте соединение");
  });
  it.each([
    undefined, null, new Error("storage unavailable"), { name: "AbortError" }, { code: "ERR_CANCELED" },
    { response: { status: 400 } }, { response: { status: 401 } }, { response: { status: 403 } },
    { response: { status: 429 } },
  ])("does not treat auth failures, cancellations or input errors as network faults", error => {
    expect(getNetworkMessage(error, "ru")).toBeNull();
  });
});
