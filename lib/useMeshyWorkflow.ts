"use client";

import { startTransition, useEffect, useEffectEvent, useMemo, useState } from "react";

import { DEFAULT_FORM_VALUES, TARGET_USE_PRESETS } from "@/lib/presets";
import type {
  AccountBalanceResponse,
  ApiErrorPayload,
  AppGenerationOptions,
  CreateTaskResponse,
  GenerationMode,
  MeshyTaskStatus,
  ModelHistoryEntry,
  TaskStage,
  TaskStatusResponse,
} from "@/lib/types";

const POLL_INTERVAL_MS = 4000;
const STORAGE_KEY = "meshy-unity-generator.v3";
const HISTORY_STORAGE_KEY = "meshy-unity-generator.history.v1";
const TERMINAL_STATUSES = new Set<MeshyTaskStatus>(["SUCCEEDED", "FAILED", "CANCELED"]);
const MAX_UPLOAD_SIZE_BYTES = 4 * 1024 * 1024;

interface PersistedWorkflowState {
  version: 3;
  values: AppGenerationOptions;
  currentRunId: string | null;
  currentTaskId: string | null;
  currentStage: TaskStage | null;
  currentSource: GenerationMode | null;
  previewTaskId: string | null;
  textureEnabledForRun: boolean;
  lastSubmittedPrompt: string;
  notes: string[];
  selectedHistoryId: string | null;
}

function isApiErrorResponse(value: unknown): value is { error: ApiErrorPayload } {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "object" &&
    value.error !== null
  );
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong while talking to the local Meshy routes.";
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read the selected image file."));
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  });
}

