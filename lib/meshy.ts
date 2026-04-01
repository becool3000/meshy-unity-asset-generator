import { AppError } from "@/lib/errors";
import { buildEffectivePrompt } from "@/lib/prompt";
import type {
  AppGenerationOptions,
  AccountBalanceResponse,
  CreateTaskResponse,
  DownloadLink,
  GenerationMode,
  MeshyTaskStatus,
  PreferredFormat,
  TaskStage,
  TaskStatusResponse,
  TextureFileGroup,
} from "@/lib/types";

const MESHY_ENDPOINTS = {
  text: "https://api.meshy.ai/openapi/v2/text-to-3d",
  image: "https://api.meshy.ai/openapi/v1/image-to-3d",
} as const;
const MESHY_BALANCE_URL = "https://api.meshy.ai/openapi/v1/balance";

const UNITY_TARGET_FORMATS = ["glb", "fbx"] as const;

interface MeshyTaskCreateResponse {
  result: string;
}

interface MeshyTextureSet {
  [key: string]: string | undefined;
}

interface MeshyTaskError {
  message?: string;
}

interface MeshyTaskObject {
  id: string;
  type: string;
  status: MeshyTaskStatus;
  progress: number;
  prompt?: string;
  texture_prompt?: string;
  thumbnail_url?: string;
  model_urls?: Record<string, string | undefined>;
  texture_urls?: MeshyTextureSet[];
  task_error?: MeshyTaskError;
}

function getMeshyApiKey(): string {
  const apiKey = process.env.MESHY_API_KEY;

  if (!apiKey) {
    throw new AppError(
      500,
      "MISSING_API_KEY",
      "MESHY_API_KEY is not configured on the server.",
      "Add MESHY_API_KEY to .env.local before running requests.",
    );
  }

  return apiKey;
}

function mapMeshyError(status: number, message: string, details?: string): AppError {
  switch (status) {
    case 400:
      return new AppError(status, "MESHY_BAD_REQUEST", message, details);
    case 401:
      return new AppError(
        status,
        "INVALID_API_KEY",
        "Meshy API authentication failed.",
        details ?? message,
      );
    case 402:
      return new AppError(
        status,
        "INSUFFICIENT_CREDITS",
        "Meshy account does not have enough credits.",
        details ?? message,
      );
    case 404:
      return new AppError(status, "TASK_NOT_FOUND", "Meshy task was not found.", details ?? message);
    case 429:
      return new AppError(
        status,
        "RATE_LIMITED",
        "Meshy rate limit exceeded. Try again shortly.",
        details ?? message,
      );
    default:
      return new AppError(
        status,
        "MESHY_UPSTREAM_ERROR",
        "Meshy returned an unexpected error.",
        details ?? message,
      );
  }
}

async function parseErrorBody(response: Response): Promise<{ message: string; details?: string }> {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const body = (await response.json()) as Record<string, unknown>;
    const message =
      (typeof body.message === "string" && body.message) ||
      (typeof body.error === "string" && body.error) ||
      "Meshy request failed.";
    const details =
      typeof body.detail === "string"
        ? body.detail
        : typeof body.details === "string"
          ? body.details
          : undefined;

    return { message, details };
  }

  const text = await response.text();
  return {
    message: text || "Meshy request failed.",
  };
}

