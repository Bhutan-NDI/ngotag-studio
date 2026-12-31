"use client";

import { StatusPill } from "@/components/ui/StatusPill";
import { Facts } from "@/features/bicma/shared";
import { draftFor } from "@/lib/demoData";
import { useBicma } from "@/lib/useBicma";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useScreenState } from "@/components/demo/screenState";
import { AppShell } from "@/components/layout/AppShell";
import { Dialog } from "@/components/ui/Dialog";
import { GradientButton } from "@/components/ui/GradientButton";
import { HairlineButton } from "@/components/ui/HairlineButton";
import { DetailLayout } from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { SidePanel, SideText } from "@/components/ui/SidePanel";
import { Panel } from "@/components/ui/Panel";
import { FIELD_BLOCK_CLASS, FIELD_CLASS, LABEL_CLASS } from "@/components/ui/formStyles";
import { Icon } from "@/components/ui/icons";
import { formatDate } from "@/features/controllership/scopeModel";
import { isNamedAdmin, roleIn, type ActivationCheck, type Designation } from "@/lib/demoData";
import { useDemo } from "@/lib/demoStore";
import { ROUND_TRIP_MS } from "@/lib/demoTiming";

import { BICMA_SAMPLE_DESIGNATION, CheckList, SAMPLE_DESIGNATION, kindPlural, kindsInWords } from "./shared";

/**
 * SCR-DSG-04 — Activation result. FLOW-ORG-02 step 3: turn a failed
 * activation into a specific action by a specific person (UN-19, UC-14).
 *
 * THE ONE SCREEN WHERE THE MECHANISM IS NAMED
 *
 * Everywhere else the authority reads outcomes. Here an engineer has to act
 * — add a did:ethr identity, grant an entitlement — and obscuring the
 * method would make the screen useless (UXD-19). So each failing check
 * shows what was observed and who resolves it: the organisation (its
 * identity, its set-up) or NDI (entitlements, an incumbent). E3's last
 * sentence — they add it themselves, NDI can't — isn't a disclaimer: it is
 * EW-FLOW5-SD/D12 made operational, and it stops NDI being asked to do the
 * one thing it must not.
 *
 * PASS AND FAIL NEVER BY COLOUR ALONE
 *
 * Every check carries the word Passed or Failed (SC 1.4.1), and the result
 * is announced to assistive technology (SC 4.1.3).
 *
 * SUCCESS IS NOT "WORKING"
 *
 * Switched on means designated, and nothing live: the success copy says so,
 * because "activated" is easily read as "businesses can verify now".
 *
 * NO PROMISED ROUTE
 *
 * E5 names the incumbent and says replacing it isn't supported yet — the
 * supersession flow doesn't exist, so the screen doesn't promise one. What
 * an administrator can do instead is withdraw this designation, with a
 * reason (A3), from here.
 *
 * Readable by the authority's OWNER too, for the checks they must resolve;
 * only an NDI administrator re-runs or withdraws.
 */
type Face = "live" | "default" | "loading" | "e1" | "e2" | "e3" | "e3_unseeded" | "e4" | "e5" | "success" | "offline";

const SAMPLE: Designation = { ...SAMPLE_DESIGNATION, state: "ACCEPTED", acceptedBy: "kesang" };

/** A full set of checks with one failing, for the forced error faces. */
function forcedChecks(fail: ActivationCheck["error"]): ActivationCheck[] {
  const base: ActivationCheck[] = [
    { id: "P2", label: "Accepted by the organisation, and NDI's access granted", pass: true, observed: null, resolver: null, error: null },
    { id: "P3", label: "Organisation set up — agent and wallet", pass: true, observed: null, resolver: null, error: null },
    { id: "P4", label: "Issuing identity is did:ethr on the national network", pass: true, observed: null, resolver: null, error: null },
    { id: "P5", label: "Entitlements: schema creation, issuance, verification", pass: true, observed: null, resolver: null, error: null },
    { id: "P6", label: "No other foundational issuer for these entity types", pass: true, observed: null, resolver: null, error: null },
  ];
  const at = { E1: 0, E2: 1, E3: 2, E4: 3, E5: 4 }[fail ?? "E1"];
  /* E1 shows AC-11's case: accepted, but the OWNER hasn't granted NDI's access. */
  const observed = { E1: "Accepted; NDI's access not granted", E2: "No agent or wallet", E3: "did:key", E4: "schemaCreate", E5: "Corporate Regulatory Authority" }[fail ?? "E1"];
  base[at] = { ...base[at], pass: false, observed, error: fail, resolver: fail === "E4" || fail === "E5" ? "NDI" : "authority" };
  return base;
}

