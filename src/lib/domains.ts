const ALLOWED_SUFFIX = ".jamendo.com";
const ALLOWED_EXACT = "jamendo.com";

/**
 * Validates that a URL uses http/https and belongs strictly to jamendo.com or a *.jamendo.com subdomain.
 */
export function isAllowedJamendoUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    return hostname === ALLOWED_EXACT || hostname.endsWith(ALLOWED_SUFFIX);
  } catch {
    return false;
  }
}

export class UpstreamFetchError extends Error {
  status: number;
  code: "INVALID_URL" | "TIMEOUT" | "RATE_LIMIT" | "UPSTREAM_ERROR";

  constructor(
    message: string,
    status: number,
    code: "INVALID_URL" | "TIMEOUT" | "RATE_LIMIT" | "UPSTREAM_ERROR"
  ) {
    super(message);
    this.name = "UpstreamFetchError";
    this.status = status;
    this.code = code;
  }
}

/**
 * Fetches a resource strictly from Jamendo domains, manually checking redirect targets
 * so a redirect can never escape the Jamendo domain allowlist.
 */
export async function fetchFromJamendo(
  rawUrl: string,
  init: RequestInit = {},
  timeoutMs = 15000,
  maxRedirects = 5
): Promise<Response> {
  let currentUrl = rawUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    if (!isAllowedJamendoUrl(currentUrl)) {
      throw new UpstreamFetchError(
        "Blocked request to non-Jamendo domain.",
        400,
        "INVALID_URL"
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await fetch(currentUrl, {
        ...init,
        redirect: "manual",
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof Error && err.name === "AbortError") {
        throw new UpstreamFetchError(
          "Jamendo request timed out. Please try again.",
          504,
          "TIMEOUT"
        );
      }
      throw new UpstreamFetchError(
        "Failed to reach Jamendo servers.",
        502,
        "UPSTREAM_ERROR"
      );
    } finally {
      clearTimeout(timer);
    }

    if (
      response.status >= 300 &&
      response.status < 400 &&
      response.headers.get("location")
    ) {
      const location = response.headers.get("location")!;
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    if (response.status === 429) {
      throw new UpstreamFetchError(
        "Jamendo API rate limit reached. Please wait a moment and try again.",
        429,
        "RATE_LIMIT"
      );
    }

    return response;
  }

  throw new UpstreamFetchError(
    "Too many redirects from Jamendo.",
    502,
    "UPSTREAM_ERROR"
  );
}
