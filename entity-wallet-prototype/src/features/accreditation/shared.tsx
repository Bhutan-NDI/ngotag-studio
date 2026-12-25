"use client";

import { BICMA_PUBLISHED } from "@/lib/bicma";
import { useBicma } from "@/lib/useBicma";
import { useState } from "react";

import { Checkbox } from "@/components/ui/Checkbox";
import { HairlineButton } from "@/components/ui/HairlineButton";
import { FIELD_BLOCK_CLASS, FIELD_CLASS, LABEL_CLASS } from "@/components/ui/formStyles";
import { Icon } from "@/components/ui/icons";
import {
  PUBLISHED_CREDENTIALS,
  type AccCapability,
  type Accreditation,
  type AskItem,
  type IssueType,
} from "@/lib/demoData";
import { useDemo } from "@/lib/demoStore";

/**
 * The developers' phase leaves out what a verifier may ask people for: it
 * depends on the published credentials and their items, which come later.
 * Approval to verify is built without it. The guided demo and the
 * presentations show it as before (harness.developer).
 */
export const useAsksHidden = () => useDemo().harness.developer === true;

/**
 * What every accreditation screen shares — so that what was proposed, what
 * was approved, what was accepted and what is running read as the same list
 * in the same words (UX-EW-02 §3.4, scope list; UN-29).
 *
 * WHY ONE LIST, NOT ONE PER SCREEN
 *
 * The officer accepting on SCR-ACC-03 has to recognise what the second
 * administrator approved on SCR-ACC-02, and both have to recognise it later
 * on SCR-ACC-04 when something is refused. Each screen writing its own
 * summary is how "Full name" on one becomes "Name" on another and the
 * officer cannot tell whether they are the same thing. So there is one
 * component, and the screens differ only in what surrounds it.
 */

export const capVerb = (c: AccCapability) => (c === "verifier" ? "verify" : "issue");

/** Organisation-facing name of a capability — never "accreditation" (§2.4). */
export const capApproved = (c: AccCapability) => (c === "verifier" ? "Approved to verify" : "Approved to issue");

/** Recognition follows the ownership handover (D26): an organisation NDI set up is accepted by its own owner, never by NDI. */
export const OWNER_ACCEPTS = (name: string) =>
  `Only the owner of ${name} can accept this. NDI staff can't accept on its behalf, so if NDI set the organisation up, it is handed over to its owner first.`;

/** Release 1 keeps the list with the approval but compares nothing with it (D28). */
export const SCOPE_RECORDED = "In the first release this list is recorded, not checked. Nothing is refused.";

export const CHECK_ONLY = "Check only — you'll learn whether it's true, not the value.";

/**
 * An item's label inside a sentence: first letter lowered, the rest as
 * published — "citizenship ID number", not "citizenship id number".
 */
export const inline = (label: string) => label.charAt(0).toLowerCase() + label.slice(1);

/**
 * Someone's reason, quoted inside one of §3.5's sentences that puts a full
 * stop after it ("Their reason: <reason>. You can…"). Reasons are written
 * as sentences and usually end in one already, which printed "..". The
 * reason itself is never reworded (UN-32): only a missing stop is added.
 */
export const asSentence = (reason: string | null | undefined) => {
  const r = (reason ?? "—").trim();
  return /[.!?]$/.test(r) ? r : `${r}.`;
};

export const sameItem = (a: AskItem, b: AskItem) => a.credential === b.credential && a.item === b.item;

/** Whole days from today to a date, never negative. Only a FLOW-ACC-01 proposal still has one (E14). */
export const daysUntil = (date: string | null) =>
  date ? Math.max(0, Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000)) : 0;

/**
 * An issuer's legal basis as one line — the mandate, then where it is
 * written down. One per record (EW-FLOW4-SD/D23), shown wherever the scope
 * is, so the second administrator and the accepting officer read the same
 * justification the proposer gave.
 */
export const legalBasisText = (a: Pick<Accreditation, "legalBasis" | "legalBasisRef">) =>
  a.legalBasis ? `${a.legalBasis}${a.legalBasisRef ? ` (${a.legalBasisRef})` : ""}` : "—";

