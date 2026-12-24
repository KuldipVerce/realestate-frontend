"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/components/auth-provider";
import {
  deleteSavedProperty,
  getSavedPropertyReferences,
  insertSavedProperty,
  rollbackSavedPropertyReference,
  updateSavedPropertyReferenceCache,
  type SavedPropertyReference,
} from "@/lib/property-engagement";

type SavedPropertiesContextValue = {
  references: SavedPropertyReference[];
  isLoaded: boolean;
  loadError: string;
  error: string;
  clearError: () => void;
  reload: () => void;
  toggleSavedProperty: (propertyId: string) => Promise<void>;
  isPending: (propertyId: string) => boolean;
};

const SavedPropertiesContext =
  createContext<SavedPropertiesContextValue | null>(null);

export function SavedPropertiesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [references, setReferences] = useState<SavedPropertyReference[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [reloadKey, setReloadKey] = useState(0);
  const referencesRef = useRef(references);
  const pendingIdsRef = useRef(new Set<string>());
  const userIdRef = useRef(user?.id ?? null);
  userIdRef.current = user?.id ?? null;

  useEffect(() => {
    referencesRef.current = references;
  }, [references]);

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }

    let isCurrent = true;
    referencesRef.current = [];
    pendingIdsRef.current.clear();
    setPendingIds(new Set());
    setReferences([]);
    setIsLoaded(false);
    setLoadError("");

    if (!user) {
      setIsLoaded(true);
      return () => {
        isCurrent = false;
      };
    }

    void getSavedPropertyReferences(user.id)
      .then((loadedReferences) => {
        if (isCurrent) {
          referencesRef.current = loadedReferences;
          setReferences(loadedReferences);
        }
      })
      .catch((loadFailure: unknown) => {
        if (isCurrent) {
          setLoadError(
            loadFailure instanceof Error
              ? loadFailure.message
              : "Unable to load saved properties.",
          );
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoaded(true);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [isAuthLoading, reloadKey, user]);

  const toggleSavedProperty = useCallback(
    async (propertyId: string) => {
      if (!user) {
        return;
      }
      if (pendingIdsRef.current.has(propertyId)) {
        return;
      }

      pendingIdsRef.current.add(propertyId);
      setPendingIds(new Set(pendingIdsRef.current));
      setError("");

      const previousReferences = referencesRef.current;
      const wasSaved = previousReferences.some(
        (reference) => reference.property_id === propertyId,
      );
      const nextReferences = wasSaved
        ? previousReferences.filter(
            (reference) => reference.property_id !== propertyId,
          )
        : [
            { property_id: propertyId, created_at: new Date().toISOString() },
            ...previousReferences,
          ];
      referencesRef.current = nextReferences;
      setReferences(nextReferences);
      updateSavedPropertyReferenceCache(user.id, nextReferences);

      try {
        if (wasSaved) {
          await deleteSavedProperty(user.id, propertyId);
        } else {
          await insertSavedProperty(user.id, propertyId);
        }
      } catch (failure) {
        const rolledBackReferences = rollbackSavedPropertyReference(
          user.id,
          propertyId,
          wasSaved,
          previousReferences.find(
            (reference) => reference.property_id === propertyId,
          ),
        );
        if (userIdRef.current === user.id) {
          referencesRef.current = rolledBackReferences;
          setReferences(rolledBackReferences);
          setError(
            failure instanceof Error
              ? failure.message
              : "Unable to update saved properties.",
          );
        }
      } finally {
        if (userIdRef.current === user.id) {
          pendingIdsRef.current.delete(propertyId);
          setPendingIds(new Set(pendingIdsRef.current));
        }
      }
    },
    [user],
  );

  const reload = useCallback(() => {
    setReloadKey((current) => current + 1);
  }, []);

  const value = useMemo(
    () => ({
      references,
      isLoaded,
      loadError,
      error,
      clearError: () => setError(""),
      reload,
      toggleSavedProperty,
      isPending: (propertyId: string) => pendingIds.has(propertyId),
    }),
    [
      error,
      isLoaded,
      loadError,
      pendingIds,
      references,
      reload,
      toggleSavedProperty,
    ],
  );

  return (
    <SavedPropertiesContext.Provider value={value}>
      {children}
      {(error || loadError) && (
        <div
          role="alert"
          className="fixed bottom-4 right-4 z-[100] flex max-w-sm items-start gap-3 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm text-red-800 shadow-lg"
        >
          <span>{error || loadError}</span>
          {loadError && (
            <button
              type="button"
              onClick={reload}
              className="shrink-0 font-semibold underline"
            >
              Retry
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setError("");
              setLoadError("");
            }}
            aria-label="Dismiss saved property error"
            className="shrink-0 font-semibold"
          >
            ×
          </button>
        </div>
      )}
    </SavedPropertiesContext.Provider>
  );
}

export function useSavedProperties(): SavedPropertiesContextValue {
  const context = useContext(SavedPropertiesContext);
  if (!context) {
    throw new Error(
      "useSavedProperties must be used within a SavedPropertiesProvider.",
    );
  }
  return context;
}
