import type {
  AppGenerationOptions,
  ArtStylePreset,
  PoseMode,
  TargetUsePreset,
} from "@/lib/types";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  description?: string;
}

export interface PromptTemplate {
  id: string;
  title: string;
  prompt: string;
  targetUsePreset: TargetUsePreset;
}

export interface TargetPresetConfig {
  label: string;
  helperText: string;
  promptHints: string[];
  defaults: Pick<
    AppGenerationOptions,
    | "targetUsePreset"
    | "generationMode"
    | "imageInputMode"
    | "referenceImageUrl"
    | "imageEnhancement"
    | "textureEnabled"
    | "enablePbr"
    | "modelType"
    | "topology"
    | "targetPolycount"
    | "autoSize"
    | "poseMode"
    | "removeLighting"
    | "moderation"
    | "artStylePreset"
  >;
}

export const DEFAULT_FORM_VALUES: AppGenerationOptions = {
  generationMode: "text",
  prompt: "",
  texturePrompt: "",
  targetUsePreset: "unity-prop",
  artStylePreset: "stylized",
  imageInputMode: "upload",
  referenceImageUrl: "",
  imageEnhancement: true,
  textureEnabled: true,
  enablePbr: true,
  modelType: "standard",
  topology: "triangle",
  targetPolycount: 30000,
  autoSize: true,
  poseMode: "",
  removeLighting: true,
  moderation: false,
};

export const TARGET_USE_PRESETS: Record<TargetUsePreset, TargetPresetConfig> = {
  "unity-prop": {
    label: "Unity Prop",
    helperText: "Balanced prop defaults for textured in-engine placement.",
    promptHints: ["game ready prop", "clean silhouette", "simple materials"],
    defaults: {
      generationMode: "text",
      targetUsePreset: "unity-prop",
      imageInputMode: "upload",
      referenceImageUrl: "",
      imageEnhancement: true,
      textureEnabled: true,
      enablePbr: true,
      modelType: "standard",
      topology: "triangle",
      targetPolycount: 30000,
      autoSize: true,
      poseMode: "",
      removeLighting: true,
      moderation: false,
      artStylePreset: "stylized",
    },
  },
  "unity-character": {
    label: "Unity Character",
    helperText: "Quad-biased setup for humanoid characters and Mixamo handoff.",
    promptHints: [
      "full body humanoid",
      "front facing",
      "separate arms and legs",
      "game ready character asset",
    ],
    defaults: {
      generationMode: "text",
      targetUsePreset: "unity-character",
      imageInputMode: "upload",
      referenceImageUrl: "",
      imageEnhancement: true,
      textureEnabled: true,
      enablePbr: true,
      modelType: "standard",
      topology: "quad",
      targetPolycount: 60000,
      autoSize: true,
      poseMode: "t-pose",
      removeLighting: true,
      moderation: false,
      artStylePreset: "stylized",
    },
  },
  "stylized-low-poly": {
    label: "Stylized Low Poly",
    helperText: "Low-poly output with strong shape language for quick prototypes.",
    promptHints: ["low poly", "stylized", "simple materials", "game ready"],
    defaults: {
      generationMode: "text",
      targetUsePreset: "stylized-low-poly",
      imageInputMode: "upload",
      referenceImageUrl: "",
      imageEnhancement: true,
      textureEnabled: true,
      enablePbr: true,
      modelType: "lowpoly",
      topology: "triangle",
      targetPolycount: 12000,
      autoSize: true,
      poseMode: "",
      removeLighting: true,
      moderation: false,
      artStylePreset: "stylized",
    },
  },
  "prototype-asset": {
    label: "Prototype Asset",
    helperText: "Faster preview-first defaults for blocking out gameplay.",
    promptHints: ["prototype asset", "clean silhouette", "readable shape"],
    defaults: {
      generationMode: "text",
      targetUsePreset: "prototype-asset",
      imageInputMode: "upload",
      referenceImageUrl: "",
      imageEnhancement: true,
      textureEnabled: false,
      enablePbr: false,
      modelType: "lowpoly",
      topology: "triangle",
      targetPolycount: 8000,
      autoSize: true,
      poseMode: "",
      removeLighting: true,
      moderation: false,
      artStylePreset: "none",
    },
  },
};

