import { NextResponse } from "next/server";

import { AppError, toApiError } from "@/lib/errors";

function isPrivateHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase();

  if (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized.endsWith(".local")
  ) {
    return true;
  }

  if (normalized.startsWith("10.") || normalized.startsWith("192.168.")) {
    return true;
  }

  const match = normalized.match(/^172\.(\d{1,3})\./);
  if (match) {
    const octet = Number(match[1]);
    return octet >= 16 && octet <= 31;
  }

  return false;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const assetUrl = searchParams.get("url")?.trim();

    if (!assetUrl) {
      throw new AppError(400, "MISSING_ASSET_URL", "Asset URL is required.");
    }

    let target: URL;

    try {
      target = new URL(assetUrl);
    } catch {
      throw new AppError(400, "INVALID_ASSET_URL", "Asset URL must be a valid URL.");
    }

    if (target.protocol !== "https:" && target.protocol !== "http:") {
      throw new AppError(
        400,
        "INVALID_ASSET_PROTOCOL",
        "Asset URL must use http or https.",
      );
    }

    if (isPrivateHostname(target.hostname)) {
      throw new AppError(
        400,
        "BLOCKED_ASSET_HOST",
        "Local or private-network asset hosts are not allowed.",
      );
    }

    const upstream = await fetch(target, {
      cache: "no-store",
    });

    if (!upstream.ok || !upstream.body) {
      throw new AppError(
        upstream.status || 502,
        "ASSET_FETCH_FAILED",
        "Failed to fetch the remote asset for preview.",
      );
    }

    const headers = new Headers();
    const passthroughHeaders = [
      "content-type",
      "content-length",
      "content-disposition",
      "accept-ranges",
      "etag",
      "last-modified",
    ];

    for (const header of passthroughHeaders) {
      const value = upstream.headers.get(header);
      if (value) {
        headers.set(header, value);
      }
    }

    headers.set("Cache-Control", "no-store");

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch (error) {
    const normalized = toApiError(error);

    return NextResponse.json(
      { error: normalized.payload },
      {
        status: normalized.status,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
