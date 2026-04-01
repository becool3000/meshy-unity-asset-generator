import {
  ART_STYLE_OPTIONS,
  GENERATION_MODE_OPTIONS,
  IMAGE_INPUT_MODE_OPTIONS,
  MODEL_TYPE_OPTIONS,
  POSE_OPTIONS,
  TARGET_USE_OPTIONS,
  TARGET_USE_PRESETS,
  TOPOLOGY_OPTIONS,
} from "@/lib/presets";
import type {
  AppGenerationOptions,
  CreditEstimate,
  GenerationMode,
} from "@/lib/types";

interface GenerationFormProps {
  accountBalance: number | null;
  balanceError: string | null;
  nextRequestEstimate: CreditEstimate;
  uploadedImageDataUrl: string | null;
  uploadedImageName: string | null;
  values: AppGenerationOptions;
  isSubmitting: boolean;
  onApplyTargetPreset: (preset: AppGenerationOptions["targetUsePreset"]) => void;
  onFieldChange: <K extends keyof AppGenerationOptions>(
    field: K,
    value: AppGenerationOptions[K],
  ) => void;
  onModeChange: (mode: GenerationMode) => void;
  onSetUploadedImage: (file: File | null) => Promise<void>;
  onSubmitGeneration: () => Promise<void>;
}

