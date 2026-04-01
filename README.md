# Meshy Unity Asset Generator

Small local-first `Next.js` app for generating Meshy.ai 3D assets, polling task status, and downloading Unity-friendly outputs without exposing your Meshy API key in the browser.

## Features

- Prompt-driven Meshy text-to-3D workflow
- Reference-image Meshy image-to-3D workflow with upload or public image URL
- Local API routes that keep `MESHY_API_KEY` server-side
- Preview-first async flow with manual refine for textures
- Single-step image-to-3D flow with optional textures
- Account balance badge backed by Meshy balance API
- Estimated credit cost per request plus post-run balance refresh
- Local model history panel so you can reopen generated runs with their download and texture URLs
- Unity-focused output handling with GLB and FBX links
- Live 3D GLB preview with drag-to-rotate and mouse-wheel zoom
- Prompt helpers and prompt templates for common Unity asset scenarios
- Result panel with preview image, download links, copyable URLs, texture map URLs, and Unity checklist

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- App Router
- Plain CSS
- Zod for request validation

## Project Structure

```text
app/
  api/meshy/tasks/          Local Meshy API routes
  layout.tsx
  page.tsx
components/                 Reusable UI pieces
lib/                        Shared types, presets, prompt helpers, Meshy client, client workflow hook
.env.example
README.md
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a local env file:

```bash
Copy-Item .env.example .env.local
```

3. Add your Meshy key to `.env.local`:

```bash
MESHY_API_KEY=your_key_here
```

4. Keep `.env.local` local only. It is ignored by Git and should never be committed.

5. Run the app locally:

```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000)

## Available Scripts

- `npm run dev` starts the local dev server
- `npm run build` creates a production build
- `npm run start` runs the production build locally
- `npm run lint` runs ESLint
- `npm run typecheck` runs `tsc --noEmit`

## How The Async Workflow Works

### Text to 3D

1. The browser submits a preview request to `POST /api/meshy/tasks`.
2. The server route calls Meshy `POST /openapi/v2/text-to-3d` with `mode: "preview"`.
3. The UI receives a task ID and polls `GET /api/meshy/tasks/[taskId]?source=text` every 4 seconds.
4. When the preview succeeds:
   - If textures are off, the preview task is the final result.
   - If textures are on, the UI exposes a manual **Generate Textured Result** action.
5. Clicking refine sends another `POST /api/meshy/tasks` request with `stage: "refine"` and the preview task ID.
6. The browser keeps polling until the refine task reaches a terminal state.

### Image to 3D

1. The browser uploads a PNG or JPEG locally or provides a public image URL.
2. The browser sends `POST /api/meshy/tasks` with `stage: "image"` and the reference image as either a data URI or public URL.
3. The server route calls Meshy `POST /openapi/v1/image-to-3d`.
4. The UI polls `GET /api/meshy/tasks/[taskId]?source=image` every 4 seconds.
5. Image to 3D completes as a single Meshy task, with textures included only when `Generate textures` is enabled.

The app persists the latest task ID, stage, and form values in `localStorage` so refreshing the page can resume the current polling session.

## Local Model History

- Every generation run is stored locally in `localStorage` as a model history entry.
- Text preview and refine stay grouped as one model record so the latest task and export set remain together.
- Selecting an entry in the **Generated models** panel reopens that run in the export panel, including texture URLs.
- History is local to the browser profile on the current machine. There is no shared backend database.

## Credits And Balance

- The app shows a live **account balance badge** using Meshy `GET /openapi/v1/balance`.
- It shows **estimated credit cost per request** based on Meshy’s documented fixed pricing for the flows used here.
- After a task reaches a terminal state, the app automatically refreshes balance and shows an optional **balance delta** compared with the pre-run snapshot.
- Meshy exposes **credits**, not token accounting, so the UI is intentionally phrased in credits rather than tokens.

## GitHub / Security

- You can publish this repo publicly without exposing your Meshy key as long as you keep the real key in `.env.local`.
- Do not commit `.env.local`, `.env`, or any other local env file that contains real secrets.
- Commit `.env.example` only. Each user should copy it to `.env.local` and add their own `MESHY_API_KEY`.
- The browser never receives the Meshy key directly. All Meshy calls go through local Next.js API routes, and the server reads `process.env.MESHY_API_KEY`.
- If you ever committed or shared a real Meshy key anywhere else, rotate it immediately before publishing the repo.
- Before pushing to GitHub, run `git status --ignored` and confirm `.env.local` appears as ignored, not staged.

Recommended publish flow:

```bash
git init
git add .
git commit -m "Initial commit"
```

