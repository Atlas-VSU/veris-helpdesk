import type { PriorityOption, TicketFormData, TicketFormErrors, UserTypeOption } from "./types";

export const TICKET_FORM_DRAFT_KEY = "veris:submit-ticket-draft";

export const INITIAL_TICKET_FORM_DATA: TicketFormData = {
  fullName: "",
  email: "",
  userType: "subscriber",
  service: "",
  subject: "",
  description: "",
  priority: "low",
  consent: false,
};

export const CAPTCHA_LOAD_ERROR = "Spam protection could not load. Please refresh the page and try again.";
export const MAX_SUBJECT_LENGTH = 200;

export const USER_TYPE_OPTIONS: readonly UserTypeOption[] = [
  { value: "subscriber", label: "Subscriber" },
  { value: "student", label: "Student" },
];

export const PRIORITY_OPTIONS: readonly PriorityOption[] = [
  {
    value: "low",
    label: "Low",
    description: "Minor issue, little impact",
    dotClassName: "bg-[var(--blue)]",
    selectedClassName: "border-[var(--blue)] bg-[var(--blue)]/15 ring-1 ring-[var(--blue)]/35",
    unselectedClassName: "border-[var(--blue)]/30 bg-[var(--blue)]/5 hover:border-[var(--blue)]",
  },
  {
    value: "medium",
    label: "Medium",
    description: "Standard request or impact",
    dotClassName: "bg-primary",
    selectedClassName: "border-primary bg-primary/15 ring-1 ring-primary/35",
    unselectedClassName: "border-primary/30 bg-primary/5 hover:border-primary",
  },
  {
    value: "high",
    label: "High",
    description: "Major feature or team affected",
    dotClassName: "bg-[var(--red)]",
    selectedClassName: "border-[var(--red)] bg-[var(--red)]/18 ring-1 ring-[var(--red)]/40",
    unselectedClassName: "border-[var(--red)]/35 bg-[var(--red)]/7 hover:border-[var(--red)]",
  },
  {
    value: "urgent",
    label: "Urgent",
    description: "Outage or critical blocker",
    dotClassName: "bg-destructive",
    selectedClassName: "border-destructive bg-destructive/15 ring-1 ring-destructive/40",
    unselectedClassName: "border-destructive/30 bg-destructive/5 hover:border-destructive",
  },
];

export const FIELD_ORDER: ReadonlyArray<{ key: keyof TicketFormErrors; id: string }> = [
  { key: "fullName", id: "fullName" },
  { key: "email", id: "email" },
  { key: "service", id: "service" },
  { key: "subject", id: "subject" },
  { key: "description", id: "description" },
  { key: "priority", id: "priority-low" },
  { key: "attachment", id: "attachment-dropzone" },
  { key: "consent", id: "consent" },
  { key: "captcha", id: "captcha-section" },
];
