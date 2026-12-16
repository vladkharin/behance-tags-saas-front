// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://beranked.domcraft.digital/behance-title-generator"}
import { afterEach, expect, it, vi } from "vitest";
import { browserCredentials } from "../api/browserCredentials";
import { openWorkshop } from "../api/workshop";

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

it("uses the account token only for the fixed Workshop origin and shares the document's credential mode", async () => {
  const owner = {id:"synthetic", email:"owner@example.test"};
  localStorage.setItem("userId", owner.id);
  localStorage.setItem("token", "session");
  const send = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(owner)))
    .mockResolvedValueOnce(new Response(JSON.stringify({activeUntil:null,versions:[]})));
  vi.stubGlobal("fetch", send);
  await openWorkshop(owner).load();
  for (const [idx,path] of ["/auth/me","/workshop"].entries()) {
    expect(send.mock.calls[idx][0]).toBe(window.location.origin + "/api" + path);
    expect(send.mock.calls[idx][1]).toMatchObject({credentials:"same-origin", redirect:"error",
      cache:"no-store", referrerPolicy:"origin", headers:{Authorization:"Bearer session"}});
  }
  expect(browserCredentials("https://example.test/api/workshop")).toBe("omit");
  expect(browserCredentials("/api/../other")).toBe("omit");
});
