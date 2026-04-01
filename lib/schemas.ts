import { z } from "zod";

export const generationOptionsSchema = z.object({
  generationMode: z.enum(["text", "image"]),
  prompt: z.string().trim().max(600, "Prompt must be 600 characters or fewer."),
  texturePrompt: z.string().trim().max(600, "Texture prompt must be 600 characters or fewer."),
  targetUsePreset: z.enum([
    "unity-prop",
    "unity-character",
    "stylized-low-poly",
    "prototype-asset",
  ]),
  artStylePreset: z.enum(["none", "stylized", "realistic", "sculpted", "hand-painted"]),
  imageInputMode: z.enum(["upload", "url"]),
  referenceImageUrl: z.string().trim(),
  imageEnhancement: z.boolean(),
  textureEnabled: z.boolean(),
  enablePbr: z.boolean(),
  modelType: z.enum(["standard", "lowpoly"]),
  topology: z.enum(["triangle", "quad"]),
  targetPolycount: z
    .number()
    .int("Polycount must be an integer.")
    .min(100, "Polycount must be at least 100.")
    .max(300000, "Polycount must be 300000 or fewer."),
  autoSize: z.boolean(),
  poseMode: z.enum(["", "a-pose", "t-pose"]),
  removeLighting: z.boolean(),
  moderation: z.boolean(),
});

export const createTaskSchema = z.discriminatedUnion("stage", [
  z.object({
    stage: z.literal("preview"),
    options: generationOptionsSchema,
  }),
  z.object({
    stage: z.literal("refine"),
    previewTaskId: z.string().trim().min(1, "Preview task ID is required."),
    options: generationOptionsSchema,
  }),
  z.object({
    stage: z.literal("image"),
    imageUrl: z
      .string()
      .trim()
      .refine(
        (value) => value.startsWith("http://") || value.startsWith("https://") || value.startsWith("data:image/"),
        "Image input must be a public URL or a data URI.",
      ),
    options: generationOptionsSchema,
  }),
]);
