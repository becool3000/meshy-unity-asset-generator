import { NextResponse } from "next/server";

import { AppError, toApiError } from "@/lib/errors";
import { getTaskStatus } from "@/lib/meshy";

export async function GET(
  request: Request,
  context: { params: Promise<{ taskId: string }> },
) {
  try {
    const { taskId } = await context.params;
    const { searchParams } = new URL(request.url);
    const source = searchParams.get("source");

    if (source !== "text" && source !== "image") {
      throw new AppError(
        400,
        "INVALID_SOURCE",
        "Task source must be `text` or `image`.",
      );
    }

    const response = await getTaskStatus(taskId, source);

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
