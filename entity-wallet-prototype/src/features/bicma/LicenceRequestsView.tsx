"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { GradientButton } from "@/components/ui/GradientButton";
import { HairlineButton } from "@/components/ui/HairlineButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { SimulatedAction, SimulatedStep } from "@/components/ui/SimulatedStep";
import { StatusPill } from "@/components/ui/StatusPill";
import { Icon } from "@/components/ui/icons";
import { formatDate } from "@/features/controllership/scopeModel";
import { useDemo } from "@/lib/demoStore";

import { formatMoment } from "./moment";
import { Release2Tag } from "./shared";

/**
 * The licensee decides what a verifier sees (later stage, ADR-003).
 *
 * WHAT GOES, AND WHAT STAYS, BEFORE THE BUTTON
 *
 * The licence credential's fields are disclosed one by one, so the screen
 * lists the values that would be sent and, beside them, the fields that
 * would not. The second list is what makes the first believable: a licensee
 * used to handing over a photocopy has never been able to keep anything
 * back.
 */
export const fieldValue = (value: string) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? formatDate(value) : value);

export function LicenceRequestsView() {
  const router = useRouter();
  const { licenceRequests, heldCredentials, activeOrgId, organizations, relations, currentPerson, answerLicenceRequest, setPersona, hydrated } = useDemo();
  const [failed, setFailed] = useState(false);
  const [justAnswered, setJustAnswered] = useState<string | null>(null);

  const org = organizations.find((o) => o.id === activeOrgId);
  const held = heldCredentials.find((c) => c.orgId === activeOrgId && c.licenceId && !c.supersededBy);
  const acts = relations.some((r) => r.orgId === activeOrgId && r.personId === currentPerson.id && r.state === "ACTIVE");
  const open = licenceRequests.filter((r) => r.state === "OPEN");
  const past = licenceRequests.filter((r) => r.orgId === activeOrgId);

  if (!hydrated) {
    return (
      <AppShell>
        <div aria-hidden="true" className="h-96 animate-pulse rounded-[16px] border border-grid" />
      </AppShell>
    );
  }

  const answer = (id: string, share: boolean) => {
    const r = answerLicenceRequest(id, share);
    setFailed(!r.ok);
    if (r.ok) setJustAnswered(id);
  };

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-[900px] flex-col gap-5">
        <PageHeader crumbs={[{ label: org?.name ?? "Wallet" }, { label: "Requests to share" }]} title="Requests to share" actions={<Release2Tag />} />
        {failed ? (
          <p role="alert" className="m-0 rounded-[12px] border px-4 py-3 text-[13.5px] text-body" style={{ borderColor: "var(--ndi-warning)" }}>
            That didn&rsquo;t go through, and nothing was shared. Try again.
          </p>
        ) : null}

        {justAnswered ? (
          <>
            <p role="status" className="m-0 flex items-center gap-2 rounded-[12px] border border-[var(--ndi-mint-40)] px-4 py-3 text-[13.5px] text-body" style={{ background: "var(--ndi-mint-08)" }}>
              <Icon name="check" size={14} strokeWidth={2.4} className="text-accent" />
              {licenceRequests.find((r) => r.id === justAnswered)?.state === "SHARED"
                ? "Shared. Partner Bank has only the fields listed, and can check them for itself."
                : "Declined. Nothing was shared, and Partner Bank has been told."}
            </p>
            <SimulatedStep
              standsFor="Partner Bank's own screen"
              action={
                <SimulatedAction
                  onClick={() => {
                    setPersona("yeshey");
                    router.push("/verification/licence");
                  }}
                >
                  See what Partner Bank sees
                </SimulatedAction>
              }
            >
              In the product each would be on their own screen.
            </SimulatedStep>
          </>
        ) : null}

        {open.map((r) => {
          const goes = (held?.attributes ?? []).filter((a) => r.asked.includes(a.name));
          const stays = (held?.attributes ?? []).filter((a) => !r.asked.includes(a.name));
          return (
            <Panel key={r.id}>
              <div className="relative z-[4] flex flex-col gap-5">
                <div className="flex flex-col gap-1">
                  <h2 className="m-0 font-display text-[18px] font-semibold text-strong">{r.verifierName} wants to check your licence</h2>
                  <p className="m-0 max-w-[62ch] text-[13.5px] leading-[1.6] text-muted">Its reason: {r.purpose}.</p>
                </div>
                {!held ? (
                  <p role="status" className="m-0 text-[13.5px] text-body">
                    {org?.name ?? "This organisation"} doesn&rsquo;t hold a licence credential, so there is nothing to share.
                  </p>
                ) : (
                  <div className="grid gap-5 min-[761px]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                    <div className="flex flex-col gap-2">
                      <h3 className="m-0 text-[13.5px] font-semibold text-strong">What it will see</h3>
                      <dl className="m-0 flex flex-col rounded-[12px] border border-[var(--ndi-mint-40)] px-4 py-1.5" style={{ background: "var(--ndi-mint-08)" }}>
                        {goes.map((a, i) => (
                          <div key={a.name} className={`flex flex-col gap-0.5 py-2 ${i > 0 ? "border-t border-subtle" : ""}`}>
                            <dt className="text-[12.5px] text-muted">{a.name}</dt>
                            <dd className="m-0 text-[14px] font-medium text-strong">{fieldValue(a.value)}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                    <div className="flex flex-col gap-2">
                      <h3 className="m-0 text-[13.5px] font-semibold text-strong">What stays with you</h3>
                      <ul className="m-0 flex list-none flex-col gap-2 rounded-[12px] border border-grid px-4 py-3">
                        {stays.map((a) => (
                          <li key={a.name} className="flex items-center gap-2 text-[13.5px] text-body">
                            <Icon name="lockRounded" size={13} strokeWidth={2} className="flex-none text-faint" />
                            {a.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
                {held?.status === "suspended" ? (
                  <p role="status" className="m-0 rounded-[12px] border px-4 py-3 text-[13px] leading-[1.6] text-body" style={{ borderColor: "var(--ndi-warning)" }}>
                    BICMA has suspended this licence. You can still share it, and {r.verifierName} will see that it is suspended.
                  </p>
                ) : null}
                {!acts ? (
                  <p role="status" className="m-0 text-[13.5px] text-body">
                    Only someone who acts for {org?.name ?? "this organisation"} can answer this.
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2.5 border-t border-subtle pt-4">
                  <GradientButton disabled={!acts || !held} onClick={() => answer(r.id, true)}>
                    Share these {goes.length || ""} fields
                  </GradientButton>
                  <HairlineButton disabled={!acts} onClick={() => answer(r.id, false)}>
                    Decline
                  </HairlineButton>
                </div>
              </div>
            </Panel>
          );
        })}

        {open.length === 0 && past.length === 0 ? (
          <Panel padded={false}>
            <EmptyState icon="send" title="Nobody is asking for your licence" message="When a bank or an agency asks to check it, the request shows here." />
          </Panel>
        ) : null}
        {open.length === 0 && !justAnswered ? (
          <SimulatedStep
            standsFor="opening an account at Partner Bank"
            action={
              <SimulatedAction
                onClick={() => {
                  setPersona("yeshey");
                  router.push("/verification/licence");
                }}
              >
                Go to Partner Bank&rsquo;s screen
              </SimulatedAction>
            }
          >
            Partner Bank starts a request from its own screen.
          </SimulatedStep>
        ) : null}

        {past.length ? (
          <section aria-labelledby="shared-past" className="flex flex-col gap-3">
            <h2 id="shared-past" className="m-0 font-display text-[16px] font-semibold text-strong">
              Answered
            </h2>
            <Panel padded={false}>
              <ul className="relative z-[4] m-0 list-none p-0">
                {past.map((r, i) => (
                  <li key={r.id} className={`flex flex-wrap items-start justify-between gap-3 px-5 py-3.5 ${i > 0 ? "border-t border-subtle" : ""}`}>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-[13.5px] font-medium text-body">{r.verifierName}</span>
                      <span className="text-[12.5px] text-muted">
                        {r.state === "SHARED" ? `Shared: ${r.shared.map((x) => x.name).join(", ")}` : "Nothing was shared"}
                      </span>
                      <span className="text-[12px] text-faint">{formatMoment(r.at)}</span>
                    </span>
                    <StatusPill status={r.state === "SHARED" ? "shared" : "declined"} label={r.state === "SHARED" ? "Shared" : "Declined"} />
                  </li>
                ))}
              </ul>
            </Panel>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}