export function ActivationResultView({ id }: { id: string }) {
  const router = useRouter();
  const { designations, organizations, currentPerson, rerunActivation, grantEntitlements, withdrawDesignation, hydrated } = useDemo();
  const forced = useScreenState("SCR-DSG-04", [
    "live",
    "default",
    "loading",
    "e1",
    "e2",
    "e3",
    "e3_unseeded",
    "e4",
    "e5",
    "success",
    "offline",
  ]) as Face;

  const bicma = useBicma();
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [reason, setReason] = useState("");

  const live = designations.find((x) => x.id === id);
  const d: Designation = live ?? (bicma ? { ...BICMA_SAMPLE_DESIGNATION, state: "ACCEPTED", acceptedBy: "bicma" } : SAMPLE);
  const org = organizations.find((o) => o.id === d.orgId);
  const admin = isNamedAdmin(currentPerson);
  const owner = org ? roleIn(org, currentPerson) === "Owner" : false;

  const forcedFail: ActivationCheck["error"] | null =
    forced === "e1" ? "E1" : forced === "e2" ? "E2" : forced === "e3" || forced === "e3_unseeded" ? "E3" : forced === "e4" ? "E4" : forced === "e5" ? "E5" : null;
  const checks: ActivationCheck[] | null = forcedFail
    ? forcedChecks(forcedFail)
    : forced === "default" || forced === "success"
      ? forcedChecks(null).map((c) => ({ ...c, pass: true, observed: null, resolver: null, error: null }))
      : d.checks;
  const failing = (checks ?? []).filter((c) => !c.pass);
  const active = forced === "success" || (forced === "live" && d.state === "ACTIVE");
  const face: Face = forced === "live" ? (running ? "loading" : active ? "success" : "default") : forced;
  const offline = face === "offline";

  const header = (
    <PageHeader
      crumbs={[
        { label: admin ? "NDI administration" : d.orgName },
        ...(admin ? [{ label: "Designations", href: "/admin/designations" }] : []),
        { label: "Activation" },
      ]}
      title="Activation result"
    />
  );

  if (!hydrated) {
    return (
      <AppShell>
        <div aria-hidden="true" className="h-96 animate-pulse rounded-[16px] border border-grid" />
      </AppShell>
    );
  }

  if (!admin && !owner) {
    return (
      <AppShell>
        <div className="flex w-full flex-col gap-5">
          {header}
          <Panel>
            <p role="status" className="relative z-[4] m-0 text-[14px] text-body">
              {currentPerson.platformRole === "root"
                ? "The root account doesn't run activation. NDI's platform administrators do."
                : "This is for NDI's administrators and the organisation's owner."}
            </p>
          </Panel>
        </div>
      </AppShell>
    );
  }

  const rerun = () => {
    setRunning(true);
    window.setTimeout(() => {
      rerunActivation(d.id);
      setRunning(false);
    }, ROUND_TRIP_MS);
  };

  /* What each failing check means, in SCR-DSG-04's words (UX-EW-02 §3.5). */
  const message = (c: ActivationCheck) => {
    switch (c.error) {
      case "E1":
        return `This designation is waiting for ${d.orgName} to accept it.`;
      case "E2":
        return `${d.orgName} hasn't finished setting up. They need to complete that before this can be switched on.`;
      case "E3":
        return forced === "e3_unseeded"
          ? `This organisation's issuing identity is on a network we can't resolve (did:ethr:unseeded). Don't activate — this will fail later, at issuance, looking like something else.`
          : `This organisation's issuing identity is ${c.observed}. A foundational issuer has to use did:ethr on the national network. ${d.orgName} adds this themselves — NDI can't do it for them.`;
      case "E4":
        return `${d.orgName} is missing: ${c.observed}. NDI grants these.`;
      case "E5": {
        /* The entity type the incumbent actually covers, not merely the first in scope. */
        const inc = designations.find((x) => x.orgName === c.observed && x.state === "ACTIVE");
        const overlap = d.entityTypes.find((k) => inc?.entityTypes.includes(k)) ?? d.entityTypes[0] ?? "company";
        return `${c.observed} is already the foundational issuer for ${kindPlural(overlap)}. Replacing it isn't supported yet.`;
      }
      default:
        return null;
    }
  };

  const copyDetails = () => {
    const text = [
      `Activation checks for ${d.orgName}${d.checkedAt ? ` (${d.checkedAt})` : ""}:`,
      ...(checks ?? []).map((c) => `${c.pass ? "Passed" : "Failed"} — ${c.label}${c.pass ? "" : `. Observed: ${c.observed}. Resolved by ${c.resolver === "NDI" ? "NDI" : "the organisation"}.`}`),
    ].join("\n");
    try {
      void navigator.clipboard?.writeText(text);
    } catch {
      /* Copying is a convenience; the details are on screen. */
    }
    setCopied(true);
  };

  return (
    <AppShell>
      <DetailLayout
        header={header}
        side={
          <SidePanel title="What NDI checks">
            <SideText>
              {d.orgName} · {kindsInWords(d.entityTypes)}. Before it switches on, NDI checks the organisation
              can actually do this. Each check says who resolves it if it fails.
            </SideText>
            {checks && face !== "loading" ? <CheckList checks={checks} /> : null}
            {d.checkedAt && face !== "loading" ? (
              <p className="m-0 text-[12.5px] text-faint">Last run {formatDate(d.checkedAt)}.</p>
            ) : null}
          </SidePanel>
        }
      >

        {offline ? (
          <p role="status" className="m-0 rounded-[12px] border border-grid px-4 py-3 text-[13px] text-body">
            The checks couldn&rsquo;t run. Nothing has changed — the designation stays pending. Try again
            when you&rsquo;re back.
          </p>
        ) : null}

        <Panel>
          <div className="relative z-[4] flex flex-col gap-4" aria-live="polite">
            {face === "loading" ? (
              <p role="status" className="m-0 text-[14px] text-body">
                Running the checks…
              </p>
            ) : face === "success" ? (
              <p role="status" className="m-0 flex items-start gap-2 text-[15px] font-medium text-strong">
                <Icon name="check" size={16} strokeWidth={2.4} className="mt-[3px] flex-none" style={{ color: "var(--ndi-success)" }} />
                {d.orgName} is designated. Nothing is live yet — {bicma && organizations.some((o) => o.id === d.orgId && o.memberIds.includes(currentPerson.id)) ? "you" : "they"} need to agree what people will be asked,
                for each {bicma ? "type of licence" : "kind of business"}.
              </p>
            ) : failing.length ? (
              <p role="status" className="m-0 text-[14px] text-body">
                {failing.length === 1 ? "One check failed." : `${failing.length} checks failed.`} Nothing has been switched on.
              </p>
            ) : checks ? (
              <p role="status" className="m-0 text-[14px] text-body">
                Every check passes.
              </p>
            ) : (
              <p role="status" className="m-0 text-[14px] text-body">
                The checks haven&rsquo;t run yet. They run when the organisation accepts.
              </p>
            )}

            {face === "success" && d.registryListing ? (
              <section aria-labelledby="dsg-registry" className="flex flex-col gap-1 rounded-[12px] border border-[var(--ndi-mint-40)] px-4 py-3.5" style={{ background: "var(--ndi-mint-08)" }}>
                <h2 id="dsg-registry" className="m-0 flex flex-wrap items-center justify-between gap-2 font-display text-[15px] font-semibold text-strong">
                  NDI Trust Registry
                  <StatusPill status="active" label="Listed" />
                </h2>
                <Facts
                  rows={[
                    { term: "Name", value: d.registryListing.name },
                    { term: "Public identity", value: <span className="break-all font-mono text-[12.5px]">{d.registryListing.did}</span> },
                    { term: "Listed as", value: `Issuer of the ${d.entityTypes.map((k) => draftFor(k).credential).join(" and the ")}` },
                    { term: "Listed on", value: formatDate(d.registryListing.listedAt) },
                  ]}
                />
                <p className="m-0 text-[12.5px] leading-[1.55] text-muted">
                  The identity was made in {d.orgName}&rsquo;s own session when it registered. Anyone who receives one of its
                  credentials checks it against this listing.
                </p>
              </section>
            ) : null}
            {failing.map((c) => (
              <div key={c.id} role="alert" className="flex flex-col gap-1.5 rounded-[12px] border px-4 py-3" style={{ borderColor: "var(--ndi-danger)" }}>
                <p className="m-0 text-[13.5px] leading-[1.6] text-body">{message(c)}</p>
                {c.error === "E4" && admin ? (
                  <div>
                    <HairlineButton
                      disabled={offline || running}
                      onClick={() => grantEntitlements(d.orgId)}
                    >
                      Grant them
                    </HairlineButton>
                  </div>
                ) : null}
                {c.error === "E1" ? (
                  <Link className="ndi-plainlink text-[12.5px] font-medium text-accent" href={`/admin/designations/${d.id}`}>
                    View the acceptance status
                  </Link>
                ) : null}
                {c.error === "E5" ? (
                  <div className="flex flex-wrap items-center gap-3">
                    {(() => {
                      const inc = designations.find((x) => x.orgName === c.observed && x.state === "ACTIVE");
                      return inc ? (
                        <Link className="ndi-plainlink text-[12.5px] font-medium text-accent" href={`/admin/designations/${inc.id}`}>
                          View the incumbent
                        </Link>
                      ) : null;
                    })()}
                  </div>
                ) : null}
              </div>
            ))}

            <div className="flex flex-wrap gap-2.5 border-t border-subtle pt-4">
              {face === "success" ? (
                <GradientButton onClick={() => router.push(admin ? "/admin/designations" : "/authority")}>Continue</GradientButton>
              ) : admin ? (
                <GradientButton onClick={rerun} disabled={offline || running}>
                  <Icon name="refresh" size={15} strokeWidth={2.2} />
                  {running ? "Running…" : "Re-run checks"}
                </GradientButton>
              ) : null}
              {failing.length ? (
                <HairlineButton onClick={copyDetails}>{copied ? "Copied" : "Copy details for the authority"}</HairlineButton>
              ) : null}
              {admin ? (
                <HairlineButton onClick={() => router.push(`/admin/designations/${d.id}`)}>View the designation</HairlineButton>
              ) : null}
              {/* A3 — an ACCEPTED designation doesn't lapse, so one that can't
                  go ahead (an E5 overlap, an abandoned set-up) is withdrawn. */}
              {admin && live && d.state === "ACCEPTED" && face !== "success" ? (
                <HairlineButton disabled={offline || running} onClick={() => setWithdrawing(true)}>
                  Withdraw this designation
                </HairlineButton>
              ) : null}
            </div>
          </div>
        </Panel>

        <Dialog
          open={withdrawing}
          onClose={() => setWithdrawing(false)}
          tone="danger"
          title="Withdraw this designation?"
          lead={`It ends here and is kept on record with your reason. ${d.orgName} is told: "NDI has withdrawn this designation: <your reason>."`}
          confirmLabel="Withdraw it"
          confirmDisabled={!reason.trim()}
          onConfirm={() => {
            const r = withdrawDesignation(d.id, reason);
            setWithdrawing(false);
            if (r.ok) router.push("/admin/designations");
          }}
        >
          <label className={FIELD_BLOCK_CLASS}>
            <span className={LABEL_CLASS}>Reason</span>
            <textarea className={`${FIELD_CLASS} resize-y py-3`} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
        </Dialog>
      </DetailLayout>
    </AppShell>
  );
}
