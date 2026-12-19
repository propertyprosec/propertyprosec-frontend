"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import localForage from "localforage";
import { UseFormGetValues, UseFormReset, UseFormWatch } from "react-hook-form";

interface StoredDraftPayload<TFields, TMeta = Record<string, unknown>> {
  fields: TFields;
  meta?: TMeta;
  updatedAt: number;
}

export interface UseFormDraftOptions<
  TFields extends Record<string, any>,
  TMeta extends Record<string, any> = Record<string, any>,
> {
  /** Unique storage key, e.g. "property-upload-draft" */
  storageKey: string;
  /** Scope drafts per user so accounts on the same browser never collide */
  ownerId?: string | null;
  /** Disable in edit mode */
  enabled: boolean;
  watch: UseFormWatch<TFields>;
  getValues: UseFormGetValues<TFields>;
  reset: UseFormReset<TFields>;
  /** Extra non-RHF state to persist alongside form fields (e.g. currentStep, visitedSteps, captions) */
  meta?: TMeta;
  /** Optional files array persisted separately in IndexedDB via localforage */
  files?: File[];
  setFiles?: (files: File[]) => void;
  /** Called when a draft is restored from storage */
  onRestore?: (
    payload: StoredDraftPayload<TFields, TMeta>,
    restoredFiles: File[]
  ) => void;
  /** Called when the user explicitly discards the draft */
  onDiscard?: () => void;
  /** Debounce delay in ms (default 400ms) */
  debounceMs?: number;
}

const isMeaningfulValue = (val: unknown): boolean => {
  if (val === null || val === undefined) return false;
  if (typeof val === "string") return val.trim().length > 0;
  if (typeof val === "boolean") return val;
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === "object") return Object.keys(val).length > 0;
  return Boolean(val);
};

const hasAnyMeaningfulField = (fields: Record<string, any>): boolean => {
  return Object.values(fields).some(isMeaningfulValue);
};

const normalizeRestoredFiles = (raw: unknown): File[] => {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is File => {
    return (
      typeof File !== "undefined" &&
      item instanceof File &&
      item.size >= 0 &&
      typeof item.name === "string"
    );
  });
};

export function useFormDraft<
  TFields extends Record<string, any>,
  TMeta extends Record<string, any> = Record<string, any>,
