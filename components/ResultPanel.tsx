"use client";

import Image from "next/image";
import { useState } from "react";

import { InteractiveModelPreview } from "@/components/InteractiveModelPreview";
import type { ModelHistoryEntry, TaskStatusResponse } from "@/lib/types";

interface ResultPanelProps {
  historyEntry: ModelHistoryEntry | null;
  task: TaskStatusResponse | null;
}

function EmptyResultState() {
  return (
    <div className="empty-state">
      <h3>No Meshy result yet</h3>
      <p>
        Preview images, model downloads, texture files, and Unity workflow notes
        show up here after the task starts returning data.
      </p>
    </div>
  );
}

function CopyableUrl({
  label,
  url,
  withDownloadActions = false,
}: {
  label: string;
  url: string;
  withDownloadActions?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div className="copyable-row">
      <div>
        <span className="metric-label">{label}</span>
        <input className="url-input" readOnly value={url} />
        {withDownloadActions ? (
          <div className="download-actions">
            <a className="ghost-link" href={url} rel="noreferrer" target="_blank">
              Open link
            </a>
            <a className="ghost-link" download href={url}>
              Download
            </a>
          </div>
        ) : null}
      </div>
      <button className="ghost-button" onClick={() => void handleCopy()} type="button">
        {copied ? "Copied" : "Copy URL"}
      </button>
    </div>
  );
}

export function ResultPanel({ historyEntry, task }: ResultPanelProps) {
  if (!task) {
    return (
      <section className="panel-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Result</p>
            <h2>Unity export panel</h2>
          </div>
          <p className="section-copy">
            GLB is usually easiest for preserving textures in Unity. FBX can be
            better for some animation workflows.
          </p>
        </div>
        <EmptyResultState />
      </section>
    );
  }

  const glbDownload =
    task.downloads.find((download) => download.format.toLowerCase() === "glb") ?? null;

  return (
    <section className="panel-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Result</p>
          <h2>Unity export panel</h2>
        </div>
        <p className="section-copy">
          GLB is usually easiest for preserving textures in Unity. FBX can be
          better for some animation workflows.
        </p>
      </div>

      {historyEntry ? (
        <div className="result-history-summary">
          <div>
            <span className="metric-label">Viewing saved model</span>
            <strong>{historyEntry.title}</strong>
          </div>
          <div>
            <span className="metric-label">Latest task ID</span>
            <strong className="mono-text">{historyEntry.latestTaskId}</strong>
          </div>
        </div>
      ) : null}

      {glbDownload ? (
        <InteractiveModelPreview
          modelUrl={glbDownload.url}
          posterUrl={task.thumbnailUrl}
        />
      ) : task.thumbnailUrl ? (
        <div className="preview-frame">
          <Image
            alt="Meshy task preview"
            className="preview-image"
            height={720}
            src={task.thumbnailUrl}
            unoptimized
            width={1280}
          />
        </div>
      ) : (
        <div className="empty-state compact">
          <p>
            A live preview appears when Meshy returns a GLB. Otherwise the
            preview image shows up here if Meshy provides one.
          </p>
        </div>
      )}

      {task.downloads.length > 0 ? (
        <div className="download-stack">
          <h3>Model downloads</h3>
          {task.downloads.map((download) => (
            <div className="download-row" key={download.url}>
              <div>
                <div className="download-title">
                  <strong>{download.label}</strong>
                  {download.bestForUnity ? (
                    <span className="unity-badge">Best for Unity</span>
                  ) : null}
                </div>
                <p>{download.note}</p>
                <div className="download-actions">
                  <a className="ghost-link" href={download.url} rel="noreferrer" target="_blank">
                    Open link
                  </a>
                  <a className="ghost-link" download href={download.url}>
                    Download
                  </a>
                </div>
              </div>
              <CopyableUrl label={`${download.label} URL`} url={download.url} />
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state compact">
          <p>Download links appear once Meshy finishes preparing the requested formats.</p>
        </div>
      )}

      {task.textureFiles.length > 0 ? (
        <div className="texture-stack">
          <h3>Texture files</h3>
          {task.textureFiles.map((group) => (
            <div className="texture-group" key={group.label}>
              <strong>{group.label}</strong>
              {group.files.map((file) => (
                <CopyableUrl
                  key={file.url}
                  label={file.label}
                  url={file.url}
                  withDownloadActions
                />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state compact">
          <p>Separate texture URLs show up here if Meshy returns individual maps.</p>
        </div>
      )}

      <div className="checklist-block">
        <h3>Unity checklist</h3>
        <ul className="note-list">
          <li>Import the asset into Unity.</li>
          <li>Verify scale after import.</li>
          <li>Reassign materials if needed.</li>
          <li>Use Mixamo for humanoid rigging if needed.</li>
        </ul>
      </div>
    </section>
  );
}
