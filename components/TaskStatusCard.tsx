import type {
  CreditEstimate,
  GenerationMode,
  TaskStage,
  TaskStatusResponse,
} from "@/lib/types";

interface TaskStatusCardProps {
  accountBalance: number | null;
  actionError: string | null;
  balanceDelta: number | null;
  balanceError: string | null;
  canStartRefine: boolean;
  currentSource: GenerationMode | null;
  currentStage: TaskStage | null;
  currentTaskId: string | null;
  isRefreshingBalance: boolean;
  isPolling: boolean;
  isSubmittingRefine: boolean;
  lastSubmittedPrompt: string;
  notes: string[];
  onStartRefine: () => Promise<void>;
  refineEstimate: CreditEstimate | null;
  task: TaskStatusResponse | null;
  textureEnabledForRun: boolean;
}

function statusLabel(task: TaskStatusResponse | null, currentStage: TaskStage | null) {
  if (!task && !currentStage) {
    return "Idle";
  }

  if (!task && currentStage) {
    if (currentStage === "preview") {
      return "Preview queued";
    }

    if (currentStage === "refine") {
      return "Refine queued";
    }

    return "Image task queued";
  }

  return task?.status ?? "Idle";
}

export function TaskStatusCard({
  accountBalance,
  actionError,
  balanceDelta,
  balanceError,
  canStartRefine,
  currentSource,
  currentStage,
  currentTaskId,
  isRefreshingBalance,
  isPolling,
  isSubmittingRefine,
  lastSubmittedPrompt,
  notes,
  onStartRefine,
  refineEstimate,
  task,
  textureEnabledForRun,
}: TaskStatusCardProps) {
  const currentStatus = statusLabel(task, currentStage);
  const progress = task?.progress ?? 0;
  const sourceLabel =
    (task?.source ?? currentSource) === "text"
      ? "Text to 3D"
      : (task?.source ?? currentSource) === "image"
        ? "Image to 3D"
        : "Waiting for submission";

  return (
    <section className="panel-section status-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Status</p>
          <h2>Task monitor</h2>
        </div>
        <span
          className={`status-badge status-${currentStatus
            .toLowerCase()
            .replace(/[\s_]+/g, "-")}`}
        >
          {currentStatus}
        </span>
      </div>

      <div className="status-metrics">
        <div>
          <span className="metric-label">Account balance</span>
          <strong>
            {typeof accountBalance === "number"
              ? `${accountBalance.toLocaleString()} credits`
              : balanceError
                ? "Unavailable"
                : "Loading..."}
          </strong>
        </div>
        <div>
          <span className="metric-label">Active stage</span>
          <strong>{task?.stage ?? currentStage ?? "Not started"}</strong>
        </div>
        <div>
          <span className="metric-label">Source</span>
          <strong>{sourceLabel}</strong>
        </div>
        <div>
          <span className="metric-label">Task ID</span>
          <strong className="mono-text">{currentTaskId ?? "Waiting for submission"}</strong>
        </div>
        <div>
          <span className="metric-label">Progress</span>
          <strong>{progress}%</strong>
        </div>
      </div>

      <div className="progress-track" aria-hidden="true">
        <span className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <p className="section-copy">
        {isPolling
          ? "Polling local status route every 4 seconds."
          : "The browser polls the local status route until the task reaches a terminal state."}
      </p>

      {isRefreshingBalance ? (
        <p className="section-copy">Refreshing balance from Meshy after the latest task update.</p>
      ) : null}

      {lastSubmittedPrompt ? (
        <div className="prompt-preview">
          <span className="metric-label">Submitted prompt</span>
          <p>{lastSubmittedPrompt}</p>
        </div>
      ) : null}

      {notes.length > 0 ? (
        <ul className="note-list">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : (
        <div className="inline-note">
          <strong>Async workflow</strong>
          <p>Submit preview, poll task status, review the mesh, then launch refine if textures are enabled.</p>
        </div>
      )}

      {balanceDelta !== null ? (
        <div className="inline-note">
          <strong>Balance delta</strong>
          <p>
            {balanceDelta === 0
              ? "No balance change detected after the latest task completed."
              : `${balanceDelta > 0 ? "+" : ""}${balanceDelta} credits compared with the balance captured before this run.`}
          </p>
        </div>
      ) : null}

      {textureEnabledForRun ? (
        currentSource === "text" ? (
          <button
            className="secondary-button"
            disabled={!canStartRefine || isSubmittingRefine}
            onClick={() => void onStartRefine()}
            type="button"
          >
            {isSubmittingRefine
              ? "Starting Refine..."
              : refineEstimate
                ? `Generate Textured Result (${refineEstimate.credits} credits)`
                : "Generate Textured Result"}
          </button>
        ) : (
          <div className="inline-note">
            <strong>Single-step image workflow</strong>
            <p>
              Image to 3D handles mesh generation and optional texturing inside
              the same Meshy task, so there is no separate refine action.
            </p>
          </div>
        )
      ) : (
        <div className="inline-note">
          <strong>Mesh-only run</strong>
          <p>
            Textures were disabled for this submission, so the current task is
            the final asset output.
          </p>
        </div>
      )}

      {actionError ? (
        <div className="error-banner" role="alert">
          {actionError}
        </div>
      ) : null}
    </section>
  );
}
