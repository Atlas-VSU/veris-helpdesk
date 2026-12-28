import { SERVICE_OPTIONS } from "@/features/tickets/service-options";
import type { TicketFormData } from "@/features/submit-ticket/entities/types";
import {
  INITIAL_TICKET_FORM_DATA,
  PRIORITY_OPTIONS,
  TICKET_FORM_DRAFT_KEY,
  USER_TYPE_OPTIONS,
} from "@/features/submit-ticket/entities/constants";

export { TICKET_FORM_DRAFT_KEY };

const listeners = new Set<() => void>();
const emptyDraft = { formData: INITIAL_TICKET_FORM_DATA, saved: false };
let snapshot: typeof emptyDraft | undefined;

function notifyListeners(): void {
  listeners.forEach((listener) => listener());
}

function parseDraft(raw: string | null, fallback: TicketFormData): TicketFormData | null {
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;

    const record = parsed as Record<string, unknown>;
    return {
      fullName: typeof record.fullName === "string" ? record.fullName : fallback.fullName,
      email: typeof record.email === "string" ? record.email : fallback.email,
      userType: USER_TYPE_OPTIONS.find(({ value }) => value === record.userType)?.value ?? fallback.userType,
      service: SERVICE_OPTIONS.find((option) => option === record.service) ?? fallback.service,
      subject: typeof record.subject === "string" ? record.subject : fallback.subject,
      description: typeof record.description === "string" ? record.description : fallback.description,
      priority: PRIORITY_OPTIONS.find(({ value }) => value === record.priority)?.value ?? fallback.priority,
      consent: typeof record.consent === "boolean" ? record.consent : fallback.consent,
    };
  } catch {
    return null;
  }
}

export function readTicketFormDraft(fallback: TicketFormData = INITIAL_TICKET_FORM_DATA): TicketFormData | null {
  if (typeof window === "undefined") return null;

  try {
    return parseDraft(window.sessionStorage.getItem(TICKET_FORM_DRAFT_KEY), fallback);
  } catch {
    return null;
  }
}

export function subscribeToTicketFormDraft(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getTicketFormDraftServerSnapshot() {
  return emptyDraft;
}

export function getTicketFormDraftSnapshot() {
  if (typeof window === "undefined") return emptyDraft;
  if (!snapshot) {
    const formData = readTicketFormDraft();
    snapshot = formData ? { formData, saved: true } : emptyDraft;
  }
  return snapshot;
}

export function writeTicketFormDraft(formData: TicketFormData): void {
  try {
    window.sessionStorage.setItem(TICKET_FORM_DRAFT_KEY, JSON.stringify(formData));
    snapshot = { formData, saved: true };
  } catch {
    snapshot = { formData, saved: false };
  }
  notifyListeners();
}

export function clearTicketFormDraft(): void {
  snapshot = emptyDraft;
  try {
    window.sessionStorage.removeItem(TICKET_FORM_DRAFT_KEY);
  } catch {
    // A blocked session store must not prevent clearing the in-memory draft.
  }
  notifyListeners();
}
