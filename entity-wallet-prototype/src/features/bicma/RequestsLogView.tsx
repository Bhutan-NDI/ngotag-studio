"use client";

import Link from "next/link";
import { useState } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { DetailLayout } from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { SidePanel, SideText } from "@/components/ui/SidePanel";
import { Panel } from "@/components/ui/Panel";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SimulatedAction, SimulatedStep } from "@/components/ui/SimulatedStep";
import { StatusPill } from "@/components/ui/StatusPill";
import { BANK_ORG } from "@/lib/bicma";
import { isPlatformAdmin } from "@/lib/demoData";
import { useDemo } from "@/lib/demoStore";

import { formatMoment } from "./moment";

/**
 * What the capability gate recorded — observe mode (EW-FLOW4-SD §10).
 *
 * LOGGED, NOT REFUSED
 *
 * In the first release every request goes through. The gate writes down who
 * asked, for what, and whether that organisation had an approval, so NDI
 * knows who would stop working before approvals are enforced. Every row says
 * the request went through; the ones that would have been refused say so in
 * the same breath, because the difference between those two is the whole
 * point of the page.
 *
 * THE SCOPE IS KEPT, NOT COMPARED
 *
 * An approval's list of items is recorded (D28). A request from an approved
 * organisation that asks for more is not marked, and the page says that
 * plainly rather than letting a clean row read as "within scope".
 */
export function RequestsLogView() {
  const { gateLog, accreditations, currentPerson, sendObservedRequest, hydrated } = useDemo();
  const [show, setShow] = useState<"all" | "unapproved">("all");

  const rows = show === "all" ? gateLog : gateLog.filter((g) => g.wouldRefuse);
  const without = gateLog.filter((g) => g.wouldRefuse).length;
  const bankApproved = accreditations.some((a) => a.orgId === BANK_ORG && a.capability === "verifier" && a.state === "ACTIVE");

  if (!hydrated) {
    return (
      <AppShell>
        <div aria-hidden="true" className="h-96 animate-pulse rounded-[16px] border border-grid" />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <DetailLayout
        split="list"
        width="full"
        header={<PageHeader crumbs={[{ label: "NDI administration" }, { label: "Requests log" }]} title="Requests log" />}
        side={
          isPlatformAdmin(currentPerson) ? (
            <>
              <SidePanel title="How to read this log">
                <SideText>
                  Every request an organisation sends is recorded here and goes through. Nothing is refused in the first release. A
                  request from an organisation with no approval is marked, so you can approve it before approvals are enforced.
                </SideText>
                <SideText>
                  &ldquo;Approved&rdquo; means the organisation holds an approval to verify. What it asked for is not compared with the
                  list in its approval in the first release.
                </SideText>
              </SidePanel>
              <SimulatedStep
                standsFor="a customer walking into Partner Bank"
                action={
                  <SimulatedAction
                    onClick={() =>
                      sendObservedRequest(
                        BANK_ORG,
                        "Identity check for a new customer",
                        bankApproved
                          ? ["Full name", "Citizenship ID number"]
                          : ["Full name", "Citizenship ID number", "Date of birth", "Permanent address"],
                      )
                    }
                  >
                    Send a request from Partner Bank
                  </SimulatedAction>
                }
              >
                {bankApproved
                  ? "Partner Bank is approved, so its next request is logged as approved."
                  : "Partner Bank has no approval yet, so its next request is logged and marked."}
              </SimulatedStep>
            </>
          ) : undefined
        }
      >
        {!isPlatformAdmin(currentPerson) ? (
          <Panel>
            <p role="status" className="relative z-[4] m-0 text-[14px] text-body">
              Only NDI&rsquo;s platform administrators see this.
            </p>
          </Panel>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedControl
                label="Which requests to show"
                value={show}
                onChange={setShow}
                segments={[
                  { value: "all", label: `All (${gateLog.length})` },
                  { value: "unapproved", label: `Without approval (${without})` },
                ]}
              />
              <Link href="/admin/accreditations" className="ndi-plainlink text-[13px] font-medium text-accent">
                Open accreditations
              </Link>
            </div>

            <Panel padded={false}>
              {rows.length === 0 ? (
                <EmptyState icon="fileText" title="No requests to show" message="Requests appear here as organisations send them." />
              ) : (
                <ul className="relative z-[4] m-0 list-none p-0" aria-live="polite">
                  {rows.map((g, i) => (
                    <li
                      key={g.id}
                      className={`flex flex-col gap-2.5 px-5 py-4 min-[761px]:flex-row min-[761px]:items-start min-[761px]:justify-between ${i > 0 ? "border-t border-subtle" : ""}`}
                    >
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-[14px] font-medium text-body">
                          {g.orgName} · {g.what}
                        </span>
                        <span className="text-[12.5px] leading-[1.55] text-muted">Asked for: {g.items.join(", ")}</span>
                        <span className="text-[12.5px] text-faint">{formatMoment(g.at)}</span>
                      </span>
                      <span className="flex flex-none flex-col gap-1 min-[761px]:items-end">
                        <StatusPill
                          status={g.wouldRefuse ? "suspended" : "allowed"}
                          label={g.wouldRefuse ? "Went through — no approval" : "Went through — approved"}
                        />
                        {g.wouldRefuse ? (
                          <span className="text-[12px] text-faint">Would be refused once approvals are enforced</span>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </>
        )}
      </DetailLayout>
    </AppShell>
  );
}
