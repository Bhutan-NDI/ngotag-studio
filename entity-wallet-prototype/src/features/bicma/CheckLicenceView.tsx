"use client";

import { useRouter } from "next/navigation";

import { AppShell } from "@/components/layout/AppShell";
import { GradientButton } from "@/components/ui/GradientButton";
import { HairlineButton } from "@/components/ui/HairlineButton";
import { DetailLayout } from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { SidePanel } from "@/components/ui/SidePanel";
import { Panel } from "@/components/ui/Panel";
import { SimulatedAction, SimulatedStep } from "@/components/ui/SimulatedStep";
import { StatusPill } from "@/components/ui/StatusPill";
import { Icon } from "@/components/ui/icons";
import { BANK_LICENCE_ITEMS, BANK_ORG, BANK_PURPOSE, licenceChecks } from "@/lib/bicma";
import type { PersonaId } from "@/lib/demoData";
import { useDemo } from "@/lib/demoStore";

import { fieldValue } from "./LicenceRequestsView";
import { formatMoment } from "./moment";
import { Facts, Release2Tag, SampleNote } from "./shared";

/**
 * Partner Bank checks a business customer's licence (later stage).
 *
 * THE ANSWER FIRST
 *
 * The clerk's question is "can I go ahead?", so the result leads with that
 * in words, then the four checks behind it, then the fields. The checks are
 * read again whenever the page is — against the Trust Registry and BICMA's
 * status list as they are now — so a licence suspended after it was shared
 * says so here without the bank asking again.
 */
