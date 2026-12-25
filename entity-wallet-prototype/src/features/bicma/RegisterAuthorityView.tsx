"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { AuthShell } from "@/components/layout/AuthShell";
import { GradientButton } from "@/components/ui/GradientButton";
import { HairlineButton } from "@/components/ui/HairlineButton";
import { Icon } from "@/components/ui/icons";
import { SecureSignInScene } from "@/components/ui/scenes";
import { AuthCardHeader, AuthNotice } from "@/features/auth/AuthCard";
import { BICMA_ORG } from "@/lib/bicma";
import { useDemo } from "@/lib/demoStore";

import { Facts } from "./shared";

/**
 * FLOW-ORG-02 step 1 (Kind N) — the authority registers itself.
 *
 * The person who accepted the invitation does this, in their own session:
 * the organisation, its agent and wallet, and its did:ethr public identity
 * are made here, so the identity starts with the authority and not with NDI.
 * Nothing is typed. The name and legal identity are the ones two NDI
 * administrators agreed, and changing them here would register something
 * nobody approved.
 */
const STAGES = ["Registering the organisation", "Making its agent and wallet", "Making its public identity"];
const STAGE_MS = 900;

export function RegisterAuthorityView({ id }: { id: string }) {
  const router = useRouter();
  const { orgInvitations, organizations, currentPerson, registerAuthority, hydrated } = useDemo();
  const [stage, setStage] = useState<number | null>(null);
  const [refused, setRefused] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const inv = orgInvitations.find((i) => i.id === id);
  const org = organizations.find((o) => o.id === BICMA_ORG);
  const name = inv?.legalName ?? "the authority";
  const theirs = Boolean(inv && inv.state === "ACCEPTED" && currentPerson.email.toLowerCase() === inv.email.toLowerCase());
  const registered = Boolean(org) && stage === null;

  const register = () => {
    setRefused(false);
    setStage(0);
    STAGES.forEach((_, i) => {
      timers.current.push(
        setTimeout(() => {
          if (i < STAGES.length - 1) {
            setStage(i + 1);
            return;
          }
          const r = registerAuthority(id);
          setStage(null);
          if (!r.ok) setRefused(true);
        }, STAGE_MS * (i + 1)),
      );
    });
  };

  return (
    <AuthShell
      scene={<SecureSignInScene />}
      title={
        <>
          Your identity, <span className="ndi-wave-text">made by you</span>
        </>
      }
      lead="The authority's identity on the platform is created in your session, not handed over by NDI. You become its owner."
    >
      {!hydrated ? (
        <div aria-hidden="true" className="h-56 animate-pulse rounded-[16px] border border-grid" />
      ) : !theirs ? (
        <>
          <AuthCardHeader title="Accept the invitation first" />
          <div className="relative z-[4] flex flex-col gap-4">
            <AuthNotice tone="warning">Only the official who accepted the invitation can register the authority.</AuthNotice>
            <HairlineButton onClick={() => router.push(`/invitation/${id}`)}>Open the invitation</HairlineButton>
          </div>
        </>
      ) : registered && org ? (
        <>
          <AuthCardHeader title={`${name} is registered`} />
          <div className="relative z-[4] flex flex-col gap-4">
            <Facts
              rows={[
                { term: "Owner", value: currentPerson.name },
                { term: "Agent and wallet", value: "Ready" },
                { term: "Public identity", value: <span className="break-all font-mono text-[12.5px]">{org.issuingDid}</span> },
              ]}
            />
            <p className="m-0 text-[13px] leading-[1.6] text-muted">
              It can&rsquo;t issue anything yet. One thing is left that only you can do: let NDI&rsquo;s service account ask
              people for their identity in {name}&rsquo;s name.
            </p>
            <GradientButton block onClick={() => router.push("/designation/dsg-bicma")}>
              Continue to NDI&rsquo;s access
              <Icon name="arrowRight" size={16} strokeWidth={2} />
            </GradientButton>
          </div>
        </>
      ) : (
        <>
          <AuthCardHeader title={`Register ${name}`} />
          <div className="relative z-[4] flex flex-col gap-4">
            <Facts
              rows={[
                { term: "Name", value: name },
                { term: "Legal identity", value: inv?.legalIdentity ?? "—" },
                { term: "Owner on the platform", value: `${currentPerson.name} (you)` },
              ]}
            />
            <p className="m-0 text-[12.5px] leading-[1.55] text-faint">
              These come from the invitation two NDI administrators agreed. If something is wrong, ask NDI to send a new one.
            </p>
            <ol className="m-0 flex list-none flex-col gap-2 p-0" aria-live="polite">
              {STAGES.map((s, i) => {
                const state = stage === null ? "waiting" : i < stage ? "done" : i === stage ? "doing" : "waiting";
                return (
                  <li key={s} className="flex items-center gap-3 text-[13.5px] text-body">
                    <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full border border-grid">
                      {state === "done" ? (
                        <Icon name="check" size={13} strokeWidth={2.4} className="text-accent" />
                      ) : state === "doing" ? (
                        <span aria-hidden="true" className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--border-grid)] border-t-[var(--accent)]" />
                      ) : (
                        <span className="font-mono text-[11px] text-muted">{i + 1}</span>
                      )}
                    </span>
                    {s}
                    {state === "done" ? <span className="sr-only"> — done</span> : null}
                  </li>
                );
              })}
            </ol>
            {refused ? (
              <AuthNotice role="alert" tone="warning">
                That didn&rsquo;t go through, and nothing was created. Try again.
              </AuthNotice>
            ) : null}
            <GradientButton block disabled={stage !== null} onClick={register}>
              {stage !== null ? "Registering…" : `Register ${name}`}
            </GradientButton>
          </div>
        </>
      )}
    </AuthShell>
  );
}
