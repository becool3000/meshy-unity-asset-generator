export type GenerationMode = "text" | "image";
export type ImageInputMode = "upload" | "url";
export type TaskStage = "preview" | "refine" | "image";

export type MeshyTaskStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELED";

export type TargetUsePreset =
  | "unity-prop"
  | "unity-character"
  | "stylized-low-poly"
  | "prototype-asset";

export type ArtStylePreset =
  | "none"
  | "stylized"
  | "realistic"
  | "sculpted"
  | "hand-painted";

export type ModelType = "standard" | "lowpoly";
export type Topology = "triangle" | "quad";
export type PoseMode = "" | "a-pose" | "t-pose";
export type PreferredFormat = "glb" | "fbx" | null;

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: string;
}

export interface AppGenerationOptions {
  generationMode: GenerationMode;
  prompt: string;
  texturePrompt: string;
  targetUsePreset: TargetUsePreset;
  artStylePreset: ArtStylePreset;
  imageInputMode: ImageInputMode;
  referenceImageUrl: string;
  imageEnhancement: boolean;
  textureEnabled: boolean;
  enablePbr: boolean;
  modelType: ModelType;
  topology: Topology;
  targetPolycount: number;
  autoSize: boolean;
  poseMode: PoseMode;
  removeLighting: boolean;
  moderation: boolean;
}

export interface CreatePreviewTaskRequest {
  stage: "preview";
  options: AppGenerationOptions;
}

export interface CreateRefineTaskRequest {
  stage: "refine";
  previewTaskId: string;
  options: AppGenerationOptions;
}

export interface CreateImageTaskRequest {
  stage: "image";
  imageUrl: string;
  options: AppGenerationOptions;
}

export type CreateTaskRequest =
  | CreatePreviewTaskRequest
  | CreateRefineTaskRequest
  | CreateImageTaskRequest;

export interface CreateTaskResponse {
  taskId: string;
  stage: TaskStage;
  source: GenerationMode;
  submittedPrompt: string;
  notes: string[];
}

export interface DownloadLink {
  label: string;
  format: string;
  url: string;
  bestForUnity: boolean;
  note: string;
}

export interface TextureFile {
  label: string;
  url: string;
}

export interface TextureFileGroup {
  label: string;
  files: TextureFile[];
}

export interface TaskStatusResponse {
  taskId: string;
  stage: TaskStage;
  source: GenerationMode;
  status: MeshyTaskStatus;
  progress: number;
  prompt: string;
  thumbnailUrl: string | null;
  downloads: DownloadLink[];
  textureFiles: TextureFileGroup[];
  preferredFormat: PreferredFormat;
  canRefine: boolean;
  error: ApiErrorPayload | null;
}

export interface ApiErrorResponse {
  error: ApiErrorPayload;
}

export interface AccountBalanceResponse {
  balance: number;
}

export interface CreditEstimate {
  label: string;
  credits: number;
  note: string;
}

export interface ModelHistoryEntry {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  source: GenerationMode;
  latestTaskId: string;
  latestStage: TaskStage;
  submittedPrompt: string;
  status: MeshyTaskStatus;
  task: TaskStatusResponse | null;
  notes: string[];
  balanceDelta: number | null;
}
