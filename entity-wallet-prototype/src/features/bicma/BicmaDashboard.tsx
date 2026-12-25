"use client";

import Link from "next/link";

import { GradientButton } from "@/components/ui/GradientButton";
import { Panel } from "@/components/ui/Panel";
import { StatusPill } from "@/components/ui/StatusPill";
import { WaveBanner } from "@/components/ui/WaveBanner";
import { Icon } from "@/components/ui/icons";
import { PendingApprovalNotice } from "@/features/accreditation/PendingApprovalNotice";
import { ResponsibilityGate } from "@/features/appointment/ResponsibilityGate";
import { DesignationNotice } from "@/features/designation/DesignationNotice";
import { kindTitle } from "@/features/designation/shared";
import { BANK_ORG, BICMA_ORG, licenceName } from "@/lib/bicma";
import { NDI_ORG, isLicenceKind } from "@/lib/demoData";
import { useDemo } from "@/lib/demoStore";

import { Release2Tag } from "./shared";

/**
 * The dashboards of the first release, one per organisation.
 *
 * Each answers one question — what is next, and whose move is it. NDI's
 * shows the whole path, because it is the one organisation that waits on
 * everyone else's.
 */
interface Step {
  title: string;
  detail: string;
  done: boolean;
  href?: string;
}

