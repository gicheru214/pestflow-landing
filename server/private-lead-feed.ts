import { createHash } from "node:crypto";
import { promisify } from "node:util";
import { gzip } from "node:zlib";
import type { Request, RequestHandler } from "express";

const compress = promisify(gzip);

/** Authenticate every poll; validators never bypass access checks or data loading. */
export function privateLeadFeed(options: {
  authorize: (request: Request) => boolean;
  load: () => Promise<unknown>;
  errorMessage: string;
}): RequestHandler {
  return async (request, response) => {
    response.setHeader("Access-Control-Allow-Origin", "*");
    response.setHeader("Cache-Control", "no-store");
    if (!options.authorize(request)) {
      response.status(401).json({ error: "Unauthorized" });
      return;
    }
    try {
      const json = JSON.stringify(await options.load());
      // A weak validator describes the JSON independently of transfer encoding.
      const etag = `W/"${createHash("sha256").update(json).digest("base64url")}"`;
      response.setHeader("ETag", etag);
      response.vary("Accept-Encoding");
      const unchanged = request.get("If-None-Match")?.split(",").some((value) => {
        const candidate = value.trim();
        return candidate === "*" || candidate.replace(/^W\//, "") === etag.slice(2);
      });
      if (unchanged) {
        response.status(304).end();
        return;
      }
      let body = Buffer.from(json);
      if (body.length >= 1024 && request.acceptsEncodings("gzip")) {
        const compressed = await compress(body);
        if (compressed.length < body.length) {
          body = compressed;
          response.setHeader("Content-Encoding", "gzip");
        }
      }
      response.setHeader("Content-Type", "application/json; charset=utf-8");
      response.setHeader("Content-Length", body.length);
      response.status(200).end(request.method === "HEAD" ? undefined : body);
    } catch {
      response.removeHeader("ETag");
      response.status(500).json({ error: options.errorMessage });
    }
  };
}
