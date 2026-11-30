import { describe, expect, it } from "vitest";
import { activeDatePresetLabel, datePresets } from "../date-presets";
import type { EventQuery } from "../types";

function query(overrides: Partial<EventQuery> = {}): EventQuery {
  return {
    keyword: null,
    city: null,
    category: null,
    startDate: null,
    endDate: null,
    page: 1,
    size: 20,
    ...overrides,
  };
}

describe("datePresets", () => {
  it("uses the Nigerian calendar day around midnight UTC", () => {
    // 23:30 UTC is already the next day in WAT (UTC+1).
    const presets = datePresets(new Date("2026-11-25T23:30:00Z"));
    const byId = Object.fromEntries(presets.map((preset) => [preset.id, preset]));

    expect(byId.today).toMatchObject({ startDate: "2026-11-26", endDate: "2026-11-26" });
    expect(byId.tomorrow).toMatchObject({ startDate: "2026-11-27", endDate: "2026-11-27" });
    expect(byId.weekend).toMatchObject({ startDate: "2026-11-28", endDate: "2026-11-29" });
    expect(byId.month).toMatchObject({ startDate: "2026-11-01", endDate: "2026-11-30" });
    expect(byId.all).toMatchObject({ startDate: "", endDate: "" });
  });

  it("treats Sunday as the last day of the current weekend", () => {
    const presets = datePresets(new Date("2026-11-29T10:00:00Z"));
    const weekend = presets.find((preset) => preset.id === "weekend");
    expect(weekend).toMatchObject({ startDate: "2026-11-28", endDate: "2026-11-29" });
  });

  it("labels applied presets and falls back to a custom range label", () => {
    const now = new Date("2026-11-25T10:00:00Z"); // WAT: 2026-11-25
    expect(activeDatePresetLabel(query({ startDate: "2026-11-25", endDate: "2026-11-25" }), now)).toBe(
      "Today",
    );
    expect(activeDatePresetLabel(query(), now)).toBeNull();
    expect(
      activeDatePresetLabel(query({ startDate: "2026-12-01", endDate: "2026-12-05" }), now),
    ).toBe("2026-12-01 – 2026-12-05");
  });
});
