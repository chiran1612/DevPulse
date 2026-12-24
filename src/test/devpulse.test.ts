import { describe, expect, it } from "vitest";
import { filterContent, sampleContent, toggleSaved } from "@/lib/devpulse";
describe("DevPulse preview rules", () => {
  it("excludes unrelated React content in strict Java mode", () => {
    const result = filterContent(sampleContent, { topics: ["Java"], strict: true, search: "" });
    expect(result.map((item) => item.id)).toEqual(["spring-release", "java-security", "spring-ai"]);
  });
  it("does not force a topic on a developer who selects none", () => {
    expect(filterContent(sampleContent, { topics: [], strict: true, search: "" })).toEqual([]);
  });
  it("supports multiple search keywords", () => {
    expect(
      filterContent(sampleContent, { topics: [], strict: false, search: "PostgreSQL index" }).map(
        (item) => item.id,
      ),
    ).toEqual(["pg-performance"]);
  });
  it("saves and removes an individual item", () => {
    expect(toggleSaved([], "spring-release")).toEqual(["spring-release"]);
    expect(toggleSaved(["spring-release"], "spring-release")).toEqual([]);
  });
  it("filters the reading list to saved items only", () => {
    expect(
      filterContent(sampleContent, {
        topics: [],
        strict: false,
        search: "",
        saved: ["spring-ai"],
      }).map((item) => item.id),
    ).toEqual(["spring-ai"]);
  });
  it("clearly identifies every supplied item as demonstration content", () => {
    expect(sampleContent.length).toBeGreaterThan(0);
    expect(sampleContent.every((item) => item.demo === true)).toBe(true);
  });
});
