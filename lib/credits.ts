import type { AppGenerationOptions, CreditEstimate } from "@/lib/types";

// Based on Meshy API pricing docs for the flows used by this app.
const CREDIT_PRICING = {
  textPreview: 20,
  textRefine: 10,
  imageMeshOnly: 20,
  imageTextured: 30,
} as const;

export function estimatePrimaryRequestCredits(
  options: AppGenerationOptions,
): CreditEstimate {
  if (options.generationMode === "image") {
    return {
      label: options.textureEnabled ? "Image to 3D with textures" : "Image to 3D mesh only",
      credits: options.textureEnabled
        ? CREDIT_PRICING.imageTextured
        : CREDIT_PRICING.imageMeshOnly,
      note: options.textureEnabled
        ? "Single Meshy image task with geometry and texturing."
        : "Single Meshy image task for geometry only.",
    };
  }

  return {
    label: "Text to 3D preview",
    credits: CREDIT_PRICING.textPreview,
    note: "Initial Meshy preview task before optional texturing refine.",
  };
}

export function estimateRefineCredits(
  options: AppGenerationOptions,
): CreditEstimate | null {
  if (options.generationMode !== "text" || !options.textureEnabled) {
    return null;
  }

  return {
    label: "Text to 3D refine",
    credits: CREDIT_PRICING.textRefine,
    note: "Manual Meshy refine pass for textures and material maps.",
  };
}
