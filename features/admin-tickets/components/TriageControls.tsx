import { useState } from "react";
import { SERVICE_OPTIONS } from "@/features/tickets/service-options";
import { PRIORITY_CONFIG, STATUS_CONFIG } from "../constants/badges";
import type { Triage } from "../services/workspace";

const actions = { Resolve: "resolved", "Request info": "waiting_for_client", Close: "closed", Reopen: "open" } as const;

export function TriageControls({ ticket, busy, save }: {
  ticket: Triage;
  busy: boolean;
  save: (patch: Partial<Triage>, report: (message: string) => void) => Promise<void>;
}) {
  const [error, setError] = useState("");
  function change(patch: Partial<Triage>) {
    setError("");
    void save(patch, setError);
  }
  return <fieldset disabled={busy} className="space-y-4 rounded-lg border p-5">
    <legend className="px-1 font-semibold">Ticket triage</legend>
    <div className="flex flex-wrap gap-4">
      <label>Category <select value={ticket.service} onChange={e => change({ service: e.target.value })}>
        {!SERVICE_OPTIONS.some(s => s === ticket.service) && <option>{ticket.service}</option>}
        {SERVICE_OPTIONS.map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label>Priority <select value={ticket.priority} onChange={e => change({ priority: e.target.value as Triage["priority"] })}>
        {Object.entries(PRIORITY_CONFIG).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}
      </select></label>
      <label>Status <select value={ticket.status} onChange={e => change({ status: e.target.value as Triage["status"] })}>
        {Object.entries(STATUS_CONFIG).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}
      </select></label>
    </div>
    <div className="flex flex-wrap gap-2">{Object.entries(actions).map(([label, status]) =>
      (ticket.status === "closed") === (label === "Reopen") &&
      <button key={label} disabled={ticket.status === status} className="rounded border px-3 py-1 disabled:opacity-50" onClick={() => change({ status })}>{label}</button>
    )}</div>
    {error && <p role="alert">{error}</p>}
  </fieldset>;
}
