"use client";

import { useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { Dialog } from "@/components/ui/Dialog";
import { HairlineButton } from "@/components/ui/HairlineButton";
import { DetailLayout } from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { SidePanel, SideText } from "@/components/ui/SidePanel";
import { Panel } from "@/components/ui/Panel";
import { StatusPill } from "@/components/ui/StatusPill";
import { FIELD_BLOCK_CLASS, FIELD_CLASS, LABEL_CLASS } from "@/components/ui/formStyles";
import { formatDate } from "@/features/controllership/scopeModel";
import { BICMA_ORG, type LicenceAction } from "@/lib/bicma";
import { roleIn, type LicenceRecord } from "@/lib/demoData";
import { useDemo } from "@/lib/demoStore";

import { Facts, Release2Tag, SampleNote } from "./shared";

/**
 * BICMA's licence records, and what its decisions do to the credential
 * (ADR-004). Later stage.
 *
 * The records are BICMA's own: in the product this is BICMA's system, which
 * tells the platform when a licence changes. The page stands in for it so
 * the room can see one decision travel — BICMA suspends, the licensee's
 * credential shows it, and the next check fails — with nobody at NDI
 * involved.
 *
 * Suspending can be undone and the same credential works again. Revoking
 * can't. Renewing issues a new credential and then revokes the old one.
 */
const WORDS: Record<LicenceAction, { button: string; title: (n: string) => string; lead: string; consequences: string[]; confirm: string; done: string }> = {
  suspend: {
    button: "Suspend",
    title: (n) => `Suspend ${n}'s licence?`,
    lead: "Its licence credential shows as suspended from this moment.",
    consequences: ["Anyone checking it is told it is suspended", "You can reinstate it, and the same credential works again"],
    confirm: "Suspend the licence",
    done: "suspended",
  },
  reinstate: {
    button: "Reinstate",
    title: (n) => `Reinstate ${n}'s licence?`,
    lead: "Its credential works again as it is. Nothing new is issued.",
    consequences: [],
    confirm: "Reinstate it",
    done: "reinstated",
  },
  renew: {
    button: "Renew",
    title: (n) => `Renew ${n}'s licence?`,
    lead: "A new credential with the new end date goes to its wallet, and the old one is revoked.",
    consequences: ["The licensee does nothing — it arrives by itself"],
    confirm: "Renew it",
    done: "renewed",
  },
  revoke: {
    button: "Revoke",
    title: (n) => `Revoke ${n}'s licence?`,
    lead: "Its licence credential stops being valid, for good.",
    consequences: ["Anyone checking the credential is told it is revoked", "This can't be undone — a new licence would need a new credential"],
    confirm: "Revoke the licence",
    done: "revoked",
  },
};

export function LicencesView() {
  const { licenceRecords, organizations, heldCredentials, currentPerson, changeLicence, hydrated } = useDemo();
  const [asking, setAsking] = useState<{ id: string; action: LicenceAction } | null>(null);
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const org = organizations.find((o) => o.id === BICMA_ORG);
  const owner = roleIn(org, currentPerson) === "Owner";
  const target = licenceRecords.find((r) => r.id === asking?.id);
  const words = asking ? WORDS[asking.action] : null;
  const needsReason = asking?.action === "suspend" || asking?.action === "revoke";

  if (!hydrated) {
    return (
      <AppShell>
        <div aria-hidden="true" className="h-96 animate-pulse rounded-[16px] border border-grid" />
      </AppShell>
    );
  }

  const issued = licenceRecords.filter((r) => r.orgId);
  const notYet = licenceRecords.filter((r) => !r.orgId);
  const pill = (r: LicenceRecord) =>
    r.status === "ACTIVE" ? { status: "active", label: "In force" } : r.status === "SUSPENDED" ? { status: "suspended", label: "Suspended" } : { status: "revoked", label: "Revoked" };

  const card = (r: LicenceRecord) => {
    const p = pill(r);
    const credentials = heldCredentials.filter((c) => c.licenceId === r.id);
    const actions: LicenceAction[] = r.status === "ACTIVE" ? ["suspend", "renew", "revoke"] : r.status === "SUSPENDED" ? ["reinstate", "revoke"] : [];
    return (
      <Panel key={r.id}>
        <div className="relative z-[4] flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <h3 className="m-0 font-display text-[17px] font-semibold text-strong">{r.establishment}</h3>
              <p className="m-0 font-mono text-[12.5px] text-muted">{r.number}</p>
            </div>
            <StatusPill status={p.status} label={p.label} />
          </div>
          {r.statusReason ? <p className="m-0 text-[13px] text-body">Reason: {r.statusReason}</p> : null}
          <Facts
            rows={[
              { term: "Type of licence", value: `${r.licenceType}${r.licenceClass ? `, ${r.licenceClass}` : ""}` },
              { term: "Area of operation", value: r.area },
              { term: "Valid till", value: formatDate(r.validTill) },
              {
                term: "Credential",
                value: credentials.length ? `Issued to its Entity Wallet${credentials.length > 1 ? ` — ${credentials.length} so far${r.status === "REVOKED" ? "" : ", the latest one in use"}` : ""}` : "Not issued yet",
              },
            ]}
          />
          <details className="text-[12.5px] text-muted">
            <summary className="cursor-pointer">History</summary>
            <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0">
              {r.history.map((h, i) => (
                <li key={i}>
                  {formatDate(h.at)} — {h.text}
                </li>
              ))}
            </ul>
          </details>
          {actions.length ? (
            <div className="flex flex-wrap gap-2.5 border-t border-subtle pt-4">
              {actions.map((a) => (
                <HairlineButton
                  key={a}
                  disabled={!owner}
                  onClick={() => {
                    setReason("");
                    setNotice(null);
                    setAsking({ id: r.id, action: a });
                  }}
                >
                  {WORDS[a].button}
                </HairlineButton>
              ))}
            </div>
          ) : null}
        </div>
      </Panel>
    );
  };

  return (
    <AppShell>
      <DetailLayout
        header={<PageHeader crumbs={[{ label: org?.name ?? "BICMA" }, { label: "Licences" }]} title="Licences" actions={<Release2Tag />} />}
        side={
          <>
            <SidePanel title="How this works">
              <SideText>
                Your own licence records decide everything here. When a licence changes, its credential changes with it and nobody at
                NDI is involved.
              </SideText>
              <SampleNote>
                Prototype: this page stands in for your licensing system, which would tell the platform about a change itself. The
                licensees and the licence fields are samples.
              </SampleNote>
            </SidePanel>
            {notYet.length ? (
              <section aria-labelledby="lic-other" className="flex flex-col gap-3">
                <h2 id="lic-other" className="m-0 font-display text-[16px] font-semibold text-strong">
                  In your records, not on the platform yet
                </h2>
                <Panel padded={false}>
                  <ul className="relative z-[4] m-0 list-none p-0">
                    {notYet.map((r, i) => {
                      const p = pill(r);
                      return (
                        <li key={r.id} className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 ${i > 0 ? "border-t border-subtle" : ""}`}>
                          <span className="flex min-w-0 flex-col gap-0.5">
                            <span className="text-[14px] font-medium text-body">{r.establishment}</span>
                            <span className="text-[12.5px] text-faint">
                              <span className="font-mono">{r.number}</span> · {r.licenceType}
                            </span>
                          </span>
                          <StatusPill status={p.status} label={p.label} />
                        </li>
                      );
                    })}
                  </ul>
                </Panel>
              </section>
            ) : null}
          </>
        }
      >
        {!owner ? (
          <p role="status" className="m-0 rounded-[12px] border border-grid px-4 py-3 text-[13px] text-body">
            Only BICMA&rsquo;s owner on the platform can change a licence here.
          </p>
        ) : null}
        {notice ? (
          <p role="status" className="m-0 rounded-[12px] border border-[var(--ndi-mint-40)] px-4 py-3 text-[13.5px] text-body" style={{ background: "var(--ndi-mint-08)" }}>
            {notice}
          </p>
        ) : null}

        <section aria-labelledby="lic-issued" className="flex flex-col gap-3">
          <h2 id="lic-issued" className="m-0 font-display text-[16px] font-semibold text-strong">
            Issued as credentials
          </h2>
          {issued.length ? (
            issued.map(card)
          ) : (
            <Panel>
              <p className="relative z-[4] m-0 text-[13.5px] leading-[1.6] text-muted">
                None yet. A licensee gets its credential when it signs up and your records confirm who holds the licence.
              </p>
            </Panel>
          )}
        </section>

        <Dialog
          open={asking !== null}
          onClose={() => setAsking(null)}
          tone={asking?.action === "revoke" ? "danger" : "default"}
          title={words && target ? words.title(target.establishment.replace(/ (Pvt\. )?Ltd\.$/, "")) : ""}
          lead={words?.lead}
          consequences={words?.consequences}
          heading="What happens"
          confirmLabel={words?.confirm ?? "Confirm"}
          confirmDisabled={needsReason && !reason.trim()}
          onConfirm={() => {
            if (!asking || !target || !words) return;
            const r = changeLicence(asking.id, asking.action, reason);
            setAsking(null);
            setNotice(r.ok ? `${target.establishment}'s licence is ${words.done}. Its credential already shows it.` : "That didn't go through. Nothing has changed.");
          }}
        >
          {needsReason ? (
            <label className={FIELD_BLOCK_CLASS}>
              <span className={LABEL_CLASS}>Reason, for your records</span>
              <textarea className={`${FIELD_CLASS} resize-y py-3`} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: annual fee not paid" />
            </label>
          ) : null}
        </Dialog>
      </DetailLayout>
    </AppShell>
  );
}