export function GenerationForm({
  accountBalance,
  balanceError,
  nextRequestEstimate,
  uploadedImageDataUrl,
  uploadedImageName,
  values,
  isSubmitting,
  onApplyTargetPreset,
  onFieldChange,
  onModeChange,
  onSetUploadedImage,
  onSubmitGeneration,
}: GenerationFormProps) {
  const isImageMode = values.generationMode === "image";
  const targetPreset = TARGET_USE_PRESETS[values.targetUsePreset];
  const canSubmit =
    isSubmitting ||
    (isImageMode
      ? values.imageInputMode === "upload"
        ? !uploadedImageDataUrl
        : values.referenceImageUrl.trim().length === 0
      : values.prompt.trim().length === 0);

  return (
    <section className="panel-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Generation</p>
          <h2>Mesh setup</h2>
        </div>
        <p className="section-copy">
          Choose between prompt-first text generation and reference-driven image
          generation while keeping the Meshy API key server-side.
        </p>
      </div>

      <div className="mode-toggle" role="tablist" aria-label="Generation mode">
        {GENERATION_MODE_OPTIONS.map((option) => (
          <button
            key={option.value}
            className={`mode-toggle-button ${values.generationMode === option.value ? "mode-toggle-button-active" : ""}`}
            onClick={() => onModeChange(option.value)}
            role="tab"
            type="button"
          >
            <span>{option.label}</span>
            <small>{option.description}</small>
          </button>
        ))}
      </div>

      <div className="field-grid">
        {isImageMode ? (
          <>
            <div className="field field-span-2">
              <span className="field-label">Reference Image Source</span>
              <div className="segmented-control">
                {IMAGE_INPUT_MODE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    className={`segmented-button ${values.imageInputMode === option.value ? "segmented-button-active" : ""}`}
                    onClick={() =>
                      onFieldChange(
                        "imageInputMode",
                        option.value as AppGenerationOptions["imageInputMode"],
                      )
                    }
                    type="button"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <span className="field-note">
                Meshy accepts a PNG or JPEG as either a public URL or a data URI.
              </span>
            </div>

            {values.imageInputMode === "upload" ? (
              <label className="field field-span-2">
                <span className="field-label">Upload Reference Image</span>
                <input
                  accept="image/png,image/jpeg"
                  className="file-input"
                  onChange={(event) =>
                    void onSetUploadedImage(event.target.files?.[0] ?? null)
                  }
                  type="file"
                />
                <span className="field-note">
                  Local image uploads stay in the browser and are forwarded only
                  to your own local API route. Keep uploads under 4 MB.
                </span>
                {uploadedImageName ? (
                  <span className="field-note">Selected file: {uploadedImageName}</span>
                ) : null}
              </label>
            ) : (
              <label className="field field-span-2">
                <span className="field-label">Public Image URL</span>
                <input
                  className="text-input"
                  placeholder="https://example.com/reference.png"
                  type="url"
                  value={values.referenceImageUrl}
                  onChange={(event) =>
                    onFieldChange("referenceImageUrl", event.target.value)
                  }
                />
                <span className="field-note">
                  Use a publicly reachable JPG or PNG if you do not want to upload
                  a local file.
                </span>
              </label>
            )}

            {uploadedImageDataUrl || values.referenceImageUrl.trim() ? (
              <div className="field field-span-2">
                <span className="field-label">Reference Preview</span>
                <div className="reference-preview-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt="Reference asset preview"
                    className="reference-preview-image"
                    src={uploadedImageDataUrl ?? values.referenceImageUrl}
                  />
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <label className="field field-span-2">
            <span className="field-label">Prompt</span>
            <textarea
              className="text-area"
              rows={5}
              placeholder="Describe the asset you want for your Unity prototype."
              value={values.prompt}
              onChange={(event) => onFieldChange("prompt", event.target.value)}
            />
            <span className="field-note">
              Main generation prompt. Keep it concrete and readable for Meshy.
            </span>
          </label>
        )}

        <label className="field field-span-2">
          <span className="field-label">
            {isImageMode ? "Texture Prompt" : "Texture Prompt"}
          </span>
          <textarea
            className="text-area"
            rows={3}
            placeholder={
              isImageMode
                ? "Optional surface/material direction for the image-to-3D task."
                : "Optional texture direction for the manual refine step."
            }
            value={values.texturePrompt}
            onChange={(event) => onFieldChange("texturePrompt", event.target.value)}
          />
          <span className="field-note">
            {isImageMode
              ? "Used only if textures are enabled. This helps Meshy interpret materials from the reference image."
              : "Used only during refine. Leave blank to texture from the generation prompt alone."}
          </span>
        </label>

        <label className="field">
          <span className="field-label">Target Use</span>
          <select
            className="select"
            value={values.targetUsePreset}
            onChange={(event) =>
              onApplyTargetPreset(
                event.target.value as AppGenerationOptions["targetUsePreset"],
              )
            }
          >
            {TARGET_USE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <span className="field-note">{targetPreset.helperText}</span>
        </label>

        <label className="field">
          <span className="field-label">Art Style Preset</span>
          <select
            className="select"
            value={values.artStylePreset}
            onChange={(event) =>
              onFieldChange(
                "artStylePreset",
                event.target.value as AppGenerationOptions["artStylePreset"],
              )
            }
            disabled={isImageMode}
          >
            {ART_STYLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <span className="field-note">
            {isImageMode
              ? "Image to 3D does not use prompt-based art-style steering in this app."
              : "Applied as prompt wording because Meshy latest deprecates the legacy art_style field."}
          </span>
        </label>

        <label className="field">
          <span className="field-label">Model Type</span>
          <select
            className="select"
            value={values.modelType}
            onChange={(event) =>
              onFieldChange(
                "modelType",
                event.target.value as AppGenerationOptions["modelType"],
              )
            }
          >
            {MODEL_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <span className="field-note">
            {MODEL_TYPE_OPTIONS.find((option) => option.value === values.modelType)
              ?.description ?? ""}
          </span>
        </label>

        <label className="field">
          <span className="field-label">Topology</span>
          <select
            className="select"
            value={values.topology}
            disabled={values.modelType === "lowpoly"}
            onChange={(event) =>
              onFieldChange(
                "topology",
                event.target.value as AppGenerationOptions["topology"],
              )
            }
          >
            {TOPOLOGY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <span className="field-note">
            {values.modelType === "lowpoly"
              ? "Low Poly mode disables custom topology tuning in Meshy."
              : TOPOLOGY_OPTIONS.find((option) => option.value === values.topology)
                  ?.description ?? ""}
          </span>
        </label>

        <label className="field">
          <span className="field-label">Target Polycount</span>
          <input
            className="text-input"
            type="number"
            min={100}
            max={300000}
            step={100}
            disabled={values.modelType === "lowpoly"}
            value={values.targetPolycount}
            onChange={(event) =>
              onFieldChange("targetPolycount", Number(event.target.value))
            }
          />
          <span className="field-note">
            Meshy treats this as a target, not a guaranteed final triangle count.
          </span>
        </label>

        <label className="field">
          <span className="field-label">Pose Lock</span>
          <select
            className="select"
            value={values.poseMode}
            onChange={(event) =>
              onFieldChange(
                "poseMode",
                event.target.value as AppGenerationOptions["poseMode"],
              )
            }
          >
            {POSE_OPTIONS.map((option) => (
              <option key={option.value || "none"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <span className="field-note">
            Use A-pose or T-pose for humanoids headed to Mixamo.
          </span>
        </label>

        <label className="toggle-row field-span-2">
          <span>
            <strong>Generate textures</strong>
            <small>
              {isImageMode
                ? "Image to 3D handles geometry and textures in one task when this is enabled."
                : "Keep this on if you want a manual refine action after preview succeeds."}
            </small>
          </span>
          <input
            type="checkbox"
            checked={values.textureEnabled}
            onChange={(event) =>
              onFieldChange("textureEnabled", event.target.checked)
            }
          />
        </label>

        <label className="toggle-row">
          <span>
            <strong>PBR texture maps</strong>
            <small>Return metallic, roughness, and normal maps when available.</small>
          </span>
          <input
            type="checkbox"
            checked={values.enablePbr}
            disabled={!values.textureEnabled}
            onChange={(event) => onFieldChange("enablePbr", event.target.checked)}
          />
        </label>

        {isImageMode ? (
          <label className="toggle-row">
            <span>
              <strong>Image enhancement</strong>
              <small>Let Meshy optimize the input image before extracting shape.</small>
            </span>
            <input
              type="checkbox"
              checked={values.imageEnhancement}
              onChange={(event) =>
                onFieldChange("imageEnhancement", event.target.checked)
              }
            />
          </label>
        ) : null}

        <label className="toggle-row">
          <span>
            <strong>Auto size</strong>
            <small>Ask Meshy to estimate a usable real-world height.</small>
          </span>
          <input
            type="checkbox"
            checked={values.autoSize}
            onChange={(event) => onFieldChange("autoSize", event.target.checked)}
          />
        </label>

        <label className="toggle-row">
          <span>
            <strong>Remove baked lighting</strong>
            <small>Cleaner textures under custom Unity lighting setups.</small>
          </span>
          <input
            type="checkbox"
            checked={values.removeLighting}
            disabled={!values.textureEnabled}
            onChange={(event) =>
              onFieldChange("removeLighting", event.target.checked)
            }
          />
        </label>

        <label className="toggle-row">
          <span>
            <strong>Moderation</strong>
            <small>Ask Meshy to screen the prompt or reference image before generation.</small>
          </span>
          <input
            type="checkbox"
            checked={values.moderation}
            onChange={(event) => onFieldChange("moderation", event.target.checked)}
          />
        </label>
      </div>

      <div className="inline-note-grid">
        <div className="inline-note">
          <strong>Negative prompt</strong>
          <p>
            Meshy currently documents <code>negative_prompt</code> as deprecated
            and non-functional, so this app leaves it out instead of exposing a
            misleading control.
          </p>
        </div>
        <div className="inline-note">
          <strong>Unity formats</strong>
          <p>
            This app asks Meshy for GLB and FBX outputs only, so the result panel
            stays focused on Unity-friendly downloads.
          </p>
        </div>
      </div>

      <div className="credit-estimate-card">
        <div>
          <span className="metric-label">Estimated next request cost</span>
          <strong>
            {nextRequestEstimate.credits} credits for {nextRequestEstimate.label}
          </strong>
          <p>{nextRequestEstimate.note}</p>
        </div>
        <div>
          <span className="metric-label">Current balance</span>
          <strong>
            {typeof accountBalance === "number"
              ? `${accountBalance.toLocaleString()} credits`
              : balanceError
                ? "Unavailable"
                : "Loading..."}
          </strong>
        </div>
      </div>

      <button
        className="primary-button"
        disabled={canSubmit}
        onClick={() => void onSubmitGeneration()}
        type="button"
      >
        {isSubmitting
          ? isImageMode
            ? "Starting Image Task..."
            : "Starting Preview..."
          : isImageMode
            ? "Generate from Image"
            : "Generate Preview Task"}
      </button>
    </section>
  );
}