function Path({ title, steps, release2 }: { title: string; steps: Step[]; release2?: boolean }) {
  const next = steps.findIndex((s) => !s.done);
  return (
    <Panel>
      <div className="relative z-[4] flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="m-0 font-display text-[16px] font-semibold text-strong">{title}</h2>
          {release2 ? <Release2Tag /> : null}
        </div>
        <ol className="m-0 flex list-none flex-col p-0">
          {steps.map((s, i) => (
            <li key={s.title} className={`flex items-start gap-3 py-3 ${i > 0 ? "border-t border-subtle" : ""}`}>
              <span
                className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full border"
                style={{ borderColor: s.done ? "var(--ndi-success)" : "var(--border-grid)" }}
              >
                {s.done ? <Icon name="check" size={12} strokeWidth={2.6} style={{ color: "var(--ndi-success)" }} /> : <span className="font-mono text-[11px] text-muted">{i + 1}</span>}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[13.5px] font-medium text-body">
                  {s.title}
                  <span className="sr-only">{s.done ? " — done" : " — not done"}</span>
                </span>
                <span className="text-[12.5px] leading-[1.55] text-muted">{s.detail}</span>
              </span>
              {i === next && s.href ? (
                <Link href={s.href} className="ndi-plainlink flex-none text-[12.5px] font-medium text-accent">
                  Open
                </Link>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </Panel>
  );
}

export function BicmaDashboard({ name }: { name: string }) {
  const { activeOrgId, organizations, orgInvitations, designations, adoptions, accreditations, gateLog, heldCredentials, licenceRequests, currentPerson } = useDemo();
  const org = organizations.find((o) => o.id === activeOrgId);
  const inv = orgInvitations.find((i) => i.kind === "O" && i.designation);
  const dsg = designations.find((d) => d.orgId === BICMA_ORG);
  const adopted = (["isp", "cable_operator"] as const).filter((k) => adoptions.some((a) => a.orgId === BICMA_ORG && a.entityType === k && a.state === "ACTIVE"));
  const bank = accreditations.find((a) => a.orgId === BANK_ORG && a.capability === "verifier" && ["PROPOSED", "PENDING_ACCEPTANCE", "LISTING", "ACTIVE"].includes(a.state));
  const open = licenceRequests.filter((r) => r.state === "OPEN").length;
  const greet = (
    <>
      Welcome back, <span className="ndi-wave-text ndi-wave-tight">{name}</span>
    </>
  );
  const action = (href: string, label: string) => (
    <Link href={href}>
      <GradientButton>
        {label}
        <Icon name="arrowRight" size={15} strokeWidth={2} />
      </GradientButton>
    </Link>
  );

  if (activeOrgId === NDI_ORG) {
    const approved = Boolean(inv && inv.state !== "PENDING_APPROVAL" && inv.approvedBy);
    const active = dsg?.state === "ACTIVE";
    /* The one thing this administrator can do now. Waiting on BICMA is
       nobody's move here, so the button goes to what NDI can do meanwhile. */
    const move = !inv
      ? action("/admin/invitations/new", "Propose BICMA")
      : inv.state === "PENDING_APPROVAL"
        ? inv.invitedBy === currentPerson.id
          ? action("/admin/invitations", "See the invitation")
          : action("/admin/approvals", "Review the proposal")
        : !bank
          ? action("/admin/accreditations", "Approve a verifier")
          : bank.state === "PROPOSED"
            ? action("/admin/accreditations", "Open accreditations")
            : action("/admin/requests-log", "Open the requests log");
    return (
      <div className="flex flex-col gap-5">
        <WaveBanner
          eyebrow="— Bhutan NDI"
          title={greet}
          lead="The first release: BICMA as the one authority, for Internet service providers and cable television operators, and verifiers approved while the platform watches."
          action={move}
        />
        <div className="grid items-start gap-5 min-[1001px]:grid-cols-2">
          <Path
            title="BICMA"
            steps={[
              { title: "Proposed", detail: inv ? `By ${inv.invitedBy === "tshering" ? "Kinzang Dorji" : "Tshendu"}, with its licence types and legal basis` : "One administrator proposes it", done: Boolean(inv), href: "/admin/invitations/new" },
              { title: "Approved by a second administrator", detail: approved ? "The invitation has gone to its official" : "Nothing is sent until then", done: approved, href: "/admin/approvals" },
              { title: "Accepted, and registered by BICMA itself", detail: dsg ? "Its public identity was made in its own session" : "Its official accepts with their Bhutan NDI Wallet", done: Boolean(dsg), href: "/admin/invitations" },
              { title: "Designated and listed", detail: active ? "On the NDI Trust Registry" : "NDI's checks run when BICMA grants NDI's access", done: active, href: "/admin/designations" },
              { title: "What people are asked, adopted", detail: adopted.length ? adopted.map((k) => kindTitle(k)).join(" and ") : "By BICMA, for each type of licence", done: adopted.length === 2, href: "/admin/designations" },
            ]}
          />
          <div className="flex flex-col gap-5">
            <Path
              title="Verifiers"
              steps={[
                { title: "Partner Bank proposed", detail: "It was already verifying, so it is recognised", done: Boolean(bank), href: "/admin/accreditations" },
                { title: "Approved by a second administrator", detail: "Then its owner accepts", done: Boolean(bank && bank.state !== "PROPOSED"), href: "/admin/accreditations" },
                { title: "Accepted and listed", detail: "Its approval is on the public list", done: bank?.state === "ACTIVE", href: "/admin/accreditations" },
              ]}
            />
            <Panel>
              <div className="relative z-[4] flex flex-col gap-3">
                <h2 className="m-0 font-display text-[16px] font-semibold text-strong">Requests log</h2>
                <p className="m-0 text-[13.5px] leading-[1.6] text-body">
                  {gateLog.length} recorded, {gateLog.filter((g) => g.wouldRefuse).length} from an organisation without approval. All of
                  them went through.
                </p>
                <Link href="/admin/requests-log" className="ndi-plainlink text-[13px] font-medium text-accent">
                  Open the requests log
                </Link>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    );
  }

  if (activeOrgId === BICMA_ORG) {
    const active = dsg?.state === "ACTIVE";
    return (
      <div className="flex flex-col gap-5">
        <WaveBanner
          eyebrow="— Bhutan InfoComm and Media Authority"
          title={greet}
          lead="You decide who holds a licence. The platform asks, and carries your answer."
          action={active ? action("/authority", adopted.length === 2 ? "Your authority" : "Review what people are asked") : undefined}
        />
        <DesignationNotice />
        <Path
          title="Where BICMA stands"
          steps={[
            { title: "Registered on the platform", detail: "Its identity was made by you", done: true },
            { title: "NDI's access granted", detail: "So NDI can ask people in your name, and nothing else", done: Boolean(dsg?.ndiGrant), href: `/designation/${dsg?.id ?? ""}` },
            { title: "Designated and on the NDI Trust Registry", detail: "Checked by NDI", done: active },
            ...(["isp", "cable_operator"] as const).map((k) => ({
              title: `${licenceName(k)} adopted`,
              detail: `What ${k === "isp" ? "an Internet service provider" : "a cable television operator"} is asked, and what the credential holds`,
              done: adopted.includes(k),
              href: `/authority/${k}`,
            })),
          ]}
        />
      </div>
    );
  }

  if (activeOrgId === BANK_ORG) {
    const ok = bank?.state === "ACTIVE";
    return (
      <div className="flex flex-col gap-5">
        <WaveBanner
          eyebrow="— Partner Bank"
          title={greet}
          lead="Partner Bank checks its customers on the Bhutan NDI network."
          action={action(ok ? "/verification/licence" : "/verify-or-issue", ok ? "Check a licence" : "See your approval")}
        />
        <PendingApprovalNotice />
        <Panel>
          <div className="relative z-[4] flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 font-display text-[16px] font-semibold text-strong">Approval to verify</h2>
              <StatusPill status={ok ? "active" : bank && bank.state !== "PROPOSED" ? "pending" : "not_set_up"} label={ok ? "Approved" : bank && bank.state !== "PROPOSED" ? "On its way" : "Not yet"} />
            </div>
            <p className="m-0 max-w-[66ch] text-[13.5px] leading-[1.6] text-body">
              {ok
                ? "You are on NDI's public list of trusted organisations."
                : "Your requests go through as before. NDI is approving the organisations that already verify, starting with you."}
            </p>
          </div>
        </Panel>
      </div>
    );
  }

  /* A licensee. */
  const held = heldCredentials.find((c) => c.orgId === activeOrgId && c.licenceId && !c.supersededBy);
  return (
    <div className="flex flex-col gap-5">
      <WaveBanner
        eyebrow={`— ${org?.name ?? "Your organisation"}`}
        title={greet}
        lead={held ? "Your licence is in your organisation's own wallet. Share it when someone needs to check it." : "Your organisation's wallet."}
        action={open ? action("/wallet/licence-requests", "Answer a request") : action("/wallet/credentials", "See your licence")}
      />
      <ResponsibilityGate>
        <div className="grid items-start gap-5 min-[861px]:grid-cols-2">
          <Panel>
            <div className="relative z-[4] flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 font-display text-[16px] font-semibold text-strong">{held?.type ?? "Licence"}</h2>
                {held ? <StatusPill status={held.status} label={held.status === "active" ? "In force" : undefined} /> : null}
              </div>
              <p className="m-0 text-[13.5px] leading-[1.6] text-body">
                {held?.status === "suspended"
                  ? "BICMA has suspended this licence. Contact BICMA to have it reinstated."
                  : held?.status === "revoked"
                    ? "BICMA has revoked this licence."
                    : org && isLicenceKind(org.kind)
                      ? "Issued by BICMA. If BICMA renews it, the new one arrives here by itself."
                      : "Nothing held yet."}
              </p>
              <Link href="/wallet/credentials" className="ndi-plainlink text-[13px] font-medium text-accent">
                See what it holds
              </Link>
            </div>
          </Panel>
          <Panel>
            <div className="relative z-[4] flex flex-col gap-2">
              <h2 className="m-0 font-display text-[16px] font-semibold text-strong">Requests to share</h2>
              <p className="m-0 text-[13.5px] leading-[1.6] text-body">{open ? `${open === 1 ? "One is" : `${open} are`} waiting for you.` : "Nobody is asking for your licence right now."}</p>
              <Link href="/wallet/licence-requests" className="ndi-plainlink text-[13px] font-medium text-accent">
                Open requests
              </Link>
            </div>
          </Panel>
        </div>
      </ResponsibilityGate>
    </div>
  );
}
