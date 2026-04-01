"use client";

import { AccountBalanceBadge } from "@/components/AccountBalanceBadge";
import { GenerationForm } from "@/components/GenerationForm";
import { ModelHistoryPanel } from "@/components/ModelHistoryPanel";
import { PromptHelpers } from "@/components/PromptHelpers";
import { PromptTemplatesPanel } from "@/components/PromptTemplatesPanel";
import { ResultPanel } from "@/components/ResultPanel";
import { TaskStatusCard } from "@/components/TaskStatusCard";
import {
  estimatePrimaryRequestCredits,
  estimateRefineCredits,
} from "@/lib/credits";
import { PROMPT_TEMPLATES, UNITY_PROMPT_HELPERS } from "@/lib/presets";
import { useMeshyWorkflow } from "@/lib/useMeshyWorkflow";

export function MeshyStudio() {
  const workflow = useMeshyWorkflow();
  const isTextMode = workflow.values.generationMode === "text";
  const primaryEstimate = estimatePrimaryRequestCredits(workflow.values);
  const refineEstimate = estimateRefineCredits(workflow.values);
  const selectedTask = workflow.selectedHistoryEntry?.task ?? workflow.task;

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">Meshy.ai + Unity</p>
          <h1>Generate Unity-ready 3D assets from a local, server-secured Meshy workflow.</h1>
          <p className="hero-text">
            Submit a preview task, watch progress, then refine for textured GLB
            and FBX output without ever exposing your Meshy API key to the
            browser.
          </p>
          <AccountBalanceBadge
            balance={workflow.accountBalance}
            error={workflow.balanceError}
            isRefreshing={workflow.isRefreshingBalance}
            onRefresh={() => void workflow.refreshBalance()}
          />
        </div>

        <div className="hero-steps">
          <div>
            <span>1</span>
            <p>Choose text or image generation and set a Unity target preset.</p>
          </div>
          <div>
            <span>2</span>
            <p>Submit the local server route and poll Meshy task progress.</p>
          </div>
          <div>
            <span>3</span>
            <p>Download GLB or FBX for Unity, with manual refine only for text mode.</p>
          </div>
        </div>
      </section>

      <div className="workspace-grid">
        <section className="workspace-panel">
          <ModelHistoryPanel
            history={workflow.history}
            onClearHistory={workflow.clearHistory}
            onSelectHistoryEntry={workflow.selectHistoryEntry}
            selectedHistoryId={workflow.selectedHistoryId}
          />

          <GenerationForm
            accountBalance={workflow.accountBalance}
            balanceError={workflow.balanceError}
            isSubmitting={workflow.isSubmittingPreview}
            nextRequestEstimate={primaryEstimate}
            onApplyTargetPreset={workflow.applyTargetPreset}
            onFieldChange={workflow.updateField}
            onModeChange={workflow.setGenerationMode}
            onSetUploadedImage={workflow.setUploadedImage}
            onSubmitGeneration={workflow.submitGeneration}
            uploadedImageDataUrl={workflow.uploadedImageDataUrl}
            uploadedImageName={workflow.uploadedImageName}
            values={workflow.values}
          />

          {isTextMode ? (
            <PromptHelpers
              disabled={workflow.isSubmittingPreview || workflow.isSubmittingRefine}
              modifiers={UNITY_PROMPT_HELPERS}
              onAppend={workflow.appendPromptModifier}
            />
          ) : (
            <section className="panel-section">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Image Mode</p>
                  <h2>Reference guidance</h2>
                </div>
                <p className="section-copy">
                  Image to 3D uses the uploaded or linked image as the main shape
                  driver, so prompt-helper chips are hidden in this mode.
                </p>
              </div>
              <div className="inline-note">
                <strong>Best image inputs</strong>
                <p>
                  Use a clear front or three-quarter product shot with strong
                  silhouette separation from the background. For characters,
                  full-body reference images work best.
                </p>
              </div>
            </section>
          )}

          {isTextMode ? (
            <PromptTemplatesPanel
              disabled={workflow.isSubmittingPreview || workflow.isSubmittingRefine}
              onUseTemplate={(template) =>
                workflow.applyPromptTemplate(template.prompt, template.targetUsePreset)
              }
              templates={PROMPT_TEMPLATES}
            />
          ) : null}
        </section>

        <section className="workspace-panel workspace-panel-right">
          <TaskStatusCard
            accountBalance={workflow.accountBalance}
            actionError={workflow.actionError}
            balanceDelta={workflow.balanceDelta}
            balanceError={workflow.balanceError}
            canStartRefine={workflow.canStartRefine}
            currentSource={workflow.currentSource}
            currentStage={workflow.currentStage}
            currentTaskId={workflow.currentTaskId}
            isRefreshingBalance={workflow.isRefreshingBalance}
            isPolling={workflow.isPolling}
            isSubmittingRefine={workflow.isSubmittingRefine}
            lastSubmittedPrompt={workflow.lastSubmittedPrompt}
            notes={workflow.notes}
            onStartRefine={workflow.submitRefine}
            refineEstimate={refineEstimate}
            task={workflow.task}
            textureEnabledForRun={workflow.textureEnabledForRun}
          />
          <ResultPanel
            historyEntry={workflow.selectedHistoryEntry}
            task={selectedTask}
          />
        </section>
      </div>
    </main>
  );
}
