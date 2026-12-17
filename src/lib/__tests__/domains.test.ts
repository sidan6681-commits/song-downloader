import { describe, expect, it } from "vitest";
import { isAllowedJamendoUrl } from "../domains";
import { parseCreativeCommonsUrl } from "../license";

describe("Jamendo domain allowlist", () => {
  it("allows official jamendo.com domains", () => {
    expect(isAllowedJamendoUrl("https://api.jamendo.com/v3.0/tracks/")).toBe(true);
    expect(isAllowedJamendoUrl("https://mp3d.jamendo.com/download/track/1/mp32/")).toBe(true);
    expect(isAllowedJamendoUrl("https://usercontent.jamendo.com/albums/1.jpg")).toBe(true);
    expect(isAllowedJamendoUrl("https://jamendo.com/track/1")).toBe(true);
  });

  it("blocks non-Jamendo domains and unsafe protocols", () => {
    expect(isAllowedJamendoUrl("https://evil.com/jamendo.com/file.mp3")).toBe(false);
    expect(isAllowedJamendoUrl("https://notjamendo.com/file.mp3")).toBe(false);
    expect(isAllowedJamendoUrl("file:///etc/passwd")).toBe(false);
    expect(isAllowedJamendoUrl("javascript:alert(1)")).toBe(false);
    expect(isAllowedJamendoUrl("")).toBe(false);
  });
});

describe("Creative Commons plain-words parser", () => {
  it("parses CC BY-NC-SA 3.0 into plain-English terms", () => {
    const info = parseCreativeCommonsUrl(
      "http://creativecommons.org/licenses/by-nc-sa/3.0/"
    );
    expect(info.code).toBe("CC BY-NC-SA 3.0");
    expect(info.terms.some((t) => t.includes("Credit the artist"))).toBe(true);
    expect(info.terms.some((t) => t.includes("Non-commercial"))).toBe(true);
    expect(info.terms.some((t) => t.includes("same license"))).toBe(true);
  });

  it("parses CC0 Public Domain", () => {
    const info = parseCreativeCommonsUrl(
      "https://creativecommons.org/publicdomain/zero/1.0/"
    );
    expect(info.code).toBe("CC0 Public Domain");
    expect(info.summary).toContain("no attribution required");
  });
});