After that, create a GitHub repository and push this folder normally. There is no need to maintain a second cloned copy just to hide the API key.

## Meshy API Notes

- The app defaults to Meshy `latest` / Meshy 6.
- It requests only `glb` and `fbx` output formats to keep the result panel focused on Unity workflows.
- Image to 3D uses Meshy `POST /openapi/v1/image-to-3d` and accepts either a public image URL or a base64 data URI created from a local upload.
- `negative_prompt` is intentionally not exposed because Meshy documents it as deprecated and non-functional.
- The art-style preset in the UI is applied as extra prompt wording instead of using Meshy’s deprecated `art_style` field.

## Export Format Guidance

- **GLB** is usually the best first choice for Unity when you want the model and textures to stay together with minimal manual cleanup.
- **FBX** can be useful when you need a DCC-friendly step or certain animation workflows.
- If Meshy returns separate texture files, the app shows them individually so you can wire them into Unity materials if automatic import does not pick everything up.

## Using Humanoid Models With Mixamo

- Use the `Unity Character` preset when you want a better base for character work.
- Add or keep prompt language like `full body humanoid`, `front facing`, `separate arms and legs`, and `T-pose` or `A-pose`.
- After downloading the model, upload it to Mixamo for auto-rigging if you need a humanoid skeleton.
- Reimport the rigged result into Unity and retarget animations there as needed.

## Common Troubleshooting

### Missing textures or materials in Unity

- Try the GLB output first. It usually preserves texture relationships more cleanly.
- If Unity imports the geometry but not all materials, use the texture URLs shown in the result panel and reassign them manually.
- If you are using URP or HDRP, confirm the imported material shader matches your render pipeline.

### Meshy task fails immediately

- Confirm `MESHY_API_KEY` is set in `.env.local`.
- Make sure the key is valid and has available credits.
- Shorten or simplify the prompt if Meshy rejects it.

### Refine is unavailable

- Refine only appears after a preview task succeeds.
- If textures were disabled for the run, the preview task is treated as the final deliverable.
- Image to 3D does not have a separate refine step in this app because Meshy handles that workflow in one task.

### Image to 3D upload fails

- Keep local uploads at 4 MB or under for this local app.
- Use PNG or JPEG only.
- If a public URL is used, make sure Meshy can fetch it directly without authentication.

### Character does not rig well in Mixamo

- Regenerate with a clearer humanoid prompt.
- Use front-facing full-body wording.
- Ask for separate legs and separate arms.
- Prefer T-pose or A-pose.

## Local API Routes

### `POST /api/meshy/tasks`

Creates either a preview task or a refine task.

Preview payload:

```json
{
  "stage": "preview",
  "options": {
    "prompt": "stylized low poly treasure chest",
    "texturePrompt": "",
    "targetUsePreset": "unity-prop",
    "artStylePreset": "stylized",
    "textureEnabled": true,
    "enablePbr": true,
    "modelType": "standard",
    "topology": "triangle",
    "targetPolycount": 30000,
    "autoSize": true,
    "poseMode": "",
    "removeLighting": true,
    "moderation": false
  }
}
```

Refine payload:

```json
{
  "stage": "refine",
  "previewTaskId": "your-preview-task-id",
  "options": {
    "prompt": "stylized low poly treasure chest",
    "texturePrompt": "painted wood with brass trim",
    "targetUsePreset": "unity-prop",
    "artStylePreset": "stylized",
    "textureEnabled": true,
    "enablePbr": true,
    "modelType": "standard",
    "topology": "triangle",
    "targetPolycount": 30000,
    "autoSize": true,
    "poseMode": "",
    "removeLighting": true,
    "moderation": false
  }
}
```

### `GET /api/meshy/tasks/[taskId]`

Returns normalized task status data for the client:

- task status and progress
- preview thumbnail URL
- GLB / FBX download URLs
- separate texture file URLs when returned
- preferred Unity format badge info
- refine availability for preview tasks
- normalized error payload when Meshy reports task errors
- `source=text|image` query parameter to select the correct Meshy endpoint for polling

### `GET /api/meshy/balance`

Returns the current Meshy credit balance from the server side so the browser never sees the API key.

## Unity Workflow

1. Generate asset.
2. Download GLB or FBX.
3. Import into Unity.
4. Check textures and materials.
5. For humanoid characters, upload to Mixamo if rigging is needed.
6. Reimport the rigged asset into Unity.

## Verification

After setup, run:

```bash
npm run lint
npm run typecheck
npm run build
```

Then test these flows manually:

- Preview-only run with textures off
- Preview + refine run with textures on
- GLB and FBX download links
- Texture URL list when Meshy returns separate maps
- Missing API key and invalid key error handling
