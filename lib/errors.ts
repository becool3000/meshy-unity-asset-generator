import { ZodError } from "zod";

import type { ApiErrorPayload } from "@/lib/types";

export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function toApiError(error: unknown): { status: number; payload: ApiErrorPayload } {
  if (error instanceof AppError) {
    return {
      status: error.status,
      payload: {
        code: error.code,
        message: error.message,
        details: error.details,
      },
    };
  }

  if (error instanceof ZodError) {
    return {
      status: 400,
      payload: {
        code: "INVALID_REQUEST",
        message: "Request payload validation failed.",
        details: error.issues.map((issue) => issue.message).join(" "),
      },
    };
  }

  if (error instanceof Error) {
    return {
      status: 500,
      payload: {
        code: "INTERNAL_ERROR",
        message: error.message,
      },
    };
  }

  return {
    status: 500,
    payload: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred.",
    },
  };
}