async function meshyRequest<T>(
  source: GenerationMode,
  path: string,
  init: RequestInit,
): Promise<T> {
  const response = await fetch(`${MESHY_ENDPOINTS[source]}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${getMeshyApiKey()}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  if (!response.ok) {
    const { message, details } = await parseErrorBody(response);
    throw mapMeshyError(response.status, message, details);
  }

  return (await response.json()) as T;
}

async function meshyBalanceRequest<T>(): Promise<T> {
  const response = await fetch(MESHY_BALANCE_URL, {
    method: "GET",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${getMeshyApiKey()}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const { message, details } = await parseErrorBody(response);
    throw mapMeshyError(response.status, message, details);
  }

  return (await response.json()) as T;
}

function getTaskStage(type: string, source: GenerationMode): TaskStage {
  if (source === "image") {
    return "image";
  }

  return type.includes("refine") ? "refine" : "preview";
}

function toTitleCase(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function normalizeDownloads(modelUrls?: Record<string, string | undefined>): {
  downloads: DownloadLink[];
  preferredFormat: PreferredFormat;
} {
  const glb = modelUrls?.glb;
  const fbx = modelUrls?.fbx;
  const preferredFormat: PreferredFormat = glb ? "glb" : fbx ? "fbx" : null;

  const downloads: DownloadLink[] = [];

  if (glb) {
    downloads.push({
      label: "GLB",
      format: "glb",
      url: glb,
      bestForUnity: true,
      note: "Usually the easiest Unity import path for preserving textures and materials.",
    });
  }

  if (fbx) {
    downloads.push({
      label: "FBX",
      format: "fbx",
      url: fbx,
      bestForUnity: !glb,
      note: "Useful for some animation and DCC workflows before bringing the asset into Unity.",
    });
  }

  if (modelUrls?.pre_remeshed_glb) {
    downloads.push({
      label: "Pre-Remeshed GLB",
      format: "pre_remeshed_glb",
      url: modelUrls.pre_remeshed_glb,
      bestForUnity: false,
      note: "Rawer Meshy output before remeshing, useful for inspection or custom cleanup.",
    });
  }

  return { downloads, preferredFormat };
}

function normalizeTextureFiles(textureSets?: MeshyTextureSet[]): TextureFileGroup[] {
  if (!textureSets?.length) {
    return [];
  }

  return textureSets.map((textureSet, index) => ({
    label: `Texture Set ${index + 1}`,
    files: Object.entries(textureSet)
      .filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].length > 0)
      .map(([key, url]) => ({
        label: toTitleCase(key),
        url,
      })),
  }));
}

export async function createPreviewTask(options: AppGenerationOptions): Promise<CreateTaskResponse> {
  const { prompt, notes } = buildEffectivePrompt(options);

  const payload = {
    mode: "preview",
    prompt,
    ai_model: "latest",
    model_type: options.modelType,
    topology: options.modelType === "lowpoly" ? undefined : options.topology,
    target_polycount: options.modelType === "lowpoly" ? undefined : options.targetPolycount,
    should_remesh: options.modelType === "lowpoly" ? undefined : true,
    pose_mode: options.poseMode || undefined,
    moderation: options.moderation,
    target_formats: UNITY_TARGET_FORMATS,
    auto_size: options.autoSize,
    origin_at: options.autoSize ? "bottom" : undefined,
  };

  const response = await meshyRequest<MeshyTaskCreateResponse>("text", "", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return {
    taskId: response.result,
    stage: "preview",
    source: "text",
    submittedPrompt: prompt,
    notes: [
      ...notes,
      options.modelType === "lowpoly"
        ? "Low Poly mode is enabled. Meshy will ignore custom topology and target polycount."
        : `Preview will request ${options.topology} topology with a target of ${options.targetPolycount.toLocaleString()} polygons.`,
      options.textureEnabled
        ? "Preview completes first. Start the manual refine step after review to generate textured output."
        : "Textures are off, so the preview task is the final deliverable for this run.",
    ],
  };
}

export async function createRefineTask(
  previewTaskId: string,
  options: AppGenerationOptions,
): Promise<CreateTaskResponse> {
  if (!options.textureEnabled) {
    throw new AppError(
      400,
      "REFINE_DISABLED",
      "Textures are disabled for this run, so refine cannot be started.",
    );
  }

  const { prompt, notes } = buildEffectivePrompt(options);

  const payload = {
    mode: "refine",
    preview_task_id: previewTaskId,
    ai_model: "latest",
    enable_pbr: options.enablePbr,
    texture_prompt: options.texturePrompt.trim() || undefined,
    moderation: options.moderation,
    remove_lighting: options.removeLighting,
    target_formats: UNITY_TARGET_FORMATS,
    auto_size: options.autoSize,
    origin_at: options.autoSize ? "bottom" : undefined,
  };

  const response = await meshyRequest<MeshyTaskCreateResponse>("text", "", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return {
    taskId: response.result,
    stage: "refine",
    source: "text",
    submittedPrompt: prompt,
    notes: [
      ...notes,
      options.texturePrompt.trim()
        ? "Refine will use the texture prompt to guide materials and surface detail."
        : "Refine will texture the preview using the original generation prompt only.",
      options.enablePbr
        ? "PBR map generation is enabled so Meshy can return separate Unity-friendly texture maps when available."
        : "PBR map generation is disabled for a lighter texture pass.",
    ],
  };
}

export async function createImageTask(
  imageUrl: string,
  options: AppGenerationOptions,
): Promise<CreateTaskResponse> {
  const payload = {
    image_url: imageUrl,
    ai_model: "latest",
    model_type: options.modelType,
    topology: options.modelType === "lowpoly" ? undefined : options.topology,
    target_polycount: options.modelType === "lowpoly" ? undefined : options.targetPolycount,
    should_remesh: options.modelType === "lowpoly" ? undefined : true,
    should_texture: options.textureEnabled,
    enable_pbr: options.textureEnabled ? options.enablePbr : undefined,
    pose_mode: options.poseMode || undefined,
    texture_prompt:
      options.textureEnabled && options.texturePrompt.trim()
        ? options.texturePrompt.trim()
        : undefined,
    moderation: options.moderation,
    image_enhancement: options.imageEnhancement,
    remove_lighting: options.textureEnabled ? options.removeLighting : undefined,
    target_formats: UNITY_TARGET_FORMATS,
    auto_size: options.autoSize,
    origin_at: options.autoSize ? "bottom" : undefined,
  };

  const response = await meshyRequest<MeshyTaskCreateResponse>("image", "", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  const sourceDescription = imageUrl.startsWith("data:image/")
    ? "uploaded reference image"
    : "public reference image URL";

  return {
    taskId: response.result,
    stage: "image",
    source: "image",
    submittedPrompt: options.texturePrompt.trim() || "Image-guided Meshy generation",
    notes: [
      `Image to 3D started from a ${sourceDescription}.`,
      options.textureEnabled
        ? "Image to 3D runs mesh generation and texturing in a single Meshy task."
        : "Textures are off, so Meshy will return a mesh-only image-to-3D result.",
      options.imageEnhancement
        ? "Image enhancement is on, so Meshy can optimize the reference image before generation."
        : "Image enhancement is off, so Meshy will preserve the reference image appearance more directly.",
    ],
  };
}

export async function getTaskStatus(
  taskId: string,
  source: GenerationMode,
): Promise<TaskStatusResponse> {
  const task = await meshyRequest<MeshyTaskObject>(source, `/${taskId}`, {
    method: "GET",
  });

  const stage = getTaskStage(task.type, source);
  const { downloads, preferredFormat } = normalizeDownloads(task.model_urls);
  const taskErrorMessage = task.task_error?.message?.trim();

  return {
    taskId: task.id,
    stage,
    source,
    status: task.status,
    progress: task.progress ?? 0,
    prompt: task.prompt ?? task.texture_prompt ?? "",
    thumbnailUrl: task.thumbnail_url ?? null,
    downloads,
    textureFiles: normalizeTextureFiles(task.texture_urls),
    preferredFormat,
    canRefine: source === "text" && stage === "preview" && task.status === "SUCCEEDED",
    error: taskErrorMessage
      ? {
          code: "TASK_ERROR",
          message: taskErrorMessage,
        }
      : null,
  };
}

export async function getAccountBalance(): Promise<AccountBalanceResponse> {
  const response = await meshyBalanceRequest<{ balance: number }>();

  return {
    balance: response.balance,
  };
}
