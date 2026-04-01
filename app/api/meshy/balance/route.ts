import { NextResponse } from "next/server";

import { toApiError } from "@/lib/errors";
import { getAccountBalance } from "@/lib/meshy";

export async function GET() {
  try {
    const response = await getAccountBalance();

    return NextResponse.json(response, {
      headers: {
        "Cache-Control": "no-store",
      },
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