/**
 * The scope summary of SCR-ACC-01's content table, used wherever a scope is
 * summarised: the outcome, and the negative clause (UX-EW-01/UXD-04).
 */
export function scopeSentence(orgName: string, capability: AccCapability, ask: AskItem[], issue: IssueType[], observe = false) {
  if (capability === "verifier") {
    return ask.length
      ? `${orgName} will be able to ask people for: ${ask.map((a) => inline(a.item)).join(", ")}. ${observe ? SCOPE_RECORDED : "Anything else will be refused."}`
      : `${orgName} will not be able to ask people for anything yet.`;
  }
  return issue.length
    ? `${orgName} will be able to issue: ${issue.map((t) => t.name).join(", ")}.`
    : `${orgName} will not be able to issue anything yet.`;
}

/**
 * One accreditation's state, as a pill — worded for whoever is reading.
 * Administrators may say "accreditation"; an organisation reads outcomes
 * (UX-EW-02 §2.4). Every state either door can reach has a word here, so no
 * screen has to invent one. A withdrawn record is worded by why it was
 * withdrawn, because "Withdrawn" alone reads the same for a business that
 * changed its mind and an approval NDI took back. "Stopped" is not here: it
 * is read from the organisation's identity (accStopped), and the status
 * screen puts it over the pill of an ACTIVE record.
 */
export function accPill(
  a: Pick<Accreditation, "state" | "door" | "declinedByOrg" | "recommendation" | "withdrawal">,
  audience: "admin" | "org",
) {
  const org = audience === "org";
  switch (a.state) {
    case "SUBMITTED":
    case "IN_REVIEW":
      return { status: "submitted", label: org ? "Waiting for NDI" : a.state === "SUBMITTED" ? "Waiting for review" : "In review" };
    case "PROPOSED":
      return org
        ? { status: "submitted", label: "Waiting for NDI" }
        : { status: "proposed", label: a.recommendation ? "Waiting for a decision" : "Waiting for second approval" };
    case "PENDING_ACCEPTANCE":
      return { status: "pending_acceptance", label: org ? "Waiting for you to accept" : "Waiting for the organisation" };
    case "LISTING":
      return { status: "listing", label: "Publishing listing" };
    case "ACTIVE":
      return { status: "active", label: org ? "Approved" : "Active" };
    case "DECLINED":
      return { status: "declined", label: a.declinedByOrg ? (org ? "You declined" : "Declined by organisation") : org ? "Not approved" : "Declined" };
    case "LAPSED":
      return { status: "lapsed", label: "Lapsed" };
    case "WITHDRAWN":
      switch (a.withdrawal?.reason) {
        case "REPLACED":
          return { status: "replaced", label: "Replaced" };
        case "NOT_LISTED":
          return { status: "withdrawn", label: "Not listed" };
        case "BY_NDI":
          return { status: "withdrawn", label: org ? "Withdrawn by NDI" : "Withdrawn" };
        default:
          return { status: "withdrawn", label: org ? "Withdrawn" : "Withdrawn by the business" };
      }
    case "RESIGNED":
      return { status: "resigned", label: org ? "Stopped" : "Resigned" };
    case "HELD":
      return { status: "held", label: "Held" };
  }
}

/**
 * The read-only scope list (§3.4). `observed` marks what the gate saw the
 * organisation doing, for recognition; `outside` names what was refused.
 */
