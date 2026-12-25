import "server-only";
import type { NextRequest } from "next/server";
import type { ZodType } from "zod";
import { currentUser, type CurrentUser } from "./auth";
import { env } from "./env";
import { db } from "./db";
import { hashOf } from "./vault";

/** Errors carry a code the interface translates. Internal details stay on the server. */
export class ApiError extends Error {
  constructor(public status: number, public code: string, public headers?: Record<string, string>) { super(code); }
}
export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function limit(bucket: string, who: string, max: number, seconds: number) {
  const key = hashOf("rate", `${bucket}:${who}`);
  const rows = await db.$queryRaw<{ count: number; wait: number }[]>`
    insert into "RateLimit" as r ("key", "count", "expiresAt")
    values (${key}, 1, (now() at time zone 'utc') + make_interval(secs => ${seconds}::int))
    on conflict ("key") do update set
      "count" = case when r."expiresAt" < now() at time zone 'utc' then 1 else r."count" + 1 end,
      "expiresAt" = case when r."expiresAt" < now() at time zone 'utc' then excluded."expiresAt" else r."expiresAt" end
    returning "count", extract(epoch from "expiresAt" - (now() at time zone 'utc'))::int as "wait"`;
  if (Math.random() < 0.01) await db.rateLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  if (rows[0].count > max) {
    throw new ApiError(429, "too_many", { "Retry-After": String(Math.max(1, rows[0].wait)) });
  }
}

/** The address is only as trustworthy as the proxy in front; per-account limits do not depend on it. */
const address = (req: NextRequest) => req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";

type Options<B, A extends boolean> = {
  auth?: A;
  admin?: boolean;
  body?: ZodType<B>;
  limit?: [bucket: string, max: number, seconds: number];
};
type Input<B, A> = { req: NextRequest; params: Record<string, string>; body: B; user: A extends false ? CurrentUser | null : CurrentUser };
const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function api<B = undefined, A extends boolean = true>(
  options: Options<B, A>,
  handler: (input: Input<B, A>) => Promise<Response>,
) {
  return async (req: NextRequest, context: { params: Promise<Record<string, string>> }): Promise<Response> => {
    try {
      // CSRF: a browser always sends Origin on these methods, and it must be this site.
      if (MUTATING.has(req.method) && req.headers.get("origin") !== new URL(env().APP_URL).origin) throw new ApiError(403, "forbidden");
      const user = await currentUser();
      if (options.auth !== (false as A) && !user) throw new ApiError(401, "signed_out");
      if (options.admin && user?.role !== "ADMIN") throw new ApiError(404, "not_found");
      if (options.limit) await limit(options.limit[0], user?.id ?? address(req), options.limit[1], options.limit[2]);
      let body = undefined as B;
      if (options.body) {
        if (!req.headers.get("content-type")?.startsWith("application/json")) throw new ApiError(415, "bad_request");
        const text = await req.text();
        if (text.length > 64_000) throw new ApiError(413, "too_large");
        let raw: unknown;
        try { raw = JSON.parse(text); } catch { throw new ApiError(400, "bad_request"); }
        const parsed = options.body.safeParse(raw);
        if (!parsed.success) throw new ApiError(422, "invalid");
        body = parsed.data;
      }
      return await handler({ req, params: await context.params, body, user: user as Input<B, A>["user"] });
    } catch (error) {
      if (error instanceof ApiError)
        return Response.json({ error: error.code }, { status: error.status, headers: { "Cache-Control": "no-store", ...error.headers } });
      console.error("request failed", req.method, error instanceof Error ? error.name : "unknown");
      return json({ error: "server" }, 500);
    }
  };
}
export const isId = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
export function idParam(params: Record<string, string>, name = "id") {
  if (!isId(params[name] ?? "")) throw new ApiError(404, "not_found");
  return params[name];
}
