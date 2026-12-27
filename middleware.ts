import { NextResponse, type NextRequest } from "next/server";

/**
 * llama-base has no login: whoever can reach it can run SQL. Binding to
 * 127.0.0.1 keeps other machines out, but not the other websites open in the
 * same browser, which can send requests to localhost. So the API only answers
 * its own page.
 *
 * ALLOWED_HOSTS (optional, comma separated, e.g. "127.0.0.1:3939") also refuses
 * every other host name, which stops a site that points its own name at
 * 127.0.0.1.
 */
export function middleware(req: NextRequest) {
  const host = req.headers.get("host") ?? "";
  const allowed = (process.env.ALLOWED_HOSTS ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);
  if (allowed.length && !allowed.includes(host)) return refuse();

  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return refuse();

  const origin = req.headers.get("origin");
  if (origin && !sameHost(origin, host)) return refuse();

  return NextResponse.next();
}

function sameHost(origin: string, host: string): boolean {
  try {
    return new URL(origin).host === host;
  } catch {
    return false; // "null" and anything malformed
  }
}

function refuse() {
  return NextResponse.json(
    { ok: false, error: "Refused: this request did not come from llama-base." },
    { status: 403 }
  );
}

export const config = { matcher: "/api/:path*" };