>({
  storageKey,
  ownerId,
  enabled,
  watch,
  getValues,
  reset,
  meta,
  files,
  setFiles,
  onRestore,
  onDiscard,
  debounceMs = 400,
}: UseFormDraftOptions<TFields, TMeta>) {
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);

  const hasHydratedRef = useRef(false);
  const hydratedKeyRef = useRef<string | null>(null);
  const latestFieldsRef = useRef<TFields | null>(null);
  const latestMetaRef = useRef<TMeta | undefined>(meta);
  const latestFilesRef = useRef<File[] | undefined>(files);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressSaveRef = useRef(false);
  const onRestoreRef = useRef(onRestore);
  onRestoreRef.current = onRestore;

  latestMetaRef.current = meta;
  latestFilesRef.current = files;

  const scopedKey = ownerId ? `${storageKey}:${ownerId}` : storageKey;
  const filesStorageKey = `${scopedKey}:files`;

  const persistDraftNow = useCallback(
    (fieldsToSave: TFields, metaToSave?: TMeta) => {
      if (!enabled || typeof window === "undefined") return;

      const currentFiles = latestFilesRef.current;
      const hasFiles = Boolean(currentFiles && currentFiles.length > 0);
      const hasFields = hasAnyMeaningfulField(fieldsToSave);
      if (!hasFields && !hasFiles) {
        return;
      }

      const payload: StoredDraftPayload<TFields, TMeta> = {
        fields: fieldsToSave,
        meta: metaToSave,
        updatedAt: Date.now(),
      };

      try {
        window.localStorage.setItem(scopedKey, JSON.stringify(payload));
        setLastSavedAt(payload.updatedAt);
      } catch (error) {
        console.warn("Failed to save form draft to localStorage:", error);
      }
    },
    [enabled, scopedKey]
  );

  const scheduleSave = useCallback(
    (fieldsToSave: TFields) => {
      if (!enabled || !hasHydratedRef.current) return;
      latestFieldsRef.current = fieldsToSave;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = setTimeout(() => {
        saveTimerRef.current = null;
        persistDraftNow(fieldsToSave, latestMetaRef.current);
      }, debounceMs);
    },
    [debounceMs, enabled, persistDraftNow]
  );

  const clearDraft = useCallback(async () => {
    suppressSaveRef.current = true;
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    latestFieldsRef.current = null;
    setHasRestoredDraft(false);
    setLastSavedAt(null);

    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(scopedKey);
      } catch (error) {
        console.warn("Failed to remove form draft from localStorage:", error);
      }
    }

    try {
      await localForage.removeItem(filesStorageKey);
    } catch (error) {
      console.warn("Failed to remove draft files from IndexedDB:", error);
    }
  }, [filesStorageKey, scopedKey]);

  const discardDraft = useCallback(async () => {
    await clearDraft();
    reset();
    setFiles?.([]);
    onDiscard?.();
  }, [clearDraft, onDiscard, reset, setFiles]);

  // Hydrate once when enabled and scopedKey is ready
  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      hasHydratedRef.current = false;
      hydratedKeyRef.current = null;
      return;
    }

    // Avoid re-hydrating if this scopedKey already completed hydration
    if (hydratedKeyRef.current === scopedKey && hasHydratedRef.current) return;
    hasHydratedRef.current = false;

    let cancelled = false;

    const hydrate = async () => {
      let parsed: StoredDraftPayload<TFields, TMeta> | null = null;
      try {
        const raw = window.localStorage.getItem(scopedKey);
        if (raw) {
          parsed = JSON.parse(raw) as StoredDraftPayload<TFields, TMeta>;
        }
      } catch (error) {
        console.warn("Failed to parse saved form draft:", error);
      }

      let restoredFiles: File[] = [];
      if (setFiles) {
        try {
          const rawFiles = await localForage.getItem(filesStorageKey);
          restoredFiles = normalizeRestoredFiles(rawFiles);
        } catch (error) {
          console.warn("Failed to restore draft files:", error);
        }
      }

      if (cancelled) return;

      if (parsed && parsed.fields) {
        latestFieldsRef.current = parsed.fields;
        reset(parsed.fields);
        if (restoredFiles.length > 0 && setFiles) {
          setFiles(restoredFiles);
        }
        onRestoreRef.current?.(parsed, restoredFiles);
        setHasRestoredDraft(true);
        setLastSavedAt(parsed.updatedAt || null);
      } else if (restoredFiles.length > 0 && setFiles) {
        setFiles(restoredFiles);
        setHasRestoredDraft(true);
      }

      hydratedKeyRef.current = scopedKey;
      hasHydratedRef.current = true;
    };

    hydrate();

    return () => {
      cancelled = true;
    };
  }, [enabled, filesStorageKey, reset, scopedKey, setFiles]);

  // Subscribe to RHF field changes
  useEffect(() => {
    if (!enabled) return;

    const subscription = watch((values, info) => {
      if (suppressSaveRef.current) {
        if (info?.type !== "change") {
          return;
        }
        suppressSaveRef.current = false;
      }
      scheduleSave(values as TFields);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [enabled, scheduleSave, watch]);

  // Persist when meta (step, visitedSteps, captions) changes after hydration
  useEffect(() => {
    if (!enabled || !hasHydratedRef.current || suppressSaveRef.current) return;
    const currentFields = latestFieldsRef.current ?? getValues();
    if (hasAnyMeaningfulField(currentFields) || (files && files.length > 0)) {
      scheduleSave(currentFields);
    }
  }, [enabled, files, getValues, meta, scheduleSave]);

  // Persist files in IndexedDB whenever files change after hydration
  useEffect(() => {
    if (!enabled || !hasHydratedRef.current || !setFiles) return;

    if (suppressSaveRef.current) {
      if (!files || files.length === 0) {
        return;
      }
      suppressSaveRef.current = false;
    }

    const saveFiles = async () => {
      try {
        if (files && files.length > 0) {
          await localForage.setItem(filesStorageKey, files);
          setLastSavedAt(Date.now());
        } else {
          await localForage.removeItem(filesStorageKey);
        }
      } catch (error) {
        console.warn("Failed to save draft files to IndexedDB:", error);
      }
    };

    saveFiles();
  }, [enabled, files, filesStorageKey, setFiles]);

  // Flush pending debounced save on unmount or page hide
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const flush = () => {
      if (!saveTimerRef.current) return;
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      if (hasHydratedRef.current && !suppressSaveRef.current) {
        const currentFields = latestFieldsRef.current ?? getValues();
        persistDraftNow(currentFields, latestMetaRef.current);
      }
    };

    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [enabled, getValues, persistDraftNow]);

  return {
    hasRestoredDraft,
    lastSavedAt,
    clearDraft,
    discardDraft,
  };
}
