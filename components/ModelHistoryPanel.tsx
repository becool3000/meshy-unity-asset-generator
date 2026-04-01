import type { ModelHistoryEntry } from "@/lib/types";

interface ModelHistoryPanelProps {
  history: ModelHistoryEntry[];
  selectedHistoryId: string | null;
  onClearHistory: () => void;
  onSelectHistoryEntry: (entryId: string) => void;
}

function formatHistoryTime(value: string): string {
  return new Date(value).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function countTextureFiles(entry: ModelHistoryEntry): number {
  return (
    entry.task?.textureFiles.reduce((count, group) => count + group.files.length, 0) ?? 0
  );
}

export function ModelHistoryPanel({
  history,
  selectedHistoryId,
  onClearHistory,
  onSelectHistoryEntry,
}: ModelHistoryPanelProps) {
  return (
    <section className="panel-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Library</p>
          <h2>Generated models</h2>
        </div>
        <button
          className="ghost-button"
          disabled={history.length === 0}
          onClick={onClearHistory}
          type="button"
        >
          Clear
        </button>
      </div>

      {history.length === 0 ? (
        <div className="empty-state compact">
          <p>
            Completed and in-progress runs are stored locally here so you can
            reopen each model separately with its download and texture URLs.
          </p>
        </div>
      ) : (
        <div className="history-list">
          {history.map((entry) => (
            <button
              key={entry.id}
              className={`history-item ${selectedHistoryId === entry.id ? "history-item-active" : ""}`}
              onClick={() => onSelectHistoryEntry(entry.id)}
              type="button"
            >
              <div className="history-item-top">
                <strong>{entry.title}</strong>
                <span
                  className={`status-badge status-${entry.status
                    .toLowerCase()
                    .replace(/[\s_]+/g, "-")}`}
                >
                  {entry.status}
                </span>
              </div>
              <p className="history-item-copy">{entry.submittedPrompt || "No prompt saved"}</p>
              <div className="history-item-meta">
                <span>{entry.source === "text" ? "Text to 3D" : "Image to 3D"}</span>
                <span>{formatHistoryTime(entry.updatedAt)}</span>
              </div>
              <div className="history-item-meta">
                <span>{entry.task?.downloads.length ?? 0} model links</span>
                <span>{countTextureFiles(entry)} texture files</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
