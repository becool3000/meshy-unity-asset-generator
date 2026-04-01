"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";

interface InteractiveModelPreviewProps {
  modelUrl: string;
  posterUrl: string | null;
}

export function InteractiveModelPreview({
  modelUrl,
  posterUrl,
}: InteractiveModelPreviewProps) {
  const [viewerReady, setViewerReady] = useState(false);
  const [viewerError, setViewerError] = useState<string | null>(null);
  const proxiedModelUrl = useMemo(
    () => `/api/meshy/assets?url=${encodeURIComponent(modelUrl)}`,
    [modelUrl],
  );

  useEffect(() => {
    let cancelled = false;

    void import("@google/model-viewer")
      .then(() => {
        if (!cancelled) {
          setViewerReady(true);
          setViewerError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setViewerError(
            "Interactive preview could not load. You can still use the download links below.",
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="model-preview-shell">
      <div className="model-preview-toolbar">
        <div>
          <span className="metric-label">Live 3D preview</span>
          <strong>Drag to rotate. Use the mouse wheel to zoom.</strong>
        </div>
        <a className="ghost-link" href={modelUrl} rel="noreferrer" target="_blank">
          Open GLB
        </a>
      </div>

      {viewerError ? (
        <div className="empty-state compact">
          <p>{viewerError}</p>
        </div>
      ) : (
        <div className="model-viewer-frame">
          {viewerReady ? (
            <model-viewer
              alt="Interactive 3D preview"
              camera-controls
              className="model-viewer"
              environment-image="neutral"
              fallback
              exposure="1"
              key={proxiedModelUrl}
              interaction-prompt="none"
              loading="eager"
              onError={() =>
                setViewerError(
                  "The live 3D preview could not load this GLB. The direct download link still works.",
                )
              }
              poster={posterUrl ?? undefined}
              shadow-intensity="0.9"
              src={proxiedModelUrl}
              touch-action="pan-y"
            />
          ) : posterUrl ? (
            <Image
              alt="Meshy task preview"
              className="preview-image"
              height={720}
              src={posterUrl}
              unoptimized
              width={1280}
            />
          ) : (
            <div className="empty-state compact">
              <p>Loading the interactive 3D preview.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