export function CheckLicenceView() {
  const router = useRouter();
  const demo = useDemo();
  const { licenceRequests, heldCredentials, relations, organizations, accreditations, activeOrgId, requestLicence, setPersona, hydrated } = demo;

  const latest = licenceRequests[0];
  const licensees = organizations.filter((o) => heldCredentials.some((c) => c.orgId === o.id && c.licenceId));
  const approved = accreditations.some((a) => a.orgId === BANK_ORG && a.capability === "verifier" && a.state === "ACTIVE");

  if (!hydrated) {
    return (
      <AppShell>
        <div aria-hidden="true" className="h-96 animate-pulse rounded-[16px] border border-grid" />
      </AppShell>
    );
  }

  const openAs = (orgId: string) => {
    const root = relations.find((r) => r.orgId === orgId && r.isRootAuthority);
    if (!root) return;
    setPersona(root.personId as PersonaId);
    router.push("/wallet/licence-requests");
  };

  const checks = latest?.state === "SHARED" ? licenceChecks(demo, latest) : [];
  const good = checks.length > 0 && checks.every((c) => c.pass);
  const failing = checks.find((c) => !c.pass);
  const who = latest?.shared.find((a) => a.name === "Name of establishment")?.value ?? "This business";

  return (
    <AppShell>
      <DetailLayout
        width="full"
        header={<PageHeader crumbs={[{ label: "Partner Bank" }, { label: "Check a licence" }]} title="Check a licence" actions={<Release2Tag />} />}
        side={
          activeOrgId !== BANK_ORG ? undefined : latest?.state === "SHARED" ? (
            <SidePanel title="What the customer shared">
              <Facts rows={latest.shared.map((a) => ({ term: a.name, value: fieldValue(a.value) }))} />
              <p className="m-0 text-[12.5px] leading-[1.55] text-faint">
                The licence holds other fields too. The customer wasn&rsquo;t asked for them, so they aren&rsquo;t here.
              </p>
            </SidePanel>
          ) : (
            <SidePanel title="What you ask for">
              <ul className="m-0 flex list-none flex-col p-0">
                {BANK_LICENCE_ITEMS.map((item, i) => (
                  <li key={item} className={`py-2.5 text-[13.5px] text-body ${i > 0 ? "border-t border-subtle" : ""}`}>
                    {item}
                  </li>
                ))}
              </ul>
              <SampleNote />
            </SidePanel>
          )
        }
      >
        {activeOrgId !== BANK_ORG ? (
          <Panel>
            <p role="status" className="relative z-[4] m-0 text-[14px] text-body">
              This is Partner Bank&rsquo;s screen.
            </p>
          </Panel>
        ) : !latest || latest.state === "DECLINED" ? (
          <Panel>
            <div className="relative z-[4] flex flex-col gap-4">
              {latest ? (
                <p role="status" className="m-0 text-[14px] font-medium text-body">
                  The customer declined the last request. Nothing was shared.
                </p>
              ) : null}
              <p className="m-0 text-[14px] leading-[1.65] text-body">
                Ask a business customer to show its BICMA licence from its own Entity Wallet. You see only the fields under
                &ldquo;What you ask for&rdquo;, and whether the licence is in force today.
              </p>
              <Facts
                rows={[
                  { term: "Reason they see", value: BANK_PURPOSE },
                  { term: "Your approval", value: approved ? "Approved to verify" : "None yet — the request still goes through, and NDI's log marks it" },
                ]}
              />
              <div>
                <GradientButton onClick={() => requestLicence()}>{latest ? "Ask again" : "Ask for the licence"}</GradientButton>
              </div>
            </div>
          </Panel>
        ) : latest.state === "OPEN" ? (
          <>
            <Panel>
              <div className="relative z-[4] flex flex-col gap-3" role="status">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="m-0 font-display text-[17px] font-semibold text-strong">Waiting for the customer</h2>
                  <StatusPill status="received" label="Sent" />
                </div>
                <p className="m-0 text-[13.5px] leading-[1.6] text-muted">
                  The request is in the customer&rsquo;s wallet. This page shows the answer when they decide.
                </p>
              </div>
            </Panel>
            <SimulatedStep
              standsFor="the customer opening the request in its Entity Wallet"
              action={
                licensees.length ? (
                  licensees.map((o) => (
                    <SimulatedAction key={o.id} onClick={() => openAs(o.id)}>
                      Answer as {o.name}
                    </SimulatedAction>
                  ))
                ) : (
                  <SimulatedAction onClick={() => router.push("/sign-up")}>Sign up a licensee first</SimulatedAction>
                )
              }
            >
              {licensees.length ? "Only the customer can decide what it shares." : "No licensee holds a licence credential yet."}
            </SimulatedStep>
          </>
        ) : (
          <>
            <Panel>
              <div className="relative z-[4] flex flex-col gap-5">
                <div className="flex items-start gap-3" role="status">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full border-2"
                    style={{ borderColor: good ? "var(--ndi-success)" : "var(--ndi-danger)", color: good ? "var(--ndi-success)" : "var(--ndi-danger)" }}
                  >
                    <Icon name={good ? "check" : "close"} size={16} strokeWidth={2.6} />
                  </span>
                  <div className="flex flex-col gap-1">
                    <h2 className="m-0 font-display text-[19px] font-semibold leading-[1.3] text-strong">
                      {good ? `${who} holds a current licence` : `Don't rely on this licence`}
                    </h2>
                    <p className="m-0 text-[13.5px] leading-[1.6] text-muted">
                      {good ? "All four checks passed." : `${failing?.detail}.`} Shared {formatMoment(latest.at)}.
                      {!good && failing?.detail === "BICMA has revoked this credential"
                        ? " If the licence was renewed, the customer has a newer one. Ask again."
                        : ""}
                    </p>
                  </div>
                </div>
                <ul className="m-0 grid list-none gap-2 p-0 min-[641px]:grid-cols-2">
                  {checks.map((c) => (
                    <li key={c.label} className="flex items-start gap-2.5 rounded-[12px] border border-grid px-4 py-3">
                      <Icon
                        name={c.pass ? "check" : "close"}
                        size={14}
                        strokeWidth={2.6}
                        className="mt-[4px] flex-none"
                        style={{ color: c.pass ? "var(--ndi-success)" : "var(--ndi-danger)" }}
                      />
                      <span className="flex flex-col gap-0.5">
                        <span className="text-[13.5px] font-medium text-body">
                          {c.label}: {c.pass ? "yes" : "no"}
                        </span>
                        <span className="text-[12.5px] leading-[1.5] text-muted">{c.detail}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-subtle pt-4">
                  <HairlineButton onClick={() => requestLicence()}>Check another licence</HairlineButton>
                </div>
              </div>
            </Panel>
            {good ? (
              <SimulatedStep
                standsFor="BICMA suspending the licence later"
                action={
                  <SimulatedAction
                    onClick={() => {
                      setPersona("bicma");
                      router.push("/licences");
                    }}
                  >
                    Go to BICMA&rsquo;s licences
                  </SimulatedAction>
                }
              >
                Suspend it there and come back: this page changes without the bank asking again.
              </SimulatedStep>
            ) : null}
          </>
        )}
      </DetailLayout>
    </AppShell>
  );
}
