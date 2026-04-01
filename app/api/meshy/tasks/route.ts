import { NextResponse } from "next/server";

import { AppError, toApiError } from "@/lib/errors";
import { createImageTask, createPreviewTask, createRefineTask } from "@/lib/meshy";
import { createTaskSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  try {
    const json = await request.json().catch(() => {
      throw new AppError(400, "INVALID_JSON", "Request body must be valid JSON.");
    });

    const payload = createTaskSchema.parse(json);

    const response =
      payload.stage === "preview"
        ? await createPreviewTask(payload.options)
        : payload.stage === "refine"
          ? await createRefineTask(payload.previewTaskId, payload.options)
          : await createImageTask(payload.imageUrl, payload.options);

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
