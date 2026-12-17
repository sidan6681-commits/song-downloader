import type { LicenseInfo } from "./types";

const TERM_DESCRIPTIONS: Record<string, string> = {
  by: "Credit the artist when you use or share this track",
  nc: "Non-commercial use only (no selling or commercial projects)",
  nd: "No remixes or edits — share only in its original form",
  sa: "If you remix or adapt it, share under the same license",
};

/**
 * Parses a Creative Commons URL (e.g. http://creativecommons.org/licenses/by-nc-sa/3.0/)
 * into a short badge code and plain-English terms.
 */
export function parseCreativeCommonsUrl(rawUrl: string | null | undefined): LicenseInfo {
  const url = (rawUrl ?? "").trim();
  if (!url) {
    return {
      code: "License Info Unavailable",
      url: "",
      summary: "Check Jamendo track page for licensing terms.",
      terms: ["Licensing metadata was not provided for this track."],
    };
  }

  const lower = url.toLowerCase();

  if (lower.includes("publicdomain/zero") || lower.includes("/cc0")) {
    return {
      code: "CC0 Public Domain",
      url,
      summary: "Free for any use — no attribution required.",
      terms: [
        "Use for personal or commercial projects",
        "Remix, edit, and share freely",
        "No credit required",
      ],
    };
  }

  const match = lower.match(/\/licenses\/([a-z-]+)\/([0-9.]+)/);
  if (!match) {
    return {
      code: "Creative Commons",
      url,
      summary: "Licensed under Creative Commons.",
      terms: ["Follow the terms at the linked Creative Commons license URL."],
    };
  }

  const slug = match[1];
  const version = match[2];
  const parts = slug.split("-").filter(Boolean);
  const code = `CC ${parts.map((p) => p.toUpperCase()).join("-")} ${version}`;

  const terms: string[] = [];
  for (const part of parts) {
    if (TERM_DESCRIPTIONS[part]) {
      terms.push(TERM_DESCRIPTIONS[part]);
    }
  }

  if (!parts.includes("nc")) {
    terms.push("Commercial use allowed");
  }
  if (!parts.includes("nd")) {
    terms.push("Remixes and adaptations allowed");
  }

  const summary = terms.slice(0, 2).join(" • ");

  return {
    code,
    url,
    summary,
    terms,
  };
}
