/**
 * Cross-cutting app context: language, session, premium state.
 * Premium === true ⇒ the AdMob mount is removed from the tree entirely.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { I18nManager, Platform } from "react-native";

import {
  applyRTL,
  detectInitialLanguage,
  isRTL,
  loadStoredLanguage,
  persistLanguage,
  translate,
  type LanguageCode,
} from "@/src/i18n";
import {
  clearSession,
  fetchUser,
  loadSession,
  saveSession,
  signIn as apiSignIn,
  type Session,
} from "@/src/api";

type Ctx = {
  ready: boolean;
  session: Session | null;
  language: LanguageCode;
  rtl: boolean;
  t: (key: string, vars?: Record<string, string | number>) => string;
  setLanguage: (code: LanguageCode) => Promise<void>;
  signIn: (
    provider: "google" | "apple" | "email",
    opts?: { email?: string; displayName?: string; intent?: "signin" | "signup" },
  ) => Promise<Session>;
  signOut: () => Promise<void>;
  setPremium: (value: boolean) => void;
  refreshSession: () => Promise<void>;
};

const AppContext = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [language, setLanguageState] = useState<LanguageCode>(detectInitialLanguage());

  useEffect(() => {
    (async () => {
      const lang = await loadStoredLanguage();
      setLanguageState(lang);
      applyRTL(lang);

      const stored = await loadSession();
      if (stored) {
        try {
          const fresh = await fetchUser(stored.userId);
          const merged: Session = {
            ...stored,
            isPremium: fresh.is_premium,
            email: fresh.email,
            displayName: fresh.display_name,
          };
          setSession(merged);
          await saveSession(merged);
        } catch {
          setSession(stored);
        }
      }
      setReady(true);
    })();
  }, []);

  const setLanguage = useCallback(async (code: LanguageCode) => {
    setLanguageState(code);
    applyRTL(code);
    await persistLanguage(code);
    // Web supports instant RTL via document.dir; native flips only after reload,
    // but our layouts use writingDirection: "auto" + flexDirection sensitive
    // styles so the live switch still reads correctly.
    if (Platform.OS === "web" && typeof document !== "undefined") {
      document.documentElement.dir = isRTL(code) ? "rtl" : "ltr";
    }
  }, []);

  const signIn = useCallback(
    async (
      provider: "google" | "apple" | "email",
      opts?: { email?: string; displayName?: string; intent?: "signin" | "signup" },
    ): Promise<Session> => {
      const defaults = {
        google: { email: "google.executive@aiexec.app", name: "Google Executive" },
        apple: { email: "apple.executive@aiexec.app", name: "Apple Executive" },
        email: { email: opts?.email ?? "", name: opts?.displayName ?? "Executive" },
      } as const;
      const email = opts?.email ?? defaults[provider].email;
      const name = opts?.displayName ?? defaults[provider].name;
      const u = await apiSignIn(provider, email, name, opts?.intent ?? "signin");
      const s: Session = {
        userId: u.id,
        email: u.email,
        displayName: u.display_name,
        provider,
        isPremium: u.is_premium,
        language: u.language,
      };
      await saveSession(s);
      setSession(s);
      return s;
    },
    [],
  );

  const signOut = useCallback(async () => {
    await clearSession();
    setSession(null);
  }, []);

  const setPremium = useCallback((value: boolean) => {
    setSession((prev) => {
      if (!prev) return prev;
      const next = { ...prev, isPremium: value };
      void saveSession(next);
      return next;
    });
  }, []);

  const refreshSession = useCallback(async () => {
    if (!session) return;
    try {
      const fresh = await fetchUser(session.userId);
      const merged: Session = { ...session, isPremium: fresh.is_premium };
      setSession(merged);
      await saveSession(merged);
    } catch {
      // network error — keep cached session
    }
  }, [session]);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(language, key, vars),
    [language],
  );

  const value = useMemo<Ctx>(
    () => ({
      ready,
      session,
      language,
      rtl: I18nManager.isRTL || isRTL(language),
      t,
      setLanguage,
      signIn,
      signOut,
      setPremium,
      refreshSession,
    }),
    [ready, session, language, t, setLanguage, signIn, signOut, setPremium, refreshSession],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): Ctx {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
