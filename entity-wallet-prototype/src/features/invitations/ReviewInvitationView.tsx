"use client";

import { Facts } from "@/features/bicma/shared";
import { scopePairs } from "@/features/designation/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useScreenState } from "@/components/demo/screenState";
import { AuthShell } from "@/components/layout/AuthShell";
import { Countdown } from "@/components/ui/Countdown";
import { GradientButton } from "@/components/ui/GradientButton";
import { HairlineButton } from "@/components/ui/HairlineButton";
import { Icon } from "@/components/ui/icons";
import { SecureSignInScene } from "@/components/ui/scenes";
import { SimulatedAction, SimulatedStep } from "@/components/ui/SimulatedStep";
import { shortOrgName } from "@/lib/demoData";
import { useDemo } from "@/lib/demoStore";
import { ROUND_TRIP_MS } from "@/lib/demoTiming";

import { AccountSetupForm } from "@/features/account/AccountSetupForm";
import { IdentityScan } from "@/features/account/IdentityScan";
import { ConfirmItsYouStep } from "@/features/account/ConfirmItsYou";
import { AuthCardHeader, AuthNotice } from "@/features/auth/AuthCard";

type Face =
  | "default"
  | "setup"
  | "no_account"
  | "wrong_person"
  | "expired"
  | "revoked"
  | "void"
  | "already_accepted"
  | "declined"
  | "offline";

/**
 * SCR-INV-04 — Review invitation. FLOW-ONB-02 steps 5–8.
 *
 * INFORMED CONSENT, OR IT IS NOT CONSENT
 *
 * The invitee must be able to say who invited them and what they will get
 * before they accept (UN-05, UC-05 targets 90%). So the screen names a
 * person, not a system — "{Inviter} has invited you" — and it says what the
 * invitation will not do as plainly as what it will. For a member that is
 * the sentence that stops someone believing they can now act for the
 * business (Q4).
 *
 * THE REFUSAL THAT MUST NOT READ AS A REJECTION
 *
 * Step 8 re-checks at acceptance: the inviter may have lost their authority
 * since sending (E6). When that happens the person has just consented and is
 * being turned away — the highest-risk copy in UX-EW-01 — so it reads as the
 * invitation lapsing, and names who can send a new one, and never implies
 * the person did anything wrong. A revoked invitation (E5) deliberately does
 * not say why: the reason is between the inviter and nobody else.
 *
 * NO ACCOUNT: SET ONE UP HERE
 *
 * A member invited at an address with no account sets one up on this
 * screen — name and password — and accepting happens in the same step, the
 * way a platform admin's invitation already worked. FLOW-ONB-02 A1 sends
 * them through sign-up instead and promises the way back; in the prototype
 * that was four screens re-proving what the link already proves (that they
 * read mail at the invited address), and leaving an invitation to sign up
 * is exactly where invitees are lost. The detour is still here for an
 * organisation invited to register (Kind O), and as the "no_account" state
 * for review — the spec's version of this moment, beside the one built.
 */
