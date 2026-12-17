import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { SEED_SCHOOL_STATE } from "@/data/seed-school-data";
import { getInitials } from "@/lib/school-demo-rules";
import type {
  ActivityLogItem,
  NotificationItem,
  SchoolStoreState,
  View,
} from "@/types/school";

const STORAGE_KEY = "aster-academy-school-store-v2";

type StoreContextValue = {
  state: SchoolStoreState;
  isClient: boolean;
  updateState: (updater: (prev: SchoolStoreState) => SchoolStoreState) => void;
  logActivity: (
    person: string,
    action: string,
    targetView: View,
    tone?: ActivityLogItem["tone"],
  ) => void;
  pushNotification: (
    title: string,
    detail: string,
    targetView: View,
    tone?: NotificationItem["tone"],
  ) => void;
  resetDemoData: () => void;
};

const SchoolStoreContext = createContext<StoreContextValue | null>(null);

export function createClientId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function SchoolStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SchoolStoreState>(SEED_SCHOOL_STATE);
  const [isClient, setIsClient] = useState(false);
  const hydratedRef = useRef(false);

  useEffect(() => {
    setIsClient(true);
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SchoolStoreState>;
        if (parsed && parsed.version === SEED_SCHOOL_STATE.version) {
          setState({ ...SEED_SCHOOL_STATE, ...parsed });
        }
      }
    } catch {
      // Ignore malformed localStorage payload and continue with seed state.
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues in demo mode.
    }
  }, [state]);

  const updateState = useCallback(
    (updater: (prev: SchoolStoreState) => SchoolStoreState) => {
      setState((prev) => updater(prev));
    },
    [],
  );

  const logActivity = useCallback(
    (
      person: string,
      action: string,
      targetView: View,
      tone: ActivityLogItem["tone"] = "violet",
    ) => {
      const entry: ActivityLogItem = {
        id: createClientId("act"),
        initials: getInitials(person),
        person,
        action,
        time: "Just now",
        tone,
        targetView,
      };
      setState((prev) => ({
        ...prev,
        activities: [entry, ...prev.activities].slice(0, 10),
      }));
    },
    [],
  );

  const pushNotification = useCallback(
    (
      title: string,
      detail: string,
      targetView: View,
      tone: NotificationItem["tone"] = "violet",
    ) => {
      const note: NotificationItem = {
        id: createClientId("not"),
        title,
        detail,
        time: "Just now",
        read: false,
        tone,
        targetView,
      };
      setState((prev) => ({
        ...prev,
        notifications: [note, ...prev.notifications].slice(0, 12),
      }));
    },
    [],
  );

  const resetDemoData = useCallback(() => {
    setState(SEED_SCHOOL_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error.
    }
  }, []);

  return (
    <SchoolStoreContext.Provider
      value={{
        state,
        isClient,
        updateState,
        logActivity,
        pushNotification,
        resetDemoData,
      }}
    >
      {children}
    </SchoolStoreContext.Provider>
  );
}

export function useSchoolStore(): StoreContextValue {
  const ctx = useContext(SchoolStoreContext);
  if (!ctx) {
    throw new Error("useSchoolStore must be used inside SchoolStoreProvider");
  }
  return ctx;
}
