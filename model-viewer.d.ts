import type { DetailedHTMLProps, HTMLAttributes } from "react";

type ModelViewerElementProps = DetailedHTMLProps<
  HTMLAttributes<HTMLElement>,
  HTMLElement
> & {
  alt?: string;
  fallback?: boolean;
  src?: string;
  poster?: string;
  exposure?: string;
  loading?: "auto" | "eager" | "lazy";
  "camera-controls"?: boolean;
  "environment-image"?: string;
  "interaction-prompt"?: "auto" | "none" | "when-focused";
  "shadow-intensity"?: string;
  "touch-action"?: string;
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": ModelViewerElementProps;
    }
  }
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": ModelViewerElementProps;
    }
  }
}

export {};