function createRunId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `run-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function sortHistory(entries: ModelHistoryEntry[]): ModelHistoryEntry[] {
  return [...entries].sort(
    (left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt),
  );
}

function buildHistoryTitle(source: GenerationMode, submittedPrompt: string): string {
  const trimmedPrompt = submittedPrompt.trim();

  if (!trimmedPrompt) {
    return source === "image" ? "Image to 3D asset" : "Text to 3D asset";
  }

  return trimmedPrompt.length > 60 ? `${trimmedPrompt.slice(0, 57)}...` : trimmedPrompt;
}

function buildPlaceholderTask(response: CreateTaskResponse): TaskStatusResponse {
  return {
    taskId: response.taskId,
    stage: response.stage,
    source: response.source,
    status: "PENDING",
    progress: 0,
    prompt: response.submittedPrompt,
    thumbnailUrl: null,
    downloads: [],
    textureFiles: [],
    preferredFormat: null,
    canRefine: response.source === "text" && response.stage === "preview",
    error: null,
  };
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const body = (await response.json()) as T | { error: ApiErrorPayload };

  if (!response.ok) {
    if (isApiErrorResponse(body)) {
      throw new Error(
        body.error.details ? `${body.error.message} ${body.error.details}` : body.error.message,
      );
    }

    throw new Error("The local API returned an unexpected error.");
  }

  return body as T;
}

export function useMeshyWorkflow() {
  const [values, setValues] = useState<AppGenerationOptions>(DEFAULT_FORM_VALUES);
  const [task, setTask] = useState<TaskStatusResponse | null>(null);
  const [currentRunId, setCurrentRunId] = useState<string | null>(null);
  const [currentTaskId, setCurrentTaskId] = useState<string | null>(null);
  const [currentSource, setCurrentSource] = useState<GenerationMode | null>(null);
  const [previewTaskId, setPreviewTaskId] = useState<string | null>(null);
  const [currentStage, setCurrentStage] = useState<TaskStage | null>(null);
  const [textureEnabledForRun, setTextureEnabledForRun] = useState<boolean>(
    DEFAULT_FORM_VALUES.textureEnabled,
  );
  const [lastSubmittedPrompt, setLastSubmittedPrompt] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const [history, setHistory] = useState<ModelHistoryEntry[]>([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSubmittingPreview, setIsSubmittingPreview] = useState(false);
  const [isSubmittingRefine, setIsSubmittingRefine] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [accountBalance, setAccountBalance] = useState<number | null>(null);
  const [balanceError, setBalanceError] = useState<string | null>(null);
  const [isRefreshingBalance, setIsRefreshingBalance] = useState(false);
  const [balanceBeforeRun, setBalanceBeforeRun] = useState<number | null>(null);
  const [balanceDelta, setBalanceDelta] = useState<number | null>(null);
  const [completedBalanceRefreshTaskId, setCompletedBalanceRefreshTaskId] = useState<
    string | null
  >(null);
  const [uploadedImageDataUrl, setUploadedImageDataUrl] = useState<string | null>(null);
  const [uploadedImageName, setUploadedImageName] = useState<string | null>(null);
  const taskStatus = task?.status;

  const selectedHistoryEntry = useMemo(
    () => history.find((entry) => entry.id === selectedHistoryId) ?? null,
    [history, selectedHistoryId],
  );

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return;
    }

    try {
      const parsed = JSON.parse(raw) as PersistedWorkflowState;
      if (parsed.version !== 3) {
        return;
      }

      setValues(parsed.values);
      setCurrentRunId(parsed.currentRunId);
      setCurrentTaskId(parsed.currentTaskId);
      setCurrentSource(parsed.currentSource);
      setPreviewTaskId(parsed.previewTaskId);
      setCurrentStage(parsed.currentStage);
      setTextureEnabledForRun(parsed.textureEnabledForRun);
      setLastSubmittedPrompt(parsed.lastSubmittedPrompt);
      setNotes(parsed.notes);
      setSelectedHistoryId(parsed.selectedHistoryId);
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) {
      return;
    }

    try {
      const parsed = JSON.parse(raw) as ModelHistoryEntry[];
      setHistory(sortHistory(parsed));
    } catch {
      window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    const persisted: PersistedWorkflowState = {
      version: 3,
      values,
      currentRunId,
      currentTaskId,
      currentSource,
      previewTaskId,
      currentStage,
      textureEnabledForRun,
      lastSubmittedPrompt,
      notes,
      selectedHistoryId,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
  }, [
    currentRunId,
    currentSource,
    currentStage,
    currentTaskId,
    lastSubmittedPrompt,
    notes,
    previewTaskId,
    selectedHistoryId,
    textureEnabledForRun,
    values,
  ]);

  useEffect(() => {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    if (!selectedHistoryId && history.length > 0) {
      setSelectedHistoryId(history[0].id);
      return;
    }

    if (selectedHistoryId && !history.some((entry) => entry.id === selectedHistoryId)) {
      setSelectedHistoryId(history[0]?.id ?? null);
    }
  }, [history, selectedHistoryId]);

  function upsertHistoryEntry(entry: ModelHistoryEntry) {
    setHistory((previous) => sortHistory([entry, ...previous.filter((item) => item.id !== entry.id)]));
  }

  function patchHistoryEntry(
    runId: string,
    updater: (entry: ModelHistoryEntry) => ModelHistoryEntry,
  ) {
    setHistory((previous) =>
      sortHistory(
        previous.map((entry) => (entry.id === runId ? updater(entry) : entry)),
      ),
    );
  }

  async function refreshBalance() {
    setIsRefreshingBalance(true);

    try {
      const response = await requestJson<AccountBalanceResponse>("/api/meshy/balance");

      startTransition(() => {
        setAccountBalance(response.balance);
        setBalanceError(null);
      });

      return response.balance;
    } catch (error) {
      setBalanceError(getErrorMessage(error));
      return null;
    } finally {
      setIsRefreshingBalance(false);
    }
  }

  useEffect(() => {
    void refreshBalance();
  }, []);

  const pollTask = useEffectEvent(async (taskId: string, source: GenerationMode) => {
    setIsPolling(true);

    try {
      const response = await requestJson<TaskStatusResponse>(
        `/api/meshy/tasks/${taskId}?source=${source}`,
      );

      startTransition(() => {
        setTask(response);
        setCurrentStage(response.stage);
        setCurrentSource(response.source);

        if (response.error) {
          setActionError(response.error.message);
        } else if (response.status === "SUCCEEDED") {
          setActionError(null);
        }
      });

      if (currentRunId) {
        patchHistoryEntry(currentRunId, (entry) => ({
          ...entry,
          latestTaskId: response.taskId,
          latestStage: response.stage,
          status: response.status,
          task: response,
          updatedAt: new Date().toISOString(),
        }));
      }
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setIsPolling(false);
    }
  });

  useEffect(() => {
    if (!currentTaskId || !currentSource) {
      return;
    }

    void pollTask(currentTaskId, currentSource);

    if (taskStatus && TERMINAL_STATUSES.has(taskStatus)) {
      return;
    }

    const interval = window.setInterval(() => {
      void pollTask(currentTaskId, currentSource);
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [currentSource, currentTaskId, taskStatus]);

  useEffect(() => {
    if (
      !currentRunId ||
      !currentTaskId ||
      !taskStatus ||
      !TERMINAL_STATUSES.has(taskStatus) ||
      completedBalanceRefreshTaskId === currentTaskId
    ) {
      return;
    }

    void (async () => {
      const refreshedBalance = await refreshBalance();

      startTransition(() => {
        setCompletedBalanceRefreshTaskId(currentTaskId);

        if (typeof refreshedBalance === "number" && typeof balanceBeforeRun === "number") {
          const nextBalanceDelta = refreshedBalance - balanceBeforeRun;
          setBalanceDelta(nextBalanceDelta);

          patchHistoryEntry(currentRunId, (entry) => ({
            ...entry,
            balanceDelta: nextBalanceDelta,
            updatedAt: new Date().toISOString(),
          }));
        } else {
          setBalanceDelta(null);
        }
      });
    })();
  }, [balanceBeforeRun, completedBalanceRefreshTaskId, currentRunId, currentTaskId, taskStatus]);

  function updateField<K extends keyof AppGenerationOptions>(
    field: K,
    value: AppGenerationOptions[K],
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function setGenerationMode(mode: GenerationMode) {
    setValues((previous) => ({
      ...previous,
      generationMode: mode,
      prompt: mode === "image" ? "" : previous.prompt,
    }));

    if (mode === "text") {
      setUploadedImageDataUrl(null);
      setUploadedImageName(null);
    }
  }

  function applyTargetPreset(targetUsePreset: AppGenerationOptions["targetUsePreset"]) {
    setValues((previous) => ({
      ...previous,
      ...TARGET_USE_PRESETS[targetUsePreset].defaults,
      generationMode: previous.generationMode,
      prompt: previous.prompt,
      texturePrompt: previous.texturePrompt,
      imageInputMode: previous.imageInputMode,
      referenceImageUrl: previous.referenceImageUrl,
      imageEnhancement: previous.imageEnhancement,
    }));
  }

  function appendPromptModifier(modifier: string) {
    setValues((previous) => {
      const normalizedPrompt = previous.prompt.toLowerCase();
      if (normalizedPrompt.includes(modifier.toLowerCase())) {
        return previous;
      }

      return {
        ...previous,
        prompt: previous.prompt.trim()
          ? `${previous.prompt.trim()}, ${modifier}`
          : modifier,
      };
    });
  }

  function applyPromptTemplate(
    prompt: string,
    targetUsePreset: AppGenerationOptions["targetUsePreset"],
  ) {
    setValues((previous) => ({
      ...previous,
      ...TARGET_USE_PRESETS[targetUsePreset].defaults,
      generationMode: "text",
      prompt,
      texturePrompt: previous.texturePrompt,
      imageInputMode: previous.imageInputMode,
      referenceImageUrl: previous.referenceImageUrl,
      imageEnhancement: previous.imageEnhancement,
    }));
  }

  async function setUploadedImage(file: File | null) {
    setActionError(null);

    if (!file) {
      setUploadedImageDataUrl(null);
      setUploadedImageName(null);
      return;
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setUploadedImageDataUrl(null);
      setUploadedImageName(null);
      setActionError(
        "Reference image is too large. Keep uploads at 4 MB or under for this local app.",
      );
      return;
    }

    if (!file.type.startsWith("image/")) {
      setUploadedImageDataUrl(null);
      setUploadedImageName(null);
      setActionError("Reference image must be a PNG or JPEG file.");
      return;
    }

    try {
      const dataUrl = await fileToDataUrl(file);
      setUploadedImageDataUrl(dataUrl);
      setUploadedImageName(file.name);
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  }

  async function submitGeneration() {
    setActionError(null);
    setTask(null);
    setNotes([]);
    setBalanceDelta(null);
    setCompletedBalanceRefreshTaskId(null);
    setBalanceBeforeRun(accountBalance);

    if (values.generationMode === "image") {
      setIsSubmittingPreview(true);

      try {
        const imageUrl =
          values.imageInputMode === "upload"
            ? uploadedImageDataUrl
            : values.referenceImageUrl.trim();

        if (!imageUrl) {
          throw new Error(
            values.imageInputMode === "upload"
              ? "Select a reference image before starting Image to 3D."
              : "Enter a public image URL before starting Image to 3D.",
          );
        }

        const response = await requestJson<CreateTaskResponse>("/api/meshy/tasks", {
          method: "POST",
          body: JSON.stringify({
            stage: "image",
            imageUrl,
            options: values,
          }),
        });

        const runId = createRunId();
        const timestamp = new Date().toISOString();
        const placeholderTask = buildPlaceholderTask(response);

        startTransition(() => {
          setCurrentRunId(runId);
          setCurrentTaskId(response.taskId);
          setCurrentSource(response.source);
          setCurrentStage(response.stage);
          setPreviewTaskId(null);
          setTextureEnabledForRun(values.textureEnabled);
          setLastSubmittedPrompt(response.submittedPrompt);
          setNotes(response.notes);
          setSelectedHistoryId(runId);
        });

        upsertHistoryEntry({
          id: runId,
          title: buildHistoryTitle(response.source, response.submittedPrompt),
          createdAt: timestamp,
          updatedAt: timestamp,
          source: response.source,
          latestTaskId: response.taskId,
          latestStage: response.stage,
          submittedPrompt: response.submittedPrompt,
          status: placeholderTask.status,
          task: placeholderTask,
          notes: response.notes,
          balanceDelta: null,
        });
      } catch (error) {
        setActionError(getErrorMessage(error));
      } finally {
        setIsSubmittingPreview(false);
      }

      return;
    }

    setIsSubmittingPreview(true);

    try {
      const response = await requestJson<CreateTaskResponse>("/api/meshy/tasks", {
        method: "POST",
        body: JSON.stringify({
          stage: "preview",
          options: values,
        }),
      });

      const runId = createRunId();
      const timestamp = new Date().toISOString();
      const placeholderTask = buildPlaceholderTask(response);

      startTransition(() => {
        setCurrentRunId(runId);
        setCurrentTaskId(response.taskId);
        setCurrentSource(response.source);
        setPreviewTaskId(response.taskId);
        setCurrentStage(response.stage);
        setTextureEnabledForRun(values.textureEnabled);
        setLastSubmittedPrompt(response.submittedPrompt);
        setNotes(response.notes);
        setSelectedHistoryId(runId);
      });

      upsertHistoryEntry({
        id: runId,
        title: buildHistoryTitle(response.source, response.submittedPrompt),
        createdAt: timestamp,
        updatedAt: timestamp,
        source: response.source,
        latestTaskId: response.taskId,
        latestStage: response.stage,
        submittedPrompt: response.submittedPrompt,
        status: placeholderTask.status,
        task: placeholderTask,
        notes: response.notes,
        balanceDelta: null,
      });
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setIsSubmittingPreview(false);
    }
  }

  async function submitRefine() {
    if (!previewTaskId || !currentRunId) {
      return;
    }

    setIsSubmittingRefine(true);
    setActionError(null);
    setTask(null);
    setNotes([]);
    setBalanceDelta(null);
    setCompletedBalanceRefreshTaskId(null);
    setBalanceBeforeRun(accountBalance);

    try {
      const response = await requestJson<CreateTaskResponse>("/api/meshy/tasks", {
        method: "POST",
        body: JSON.stringify({
          stage: "refine",
          previewTaskId,
          options: values,
        }),
      });

      const timestamp = new Date().toISOString();
      const placeholderTask = buildPlaceholderTask(response);

      startTransition(() => {
        setCurrentTaskId(response.taskId);
        setCurrentSource(response.source);
        setCurrentStage(response.stage);
        setLastSubmittedPrompt(response.submittedPrompt);
        setNotes(response.notes);
        setSelectedHistoryId(currentRunId);
      });

      patchHistoryEntry(currentRunId, (entry) => ({
        ...entry,
        title: buildHistoryTitle(response.source, response.submittedPrompt),
        latestTaskId: response.taskId,
        latestStage: response.stage,
        submittedPrompt: response.submittedPrompt,
        status: placeholderTask.status,
        task: placeholderTask,
        notes: response.notes,
        updatedAt: timestamp,
        balanceDelta: null,
      }));
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setIsSubmittingRefine(false);
    }
  }

  function selectHistoryEntry(entryId: string) {
    setSelectedHistoryId(entryId);
  }

  function clearHistory() {
    setHistory([]);
    setSelectedHistoryId(null);
  }

  const canStartRefine =
    currentSource === "text" &&
    Boolean(previewTaskId) &&
    textureEnabledForRun &&
    task?.stage === "preview" &&
    task.status === "SUCCEEDED" &&
    !isSubmittingRefine;

  return {
    accountBalance,
    actionError,
    appendPromptModifier,
    applyPromptTemplate,
    applyTargetPreset,
    balanceDelta,
    balanceError,
    canStartRefine,
    clearHistory,
    currentSource,
    currentStage,
    currentTaskId,
    history,
    isPolling,
    isRefreshingBalance,
    isSubmittingPreview,
    isSubmittingRefine,
    lastSubmittedPrompt,
    notes,
    previewTaskId,
    refreshBalance,
    selectHistoryEntry,
    selectedHistoryEntry,
    selectedHistoryId,
    setGenerationMode,
    setUploadedImage,
    submitGeneration,
    submitRefine,
    task,
    textureEnabledForRun,
    updateField,
    uploadedImageDataUrl,
    uploadedImageName,
    values,
  };
}