export const TARGET_USE_OPTIONS: SelectOption<TargetUsePreset>[] = Object.entries(
  TARGET_USE_PRESETS,
).map(([value, config]) => ({
  value: value as TargetUsePreset,
  label: config.label,
  description: config.helperText,
}));

export const ART_STYLE_PROMPT_HINTS: Record<
  ArtStylePreset,
  { label: string; promptHint: string }
> = {
  none: {
    label: "Neutral",
    promptHint: "",
  },
  stylized: {
    label: "Stylized",
    promptHint: "stylized game asset",
  },
  realistic: {
    label: "Realistic",
    promptHint: "grounded realistic material response",
  },
  sculpted: {
    label: "Sculpted",
    promptHint: "hand-sculpted forms with strong volumes",
  },
  "hand-painted": {
    label: "Hand-Painted",
    promptHint: "hand-painted surface treatment",
  },
};

export const ART_STYLE_OPTIONS: SelectOption<ArtStylePreset>[] = Object.entries(
  ART_STYLE_PROMPT_HINTS,
).map(([value, config]) => ({
  value: value as ArtStylePreset,
  label: config.label,
}));

export const TOPOLOGY_OPTIONS: SelectOption<AppGenerationOptions["topology"]>[] = [
  {
    value: "triangle",
    label: "Triangle",
    description: "Safer default for props and general game assets.",
  },
  {
    value: "quad",
    label: "Quad",
    description: "Better fit for character cleanup and deformation workflows.",
  },
];

export const MODEL_TYPE_OPTIONS: SelectOption<AppGenerationOptions["modelType"]>[] = [
  {
    value: "standard",
    label: "Standard",
    description: "Higher-detail generation with remeshing controls enabled.",
  },
  {
    value: "lowpoly",
    label: "Low Poly",
    description: "Optimized low-poly output. Meshy ignores topology/polycount tuning.",
  },
];

export const POSE_OPTIONS: SelectOption<PoseMode>[] = [
  {
    value: "",
    label: "No pose lock",
  },
  {
    value: "a-pose",
    label: "A-pose",
  },
  {
    value: "t-pose",
    label: "T-pose",
  },
];

export const GENERATION_MODE_OPTIONS: SelectOption<AppGenerationOptions["generationMode"]>[] = [
  {
    value: "text",
    label: "Text to 3D",
    description: "Prompt-first workflow with preview and optional manual refine.",
  },
  {
    value: "image",
    label: "Image to 3D",
    description: "Reference-image workflow with one Meshy task and optional textures.",
  },
];

export const IMAGE_INPUT_MODE_OPTIONS: SelectOption<AppGenerationOptions["imageInputMode"]>[] = [
  {
    value: "upload",
    label: "Upload image",
  },
  {
    value: "url",
    label: "Public image URL",
  },
];

export const UNITY_PROMPT_HELPERS = [
  "low poly",
  "game ready",
  "clean silhouette",
  "simple materials",
  "stylized",
  "humanoid T-pose",
  "suitable for Mixamo",
] as const;

export const PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: "treasure-chest",
    title: "Stylized Treasure Chest",
    prompt:
      "stylized low poly treasure chest, game ready, clean topology, simple materials, Unity prop",
    targetUsePreset: "unity-prop",
  },
  {
    id: "humanoid-adventurer",
    title: "Humanoid Adventurer",
    prompt:
      "stylized humanoid adventurer, low poly, full body, front facing, T-pose, game ready, suitable for Mixamo, simple materials",
    targetUsePreset: "unity-character",
  },
  {
    id: "forest-statue",
    title: "Spooky Forest Statue",
    prompt:
      "spooky forest statue, stylized, low poly, game ready, baked texture look, Unity environment prop",
    targetUsePreset: "stylized-low-poly",
  },
];