export function ReviewInvitationView({ id }: { id: string }) {
  const router = useRouter();
  const {
    orgInvitations,
    organizations,
    people,
    personById,
    signup,
    acceptInvitation,
    acceptAuthorityInvitation,
    declineInvitation,
    setUpMember,
    setSignupReturn,
    clearSignup,
    signIn,
    currentPerson,
    hydrated,
    harness,
    anchorSignup,
  } = useDemo();

  const forced = useScreenState("SCR-INV-04", [
    "live",
    "loading",
    "default",
    "setup",
    "no_account",
    "wrong_person",
    "expired",
    "revoked",
    "void",
    "already_accepted",
    "declined",
    "offline",
  ]);

  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Face | null>(null);
  /* ADR-001 Amendment 1, developers' phase: the account was made with no
     scan, and an agency invitation is accepted only by a confirmed person —
     so Accept asks for it here, then carries on accepting. */
  const [confirmingAccept, setConfirmingAccept] = useState(false);

  const inv = orgInvitations.find((i) => i.id === id);
  const inviter = inv ? personById(inv.invitedBy) : null;
  const org = inv?.orgId ? organizations.find((o) => o.id === inv.orgId) : null;
  const target = inv?.kind === "M" ? (org?.name ?? "the organisation") : (inv?.legalName ?? "the organisation");
  /* The full name heads the card; sentences use the short one (shortOrgName). */
  const short = shortOrgName(target);
  const account = signup?.stage === "done" ? signup : null;
  /* Whether the invited address already holds an account: someone on the
     platform already (AC-10 — one account, several organisations), or one
     made in this browser for that address. */
  const invitedHasAccount = Boolean(
    inv &&
      (people.some((p) => p.email.toLowerCase() === inv.email.toLowerCase() && p.hasAccount !== false) ||
        account?.email.toLowerCase() === inv.email.toLowerCase()),
  );

  /* Signed in as the invited address: driving as the person who holds it,
     or the account just made in this browser for it. In the demo the link is
     usually opened straight after sending, still as the inviter — which is
     exactly the "signed in as someone else" case the screen must catch. */
  const signedInAsInvitee = Boolean(
    inv &&
      (currentPerson.email.toLowerCase() === inv.email.toLowerCase() ||
        account?.email.toLowerCase() === inv.email.toLowerCase()),
  );

  /* An authority's official (Kind O with a designation): accepting is one
     scan with their wallet, which also makes their account (ADR-001). */
  const authority = inv?.kind === "O" ? (inv.designation ?? null) : null;
  const natural: Face | "loading" = !hydrated
    ? "loading"
    : /* Unknown and expired render identically (UX-EW-01 §3.4): a link
         nobody recognises says no more than one that has run out. */
      !inv
      ? "expired"
      : inv.state === "REVOKED" || inv.state === "REFUSED" || inv.state === "PENDING_APPROVAL"
      ? "revoked"
      : inv.state === "ACCEPTED"
        ? "already_accepted"
        : inv.state === "DECLINED"
          ? "declined"
          : inv.state === "VOID"
            ? "void"
            : inv.state === "EXPIRED"
              ? "expired"
              : inv.kind === "M"
                ? invitedHasAccount
                  ? signedInAsInvitee
                    ? "default"
                    : "wrong_person"
                  : "setup"
                : authority
                  ? "default"
                : !account
                  ? "no_account"
                  : account.email.toLowerCase() !== inv.email.toLowerCase()
                    ? "wrong_person"
                    : "default";

  const face = forced !== "live" ? (forced as Face | "loading") : (result ?? natural);
  const loading = busy || face === "loading";

  const createAccount = () => {
    if (!inv) return;
    if (account && account.email.toLowerCase() !== inv.email.toLowerCase()) clearSignup();
    setSignupReturn(`/invitation/${id}`, inv.email);
    router.push("/sign-up");
  };

  const accept = () => {
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      const r = acceptInvitation(id);
      if (r.ok) {
        router.push(`/invitation/${id}/accepted`);
        return;
      }
      /* The store's answer decides the face — including the two it added
         for member invitations: no account at that address, or signed in
         as someone else. */
      setResult(
        r.error === "E4"
          ? "expired"
          : r.error === "E6"
            ? "void"
            : r.error === "E7"
              ? "already_accepted"
              : r.error === "no_account"
                ? "setup"
                : r.error === "wrong_person"
                  ? "wrong_person"
                  : "revoked",
      );
    }, ROUND_TRIP_MS);
  };

  /* Stands in for signing in from the link as the invited address — the
     invitee's own browser, in the product. */
  const signInAsInvitee = () => {
    if (!inv) return;
    const r = signIn(inv.email);
    if (r.ok) setResult(null);
  };

  const [setupError, setSetupError] = useState<string | null>(null);
  /* The set-up scan (ADR-001) comes first, so the name on the account is
     the one the wallet returns, not one typed; without the wallet they type
     their own and join unconfirmed. Null until the scan is done or skipped. */
  const [identity, setIdentity] = useState<{ verified: string | null } | null>(null);
  /* Who the wallet answers as. The prototype has no phone: someone the story
     knows by that address, otherwise a name made from the address. */
  const answeredAs =
    people.find((p) => p.email.toLowerCase() === inv?.email.toLowerCase())?.name ??
    (inv?.email ?? "")
      .split("@")[0]
      .split(/[._-]/)
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" ");
  const finishSetUp = (name: string, anchor: boolean) => {
    setSetupError(null);
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      const r = setUpMember(id, name, anchor);
      if (r.ok) {
        router.push(`/invitation/${id}/accepted`);
        return;
      }
      if (r.error === "invalid") {
        setSetupError("Enter your name.");
        return;
      }
      if (r.error === "has_account") {
        setResult(signedInAsInvitee ? "default" : "wrong_person");
        return;
      }
      setResult(r.error === "E4" ? "expired" : r.error === "E6" ? "void" : r.error === "E7" ? "already_accepted" : "revoked");
    }, ROUND_TRIP_MS);
  };

  const inviterName = inviter?.name ?? "the person who invited you";

  return (
    <AuthShell
      scene={<SecureSignInScene />}
      title={
        <>
          You&rsquo;ve been <span className="ndi-wave-text">invited</span>
        </>
      }
      lead={
        authority
          ? "Read what it asks of you before you accept. Two NDI administrators have agreed to it; whether it goes ahead is now yours."
          : "Read what it gives you before you accept. Joining an organisation lets you see it; acting for it is a separate step someone has to set up for you."
      }
    >
      {face === "loading" ? (
        <>
          <AuthCardHeader title="Opening your invitation" />
          <p role="status" className="relative z-[4] m-0 text-center text-[14px] text-muted">One moment…</p>
        </>
      ) : null}

      {face === "default" || face === "setup" || face === "no_account" || face === "wrong_person" || face === "offline" ? (
        <>
          <AuthCardHeader
            title={
              inv?.kind === "O"
                ? `${inviterName} has invited you to register ${target}`
                : `${inviterName} has invited you to ${target}`
            }
          />
          <div className="relative z-[4] flex flex-col gap-4">
            <div className="flex flex-col gap-2.5 rounded-[12px] border border-grid px-4 py-3.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">What you&rsquo;ll be able to do</p>
              <p className="m-0 flex items-start gap-2.5 text-[13.5px] leading-[1.6] text-body">
                <Icon name="check" size={14} strokeWidth={2.4} className="mt-[5px] flex-none text-accent" />
                {inv?.kind === "O"
                  ? `Register ${target} on the platform and become its owner. Its identity here is created by your own action, not by NDI.`
                  : inv?.role === "Admin"
                    ? `Sign in and see ${short}'s information, and invite and remove its members.`
                    : `Sign in and see ${short}'s information.`}
              </p>
              <p className="m-0 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">What this does not do</p>
              <p className="m-0 flex items-start gap-2.5 text-[13.5px] leading-[1.6] text-body">
                <Icon name="close" size={14} strokeWidth={2.4} className="mt-[5px] flex-none" style={{ color: "var(--text-faint)" }} />
                {inv?.kind === "O"
                  ? authority
                    ? `Nothing is issued and nobody is asked anything in ${target}'s name yet. That waits until you have read and adopted it.`
                    : inv.needsSecondApproval
                    ? `${target} won't be able to issue anything until NDI activates its designation.`
                    : `This doesn't confirm ${target} by itself — the register is still asked to confirm you represent it.`
                  : `This does not let you act for ${short}. If that's needed, they'll set it up separately.`}
              </p>
            </div>

            {authority ? (
              <Facts
                rows={[
                  { term: "You would confirm", value: scopePairs(authority.entityTypes) },
                  { term: "Legal basis", value: authority.legalBasis },
                  { term: "Reference", value: <span className="font-mono">{authority.legalRef}</span> },
                  { term: "Approved by", value: inv?.approvedBy ? `${personById(inv.approvedBy).name}, a second NDI administrator` : "Bhutan NDI" },
                ]}
              />
            ) : null}

            {inv?.expiresAt ? (
              <p className="m-0 flex items-center gap-2 text-[12.5px] text-faint">
                Invitation expires <Countdown expiresAt={inv.expiresAt} />
              </p>
            ) : null}

            {face === "offline" ? (
              <AuthNotice role="alert" tone="warning">
                We couldn&rsquo;t complete this. Your link still works — try again shortly.
              </AuthNotice>
            ) : null}

            {face === "setup" && !identity ? (
              <>
                <p className="m-0 font-display text-[14.5px] font-semibold text-strong">First, confirm it&rsquo;s you</p>
                <IdentityScan
                  verifiedName={answeredAs}
                  onProved={() => undefined}
                  onContinue={() => setIdentity({ verified: answeredAs })}
                  onWithout={() => setIdentity({ verified: null })}
                  withoutLabel="Set up without it"
                />
              </>
            ) : face === "setup" ? (
              <AccountSetupForm
                verifiedName={identity?.verified ?? null}
                idPrefix="member"
                email={inv?.email ?? "sangay.choden@peldentrading.bt"}
                busy={busy}
                error={setupError}
                onDismissError={() => setSetupError(null)}
                onSubmit={(name) => finishSetUp(name, Boolean(identity?.verified))}
                submitLabel="Set up account and accept"
                busyLabel="Setting up your account…"
                onDecline={() => {
                  declineInvitation(id);
                  setResult("declined");
                }}
              />
            ) : null}

            {face === "no_account" ? (
              <>
                <AuthNotice>
                  You&rsquo;ll need an account to accept this. It takes a minute — we&rsquo;ll bring
                  you straight back here.
                </AuthNotice>
                <GradientButton block onClick={createAccount}>
                  Create an account
                  <Icon name="arrowRight" size={16} strokeWidth={2} />
                </GradientButton>
              </>
            ) : null}

            {face === "wrong_person" ? (
              <>
                <AuthNotice tone="warning">
                  This invitation is for <strong className="text-strong">{inv?.email}</strong>, and
                  you&rsquo;re signed in as {inv?.kind === "M" ? currentPerson.email : account?.email}.
                </AuthNotice>
                {inv?.kind === "M" ? (
                  /* The address already has an account: the invitee signs in
                     with it, then accepts — never a second account. */
                  <SimulatedStep
                    standsFor="signing in as the invited address"
                    action={<SimulatedAction onClick={signInAsInvitee}>Sign in as {inv.email}</SimulatedAction>}
                  >
                    In the product they would sign in from the link in their own browser.
                  </SimulatedStep>
                ) : (
                  <GradientButton block onClick={createAccount}>
                    Continue as {inv?.email}
                  </GradientButton>
                )}
              </>
            ) : null}

            {face === "default" && authority ? (
              <div className="flex flex-col gap-3">
                <p className="m-0 font-display text-[14.5px] font-semibold text-strong">Accept with your Bhutan NDI Wallet</p>
                <IdentityScan
                  cardVerb="Accept"
                  verifiedName={answeredAs}
                  onProved={() => undefined}
                  onContinue={() => {
                    if (acceptAuthorityInvitation(id).ok) router.push(`/invitation/${id}/accepted`);
                    else setResult("revoked");
                  }}
                />
                <HairlineButton
                  onClick={() => {
                    declineInvitation(id);
                    setResult("declined");
                  }}
                >
                  Decline
                </HairlineButton>
              </div>
            ) : face === "default" || face === "offline" ? (
              <div className="flex flex-col gap-2.5">
                {confirmingAccept ? (
                  <ConfirmItsYouStep
                    task="accept this invitation"
                    waiting="Your invitation is still waiting."
                    verifiedName={account?.name || answeredAs}
                    onConfirmed={(name) => {
                      anchorSignup(name);
                      setConfirmingAccept(false);
                      accept();
                    }}
                    onCancel={() => setConfirmingAccept(false)}
                  />
                ) : null}
                <GradientButton
                  block
                  onClick={() =>
                    harness.developer && inv?.kind === "O" && account && !account.anchoredName ? setConfirmingAccept(true) : accept()
                  }
                  disabled={loading || confirmingAccept}
                >
                  {loading ? "Accepting…" : "Accept"}
                </GradientButton>
                {/* Plainly findable and full-size — equal weight is not
                    required, but a decline you have to hunt for is not a
                    real choice. */}
                <HairlineButton
                  onClick={() => {
                    declineInvitation(id);
                    setResult("declined");
                  }}
                  disabled={loading}
                >
                  Decline
                </HairlineButton>
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      {face === "expired" ? (
        <Outcome title="This invitation has expired" body={`Ask ${inviterName} to send you a new one.`} />
      ) : null}
      {face === "revoked" ? (
        <Outcome title="This invitation is no longer valid" body={`If you think you should still have it, ask ${inviterName}.`} />
      ) : null}
      {face === "void" ? (
        <Outcome
          title="This invitation can no longer be accepted"
          body={`It has lapsed since it was sent — nothing you did caused that. Ask ${short}'s administrator to send you a new one.`}
        />
      ) : null}
      {face === "already_accepted" ? (
        <Outcome title="You've already accepted this invitation" body={authority ? `The next step is registering ${target}.` : `You're a member of ${short}.`}>
          <GradientButton block onClick={() => router.push(`/invitation/${id}/accepted`)}>
            Go to {target}
          </GradientButton>
        </Outcome>
      ) : null}
      {face === "declined" ? (
        <Outcome
          title="You've declined this invitation"
          body={
            invitedHasAccount
              ? `${inviterName} has been told. Nothing was added to your account.`
              : `${inviterName} has been told. No account was set up.`
          }
        >
          {/* Someone who declined from the set-up form never signed in, so
              there is nothing to sign out of (A2: "Sign out; return"). */}
          <HairlineButton onClick={() => router.push("/sign-in")}>
            {invitedHasAccount ? "Sign out" : "Close"}
          </HairlineButton>
        </Outcome>
      ) : null}
    </AuthShell>
  );
}

function Outcome({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <>
      <AuthCardHeader title={title} />
      <div className="relative z-[4] flex flex-col gap-4">
        <p role="status" className="m-0 text-center text-[14px] leading-[1.6] text-muted">
          {body}
        </p>
        {children}
      </div>
    </>
  );
}
