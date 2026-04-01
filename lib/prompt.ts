import { AppError } from "@/lib/errors";
import {
  ART_STYLE_PROMPT_HINTS,
  TARGET_USE_PRESETS,
} from "@/lib/presets";
import type { AppGenerationOptions } from "@/lib/types";

function uniquePromptParts(parts: string[]): string[] {
  const seen = new Set<string>();

  return parts.filter((part) => {
    const normalized = part.trim().toLowerCase();
    if (!normalized || seen.has(normalized)) {
      return false;
    }

    seen.add(normalized);
    return true;
  });
}

export function buildEffectivePrompt(options: AppGenerationOptions): {
  prompt: string;
  notes: string[];
} {
  const targetPreset = TARGET_USE_PRESETS[options.targetUsePreset];
  const artStyle = ART_STYLE_PROMPT_HINTS[options.artStylePreset];

  const appendedParts = uniquePromptParts([
    ...targetPreset.promptHints,
    artStyle.promptHint,
  ]);

  const prompt = [options.prompt.trim(), ...appendedParts]
    .filter(Boolean)
    .join(", ")
    .trim();

  if (!prompt) {
    throw new AppError(400, "PROMPT_REQUIRED", "Prompt is required.");
  }

  if (prompt.length > 600) {
    throw new AppError(
      400,
      "PROMPT_TOO_LONG",
      "Prompt exceeds Meshy's 600 character limit after applying preset helpers.",
      "Shorten the prompt or remove some style/preset modifiers.",
    );
  }

  const notes = [
    `Target preset: ${targetPreset.label}.`,
    artStyle.promptHint
      ? `Art style preset is applied as prompt wording because Meshy latest deprecates the legacy art_style field.`
      : "No extra art style wording was applied.",
  ];

  return {
    prompt,
    notes,
  };
}
