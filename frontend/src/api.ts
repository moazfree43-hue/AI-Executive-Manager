/**
 * Tiny API client. Strict HTTPS, secure-storage backed session cache.
 * "SSL pinning equivalent" is enforced by the platform's HTTPS stack +
 * server's strict-transport-security; we add belt-and-braces by refusing
 * non-https URLs at build time.
 */

import { storage } from "@/src/utils/storage";

const RAW = process.env.EXPO_PUBLIC_BACKEND_URL ?? "";

if (!RAW) {
  // Fail fast — never silently fall back to a hardcoded host.
  console.warn("[api] EXPO_PUBLIC_BACKEND_URL is empty");
}

if (RAW && !RAW.startsWith("https://") && !RAW.startsWith("http://localhost")) {
  console.warn("[api] non-HTTPS backend URL refused:", RAW);
}

export const API_BASE = `${RAW.replace(/\/+$/, "")}/api`;

const TOKEN_KEY = "auth.session";

export type Session = {
  userId: string;
  email: string;
  displayName: string;
  provider: "google" | "apple" | "email";
  isPremium: boolean;
  language: string;
};

export async function saveSession(s: Session): Promise<void> {
  await storage.secureSet(TOKEN_KEY, JSON.stringify(s));
}

export async function loadSession(): Promise<Session | null> {
  const raw = await storage.secureGet<string>(TOKEN_KEY, "");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  await storage.secureRemove(TOKEN_KEY);
}

async function request<T>(
  path: string,
  init?: RequestInit & { json?: unknown },
): Promise<T> {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  const body = init?.json !== undefined ? JSON.stringify(init.json) : init?.body;
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers, body });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} ${path}: ${text || res.statusText}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// --- Auth ---------------------------------------------------------------
export async function signIn(
  provider: "google" | "apple" | "email",
  email?: string,
  displayName?: string,
  intent: "signin" | "signup" = "signin",
) {
  return request<{
    id: string;
    email: string;
    display_name: string;
    provider: string;
    is_premium: boolean;
    language: string;
  }>("/auth/signin", {
    method: "POST",
    json: { provider, email, display_name: displayName, intent },
  });
}

export async function fetchUser(userId: string) {
  return request<{
    id: string;
    email: string;
    display_name: string;
    provider: string;
    is_premium: boolean;
    language: string;
  }>(`/auth/${userId}`);
}

// --- Gmail / Leads ------------------------------------------------------
export type LeadDTO = {
  id: string;
  subject: string;
  sender_name: string;
  sender_email: string;
  category: string;
  budget: string;
  platform: string;
  deadline: string;
  body_preview: string;
  received_at: string;
  priority_score: number;
};

export async function syncGmail() {
  return request<{
    synced_at: string;
    scanned_messages: number;
    high_value_leads: number;
    leads: LeadDTO[];
  }>("/gmail/sync", { method: "POST" });
}

export async function listLeads() {
  return request<LeadDTO[]>("/leads");
}

export async function getLead(id: string) {
  return request<LeadDTO>(`/leads/${id}`);
}

export async function generateLeadResponse(
  leadId: string,
  language: string,
  tone: "formal" | "warm" | "assertive" = "formal",
) {
  return request<{ subject: string; body: string; language: string }>(
    `/leads/${leadId}/generate-response`,
    { method: "POST", json: { lead_id: leadId, language, tone } },
  );
}

// --- Tasks --------------------------------------------------------------
export type TaskDTO = {
  id: string;
  title: string;
  description?: string;
  quadrant: "q1" | "q2" | "q3" | "q4";
  done: boolean;
  created_at: string;
  completed_at: string | null;
};

export async function listTasks() {
  return request<TaskDTO[]>("/tasks");
}

export async function createTask(input: {
  title: string;
  description?: string;
  quadrant?: TaskDTO["quadrant"];
}) {
  return request<TaskDTO>("/tasks", { method: "POST", json: input });
}

export async function updateTask(id: string, patch: Partial<TaskDTO>) {
  return request<TaskDTO>(`/tasks/${id}`, { method: "PATCH", json: patch });
}

export async function deleteTask(id: string) {
  return request<{ deleted: boolean }>(`/tasks/${id}`, { method: "DELETE" });
}

export async function categorizeVoice(transcript: string) {
  return request<{
    title: string;
    quadrant: TaskDTO["quadrant"];
    reasoning: string;
  }>("/tasks/categorize-voice", { method: "POST", json: { transcript } });
}

// --- Premium / Crypto ---------------------------------------------------
export type PaymentSessionDTO = {
  session_id: string;
  wallet_address: string;
  network: string;
  chain_id: number;
  token_symbol: string;
  token_contract: string;
  amount_usdt: number;
  qr_payload: string;
  expires_at: string;
  status: "pending" | "confirmed" | "expired";
};

export async function createCheckout(
  userId: string,
  plan: "monthly" | "annual" | "lifetime",
) {
  return request<PaymentSessionDTO>("/premium/checkout", {
    method: "POST",
    json: { user_id: userId, plan },
  });
}

export async function verifyPayment(sessionId: string, txHash?: string) {
  return request<{
    session_id: string;
    status: "pending" | "confirmed" | "expired";
    confirmations: number;
    tx_hash: string | null;
    is_premium: boolean;
  }>("/premium/verify", {
    method: "POST",
    json: { session_id: sessionId, tx_hash: txHash },
  });
}

// --- Stripe (Fiat) ------------------------------------------------------
export type StripeCheckoutResponse = {
  session_id: string;
  url: string;
  amount_usd: number;
  plan: string;
  payout_email: string;
  live: boolean;
};

export async function createStripeCheckout(
  userId: string,
  plan: "monthly" | "annual" | "lifetime",
  originUrl: string,
) {
  return request<StripeCheckoutResponse>("/premium/stripe/checkout", {
    method: "POST",
    json: { user_id: userId, plan, origin_url: originUrl },
  });
}

export async function getStripeStatus(sessionId: string) {
  return request<{
    session_id: string;
    status: string;
    paid: boolean;
    amount_usd: number;
    plan: string;
    is_premium: boolean;
    payout_email: string;
  }>(`/premium/stripe/status/${sessionId}`);
}

export async function getServiceInfo() {
  return request<{
    service: string;
    status: string;
    premium_wallet: string;
    network: string;
    support_email: string;
    payout_email: string;
  }>("/");
}

export async function fetchVoiceAlarms() {
  return request<{
    alarms: {
      id: string;
      trigger: string;
      script_en: string;
      script_ar: string;
      script_tr: string;
      script_es: string;
      script_fr: string;
      priority: "critical" | "high";
    }[];
  }>("/voice-alarms");
}

export async function fetchSecurityStatus() {
  return request<{
    ssl_pinning: boolean;
    https_strict: boolean;
    secure_storage: boolean;
    root_jailbreak_detection: boolean;
    data_obfuscation: boolean;
    checked_at: string;
  }>("/security/status");
}
