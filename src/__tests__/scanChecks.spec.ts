import { describe, expect, it } from "vitest";
import { additionalTags, measurementDay } from "../utils/scanChecks";

describe("saved tag measurements", () => {
  const item = { tag: "branding", currentRank: -1, onChart: false };
  const day = { date: "2026-12-06", rank: -1 };
  it("uses only the latest matching UTC day from history, including for a measured absence", () => {
    expect(measurementDay(item, [{ date: "2026-10-12", rank: 2 }, day])).toBe(day.date);
    expect(measurementDay(item, [day, { date: "2026-12-13", rank: 2 }])).toBeUndefined();
    expect(measurementDay(item, [{ ...day, date: "2026-02-31" }])).toBeUndefined();
    expect(measurementDay(item)).toBeUndefined();
    expect(measurementDay({ ...item, currentRank: null }, [day])).toBeUndefined();
    expect(measurementDay({ ...item, currentRank: 0 }, [{ ...day, rank: 0 }])).toBeUndefined();
  });

  it("includes hidden active tags when deduplicating new phrases", () => {
    expect(additionalTags([item], "1. #Branding, #UI    kit|UI kit\tLogo")).toEqual(["ui kit", "logo"]);
  });
});