export function ScopeList({
  capability,
  ask,
  issue,
  observed,
}: {
  capability: AccCapability;
  ask: AskItem[];
  issue: IssueType[];
  observed?: AskItem[];
}) {
  const asksHidden = useAsksHidden();
  if (capability === "verifier" && asksHidden) return null;
  if (capability === "issuer") {
    return (
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {issue.map((t) => (
          <li key={t.name} className="flex items-start gap-2.5 text-[13.5px] leading-[1.6] text-body">
            <Icon name="check" size={14} strokeWidth={2.4} className="mt-[5px] flex-none text-accent" />
            <span>{t.name}</span>
          </li>
        ))}
      </ul>
    );
  }
  const byCredential = ask.reduce<Record<string, AskItem[]>>((acc, a) => {
    (acc[a.credential] ??= []).push(a);
    return acc;
  }, {});
  return (
    <div className="flex flex-col gap-3">
      {Object.entries(byCredential).map(([credential, items]) => (
        <div key={credential} className="flex flex-col gap-1.5">
          <p className="m-0 text-[12.5px] text-muted">From {credential}</p>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {items.map((a) => (
              <li key={a.item} className="flex items-start gap-2.5 text-[13.5px] leading-[1.6] text-body">
                <Icon name="check" size={14} strokeWidth={2.4} className="mt-[5px] flex-none text-accent" />
                <span>
                  {a.item}
                  {a.checkOnly ? <span className="text-muted"> — check only</span> : null}
                  {observed?.some((o) => sameItem(o, a)) ? <span className="text-faint"> · observed</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * The item chooser (§3.4, UXD-28). Items come only from published
 * credentials and are named by their labels — there is no free text, so
 * nobody can be approved to ask for something no credential holds. Within
 * each credential the yes-or-no checks come first, because asking whether
 * someone is over 18 is less than asking for their date of birth, and the
 * order is the cheapest nudge towards it (UC-24). The running list of what
 * will be asked for stays visible under the choices.
 */
export function ItemChooser({
  value,
  onChange,
  observed,
}: {
  value: AskItem[];
  onChange: (next: AskItem[]) => void;
  observed?: AskItem[];
}) {
  /* A credential with something chosen starts open — a recognition
     arrives with its observed items already in — and stays as the person
     leaves it once they have opened or closed it themselves. */
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const published = useBicma() ? BICMA_PUBLISHED : PUBLISHED_CREDENTIALS;
  const toggle = (a: AskItem, on: boolean) => {
    /* Pin it open, so unticking the last item doesn't fold it away. */
    setToggled((t) => ({ ...t, [a.credential]: true }));
    onChange(on ? [...value.filter((v) => !sameItem(v, a)), a] : value.filter((v) => !sameItem(v, a)));
  };

  return (
    <div className="flex flex-col gap-3">
      {published.map((c) => {
        const chosen = value.filter((v) => v.credential === c.credential).length;
        const expanded = toggled[c.credential] ?? chosen > 0;
        const items = [...c.items].sort((x, y) => Number(y.checkOnly) - Number(x.checkOnly));
        return (
          <fieldset key={c.credential} className="m-0 rounded-[12px] border border-grid p-0">
            <legend className="sr-only">{c.credential}</legend>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setToggled({ ...toggled, [c.credential]: !expanded })}
              className="flex w-full items-center justify-between gap-3 rounded-[12px] px-4 py-3 text-left"
            >
              <span className="flex flex-col gap-0.5">
                <span className="text-[14px] font-medium text-strong">{c.credential}</span>
                <span className="text-[12.5px] text-faint">Issued by {c.issuer}</span>
              </span>
              <span className="flex items-center gap-2 text-[12.5px] text-muted">
                {chosen ? `${chosen} chosen` : "Choose items"}
                <Icon name={expanded ? "chevronDown" : "chevronRight"} size={14} strokeWidth={2} />
              </span>
            </button>
            {expanded ? (
              <div className="flex flex-col gap-0.5 border-t border-subtle px-2 py-2">
                {items.map((it) => {
                  const a: AskItem = { credential: c.credential, item: it.item, checkOnly: it.checkOnly };
                  return (
                    <Checkbox
                      key={it.item}
                      checked={value.some((v) => sameItem(v, a))}
                      onChange={(on) => toggle(a, on)}
                      label={
                        <>
                          {it.item}
                          {observed?.some((o) => sameItem(o, a)) ? <span className="text-faint"> · observed</span> : null}
                        </>
                      }
                      description={it.checkOnly ? CHECK_ONLY : undefined}
                    />
                  );
                })}
              </div>
            ) : null}
          </fieldset>
        );
      })}
    </div>
  );
}

/**
 * Credential types an issuer will issue — named in words (§3.2, SCR-ACC-06
 * "choosing — issue"). Free text, unlike the item chooser: what an issuer
 * issues is its own credential and is not yet published anywhere to choose
 * from. Names only: the justification is one purpose and one legal basis for
 * all of them (D23, UXD-59), asked for once beside this list by
 * LegalBasisFields rather than again for every type.
 */
export function IssueTypesEditor({ value, onChange }: { value: IssueType[]; onChange: (next: IssueType[]) => void }) {
  const [name, setName] = useState("");
  const add = () => {
    if (!name.trim() || value.some((v) => v.name === name.trim())) return;
    onChange([...value, { name: name.trim() }]);
    setName("");
  };
  return (
    <div className="flex flex-col gap-3">
      {value.length ? (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {value.map((t) => (
            <li key={t.name} className="flex items-start justify-between gap-3 rounded-[10px] border border-grid px-3.5 py-2.5">
              <span className="text-[13.5px] leading-[1.55] text-body">{t.name}</span>
              <button
                type="button"
                onClick={() => onChange(value.filter((x) => x.name !== t.name))}
                className="ndi-plainlink text-[12.5px] font-medium text-accent"
                aria-label={`Remove ${t.name}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex flex-col gap-3 min-[761px]:flex-row min-[761px]:items-end">
        <label className={`${FIELD_BLOCK_CLASS} min-[761px]:flex-1`}>
          <span className={LABEL_CLASS}>Credential, in words</span>
          <input
            className={`${FIELD_CLASS} h-11`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder="For example: Training certificate"
          />
        </label>
        <div>
          <HairlineButton onClick={add} disabled={!name.trim()}>
            <Icon name="plus" size={14} strokeWidth={2.2} />
            Add type
          </HairlineButton>
        </div>
      </div>
    </div>
  );
}

/**
 * An issuer's one legal basis, and where it is written down (D23). Asked
 * once for every credential type in scope — the mandate a ministry has for
 * its employees, or a licence an operator holds — not once per type.
 */
export function LegalBasisFields({
  basis,
  reference,
  onBasis,
  onReference,
}: {
  basis: string;
  reference: string;
  onBasis: (v: string) => void;
  onReference: (v: string) => void;
}) {
  return (
    <div className="grid gap-3 min-[761px]:grid-cols-2">
      <label className={FIELD_BLOCK_CLASS}>
        <span className={LABEL_CLASS}>Legal basis</span>
        <input
          className={`${FIELD_CLASS} h-11`}
          value={basis}
          onChange={(e) => onBasis(e.target.value)}
          placeholder="For example: we run the course and keep the results"
        />
        <span className="text-[12.5px] leading-[1.5] text-faint">Why you can issue these — once, for all of them.</span>
      </label>
      <label className={FIELD_BLOCK_CLASS}>
        <span className={LABEL_CLASS}>Reference</span>
        <input
          className={`${FIELD_CLASS} h-11`}
          value={reference}
          onChange={(e) => onReference(e.target.value)}
          placeholder="An act, a licence or a registration number"
        />
      </label>
    </div>
  );
}

/**
 * The record a forced state-switcher face shows when the address names
 * nothing real: the bank's recognition to verify, which is the story's own.
 * One definition, so a new field on the record is added once rather than in
 * every screen's preview — the last change to the record broke three.
 */
export function sampleAccreditation(overrides: Partial<Accreditation> = {}): Accreditation {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: "acc-sample",
    orgId: "org-bob",
    orgName: "Partner Bank Ltd.",
    officerEmail: null,
    door: "RECOGNITION",
    capability: "verifier",
    purpose: "Confirming who a customer is when they open an account",
    legalBasis: "",
    legalBasisRef: "",
    agreementRef: "NDI/AGR/2024/003",
    ask: [
      { credential: "Citizen ID", item: "Full name", checkOnly: false },
      { credential: "Citizen ID", item: "Citizenship ID number", checkOnly: false },
      { credential: "Citizen ID", item: "Photo", checkOnly: false },
    ],
    issue: [],
    observed: null,
    state: "PROPOSED",
    replacesId: null,
    requestId: null,
    proposedBy: "tshering",
    proposedAt: today,
    requestedBy: null,
    requestedAt: null,
    recommendation: null,
    decidedBy: null,
    decidedAt: null,
    declineReason: null,
    declinedByOrg: false,
    withdrawal: null,
    acceptedName: null,
    acceptedAt: null,
    listedAt: null,
    expiresAt: null,
    publicIdentity: null,
    refusals: null,
    ...overrides,
  };
}
