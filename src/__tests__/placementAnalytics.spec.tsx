import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { PlacementPanel } from "../components/admin/PlacementPanel";
import {
  classifyAcquisition,
  placementCodes,
  placementLink,
} from "../services/sourceAttribution";
import {
  consentKey,
  googleAction,
  googleView,
  saveChoice,
  stopGoogle,
} from "../services/googleAnalytics";
import { resetInteraction, acceptInteraction } from "../services/interaction";
import { entryFor } from "./legacyClient/entry";

const base = "https://beranked.domcraft.digital";
const locate = (url: string) => {
  vi.stubGlobal("location", new URL(url));
  vi.stubGlobal("navigator", {
    userAgent: "Mozilla/5.0 Chrome/131.0",
    webdriver: false,
  });
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  acceptInteraction({type:"click",button:0,isTrusted:true} as MouseEvent);
};
afterEach(() => {
  resetInteraction();
  stopGoogle();
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe("placement attribution", () => {
  it("round-trips both targets for all 207 sources without opening the archive", () => {
    expect(new Set(placementCodes).size).toBe(207);
    for (const source of placementCodes)
      for (const tool of [true, false]) {
        const url = placementLink(source, tool)!;
        expect(classifyAcquisition(url, "")).toBe(source);
        const bad = new URL(url);
        bad.searchParams.append("utm_content", "test");
        expect(classifyAcquisition(bad.href, "")).toBe("campaign");
      }
    for (const source of [
      "site-000",
      "site-031",
      "site-042",
      "site-220",
      "foo@example.org",
    ])
      expect(placementLink(source)).toBeUndefined();
  });
  it("separates Telegram entries and rejects unknown channel IDs", () => {
    const link = placementLink("site-216", true)!;
    expect(link).toContain("utm_content=site-216");
    const referrer = "https://t.me/";
    expect(classifyAcquisition(link, referrer)).toBe("site-216");
    expect(classifyAcquisition(link.replace("216", "219"), referrer)).toBe(
      "site-219",
    );
    for (const id of ["031", "220", "216-extra"]) {
      expect(classifyAcquisition(link.replace("216", id), referrer)).toBe(
        "campaign",
      );
    }
  });
  it("recognizes existing catalogue and reserved Telegram URLs", () => {
    expect(
      classifyAcquisition(
        base +
          "/behance-tag-generator?utm_source=9amdesk&utm_medium=directory&utm_campaign=beranked-tools-202612",
        "",
      ),
    ).toBe("site-001");
    expect(
      classifyAcquisition(
        base +
          "/?utm_source=telegram&utm_medium=community&utm_campaign=beranked-compare&utm_content=krona#compare",
        "",
      ),
    ).toBe("site-006");
  });
  it("does not overwrite a first touch on a second placement", () => {
    const touch = {
      visitorId: crypto.randomUUID(),
      source: "site-004" as const,
    };
    const choose = (source: string) =>
      history.replaceState(null, "", new URL(placementLink(source)!).search);
    choose("site-004");
    const a = entryFor(touch);
    choose("site-005");
    const b = entryFor(touch);
    expect(b.entrySource).toBe("site-005");
    expect(a.entryId).not.toBe(b.entryId);
    expect(touch.source).toBe("site-004");
    history.replaceState(null, "", "/");
  });
  it("lets admins copy an individual link without inventing entries", () => {
    render(
      <PlacementPanel
        labels={{ "site-001": "First", "site-002": "Second" }}
        entries={[]}
        groups={[]}
      />,
    );
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "Second" },
    });
    expect(screen.getByRole("textbox")).toHaveProperty(
      "value",
      placementLink("site-002", true),
    );
    fireEvent.click(screen.getByRole("checkbox"));
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});

describe("Google basic consent", () => {
  // Simulate the frame without a real request in the DOM test environment.
  const iframe = () => {
    const layer: HTMLIFrameElement[] = [];
    vi.spyOn(document.body, "appendChild").mockImplementation(
      <T extends Node>(child: T) => {
        if (child instanceof HTMLIFrameElement) {
          layer.push(child);
          child.remove = () => {
            layer.splice(layer.indexOf(child), 1);
          };
        }
        return child;
      },
    );
    return () => layer[0] ?? null;
  };
  it("does not load Google for passive opens even with saved consent",()=>{
    const current=iframe();
    locate(base+"/behance-tag-generator");
    resetInteraction();
    localStorage.setItem(consentKey,"yes");
    googleView();
    googleAction("/behance-tag-generator","tag_generator_result","description");
    expect(current()).toBeNull();
    acceptInteraction({type:"click",button:0,isTrusted:true} as MouseEvent);
    googleView();
    expect(current()).not.toBeNull();
  });
  it("does not contact Google without consent and tears down on withdrawal", () => {
    const current = iframe();
    locate(base + "/");
    googleView();
    expect(current()).toBeNull();
    saveChoice("no");
    googleView();
    expect(current()).toBeNull();
    saveChoice("yes");
    googleView();
    googleView();
    expect(current()?.getAttribute("src")).toBe("/_br/measure.html");
    saveChoice("no");
    expect(current()).toBeNull();
  });
  it("excludes QA and private or unknown paths even after opt-in", () => {
    const current = iframe();
    localStorage.setItem(consentKey, "yes");
    for (const path of [
      "/admin",
      "/auth?token=foo",
      "/guides/private-data",
      "/?beranked_qa=1",
    ]) {
      locate(base + path);
      googleView();
      expect(current()).toBeNull();
    }
    locate(base + "/");
    for (const [key, value] of [
      ["token", "t"],
      ["isAdmin", "true"],
      ["beranked:analytics-excluded", "1"],
    ]) {
      localStorage.setItem(key, value);
      googleView();
      expect(current()).toBeNull();
      localStorage.removeItem(key);
    }
  });
  it("queues one clean page and a confirmed action in an isolated document", () => {
    const current = iframe();
    locate(
      placementLink("site-008", true) + "&secret=user@example.org#sensitive",
    );
    saveChoice("yes");
    googleView();
    googleView();
    const f = current()!;
    const doc = document.implementation.createHTMLDocument();
    vi.spyOn(doc.head, "appendChild").mockImplementation(
      <T extends Node>(el: T) => el,
    );
    doc.head.innerHTML = '<meta name="br-metrics">';
    const target = { document: doc, dataLayer: [] as unknown[] };
    Object.defineProperties(f, {
      contentDocument: { value: doc },
      contentWindow: { value: target },
    });
    f.dispatchEvent(new Event("load"));
    googleAction("/behance-tag-generator", "tag_generator_copy", "manual");
    const commands = target.dataLayer.map((item) =>
      Array.from(item as IArguments),
    );
    expect(commands.map(([command]) => command)).toEqual([
      "consent", "set", "js", "config", "event", "event",
    ]);
    const defaults = commands[1][1];
    expect(defaults).toMatchObject({
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: base + "/behance-tag-generator",
      page_referrer: "",
    });
    expect(commands[3]).toEqual(["config", "G-VDYBRWBHQK", defaults]);
    expect(commands[4][1]).toBe("page_view");
    expect(commands[4][2]).toMatchObject({
      page_location: base + "/behance-tag-generator",
      campaign_source: "site-008",
    });
    const text = JSON.stringify(target.dataLayer);
    expect(text.match(/"page_view"/g)).toHaveLength(1);
    expect(text).toContain("site-008");
    expect(text).toContain("tag_generator_copy");
    expect(text).not.toMatch(/sensitive|user@|secret|utm_|visitorId/);
    // Even debug_mode: false would flag a normal visitor as a developer.
    expect(text).not.toMatch(/debug_mode|debug_event|_dbg/);
    expect(
      (vi.mocked(doc.head.appendChild).mock.calls[0][0] as HTMLScriptElement)
        .src,
    ).toContain("G-VDYBRWBHQK");

    locate(base + "/guides?secret=hidden#test");
    googleView();
    googleView();
    expect(target.dataLayer).toHaveLength(commands.length + 1);
    expect(target.dataLayer.at(-1)).toMatchObject({
      0: "event",
      1: "page_view",
      2: { page_location: base + "/guides" },
    });
    locate(base + "/behance-tag-generator?utm_source=substack&utm_medium=social&utm_campaign=br-bakery-202612&utm_content=ru&extra=hidden");
    googleView();
    googleAction("/behance-tag-generator", "tag_generator_result", "description");
    expect(target.dataLayer.at(-2)).toMatchObject({
      1: "page_view", 2: {campaign_source:"substack",campaign_medium:"social",campaign_name:"br-bakery-202612",campaign_content:"bakery26-ru"},
    });
    expect(target.dataLayer.at(-1)).toMatchObject({
      1: "tag_generator_result", 2: {video_source:"video/substack/bakery26-ru",usage_mode:"description"},
    });
    expect(JSON.stringify(target.dataLayer)).not.toMatch(/_br|hidden|secret/);
  });
});
