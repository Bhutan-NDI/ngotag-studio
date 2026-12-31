"use client";

import { BICMA_CAST, BICMA_FLOW_ENTRIES, BICMA_PARTS, bicmaWaiting } from "@/lib/bicmaPresentation";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Icon } from "@/components/ui/icons";
import { useDemo } from "@/lib/demoStore";
import { FLOW_ENTRIES, FLOW_GROUPS, type FlowEntry } from "@/lib/demoStory";
import { NDI_ORG, PERSONAS, type PersonaId } from "@/lib/demoData";
import { findMail } from "@/lib/demoMail";
import {
  castOnStage,
  DEVELOPER_CAST,
  DEVELOPER_PARTS,
  INTERNAL_CAST,
  INTERNAL_PARTS,
  PRESENTATION_CAST,
  PRESENTATION_PARTS,
  presentationActor,
  waitingFor,
  waitingToCollect,
  type Actor,
  type PartPerson,
  type PresentationPart,
  type WaitingItem,
} from "@/lib/demoPresentation";

import { GuideCard } from "./GuideCard";
import { useScreenRegistry } from "./screenState";

/**
 * The demo harness: the marker, the guided demo, the spec'd flows, the
 * persona switcher, the state switcher and reset, in one bar.
 *
 * Deliberately not part of the product chrome. It sits in its own fixed bar
 * rather than in the top bar or the sidebar, because the audience for this
 * demo includes people signing the thing off, and a persona switcher that
 * looks like a product feature invites the question "so users can become
 * other users?". Everything here is visibly scaffolding.
 *
 * Collapsed by default. The marker stays visible either way — that part is
 * not a control, it is a disclosure, and it does not get to be dismissed.
 */
/** The two presentations: one company's story for a client, and everything
 *  built for the team's own managers (demoPresentation.ts). */
type Deck = "bicma" | "presentation" | "internal" | "developer";
const DECKS = {
  bicma: { label: "BICMA · the first release", parts: BICMA_PARTS, cast: BICMA_CAST },
  presentation: { label: "Presentation", parts: PRESENTATION_PARTS, cast: PRESENTATION_CAST },
  internal: { label: "Internal presentation", parts: INTERNAL_PARTS, cast: INTERNAL_CAST },
  developer: { label: "For developers", parts: DEVELOPER_PARTS, cast: DEVELOPER_CAST },
} satisfies Record<Deck, { label: string; parts: PresentationPart[]; cast: PersonaId[] }>;

/** Lists whose people are shown by role, each with the screen they pick the part up on. */
const byRole = (d: Deck | "controls" | null) => d === "internal" || d === "bicma";

export function DemoHarness() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    harness,
    people,
    setPersona,
    setStateOverride,
    clearStateOverrides,
    resetDemo,
    restoreStoryState,
    setSelfServiceSignup,
    setDeveloperMode,
    markUnconfirmed,
    setGuideStep,
    designations,
    adoptions,
    accreditations,
    licenceRequests,
    startBicma,
    completeListing,
    startDayZero,
    startPlatformReady,
    startFirstDay,
    startTeamReady,
    appointUgyenToReceive,
    storyTpnHeld,
    storyAuthorityGiven,
    setActiveOrg,
    organizations,
    relations,
    parkedOperations,
    presentationRequests,
    offers,
    credentialRequests,
    authorityGrants,
    orgInvitations,
    signup,
    hydrated,
  } = useDemo();

  /* The guided demo always starts from the platform's day zero: it begins
     before any business, with root setting NDI up, and a demo someone else
     half-ran would contradict the first thing it says. */
  const startGuide = () => {
    resetDemo();
    startDayZero();
    setGuideStep(0, "full");
    setOpen(false);
    setPart(null);
  };
  /* The presentation guide, for practising, starts where a company comes
     on: NDI's administrators are already set up, and nobody from Pelden Trading has
     an account yet. It skips the platform's own setup (see
     demoPresentation.ts). */
  const startPresentation = () => {
    resetDemo();
    startPlatformReady();
    setSelfServiceSignup(true);
    setGuideStep(0, "presentation");
    setOpen(false);
    setPart(null);
    router.push("/sign-up");
  };
  /* The BICMA guide: the first release walked once, NDI's proposal to the
     bank's check, in a world where BICMA is the only authority. */
  const startBicmaGuide = () => {
    resetDemo();
    startBicma("ready");
    setSelfServiceSignup(true);
    setGuideStep(0, "bicma");
    setPart(null);
    setDeck("bicma");
    setPanel(null);
    router.push("/dashboard");
  };
  const guiding = (harness.guideStep ?? null) !== null;
  const presenting = guiding && harness.guide === "presentation";
  const { registered } = useScreenRegistry();
  /* One panel at a time: the demo controls, or one of the presentations'
     lists — the client's, or the internal one with everything built. */
  const [panel, setPanel] = useState<"controls" | Deck | null>(null);
  const open = panel === "controls";
  const setOpen = (o: boolean) => setPanel(o ? "controls" : null);
  /* Which part of which presentation is on screen, so the list shows where
     the presenter is. Not persisted: a reload is a new run. */
  const [part, setPart] = useState<number | null>(null);
  const [chosen, setDeck] = useState<Deck>("presentation");
  /* The BICMA world is the BICMA presentation, a reload or a guide included. */
  const inBicmaWorld = hydrated && harness.release === "bicma";
  const deck: Deck = inBicmaWorld ? "bicma" : chosen === "bicma" ? "presentation" : chosen;
  const onPart = part !== null ? DECKS[deck].parts[part] : null;
  /* The list open now, or the one a part was last started from. */
  const listed: Deck = panel && panel !== "controls" ? panel : deck;

  /* The auth screens are pre-sign-in and have no persona. Showing a switcher
     there would suggest the choice matters before anyone is signed in.
     /welcome is signed in, but as the account being created in FLOW-ONB-01,
     which is not a persona — the switcher would offer to become someone the
     screen is not about. */
  const onAuthScreen =
    pathname === "/" ||
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/sign-up") ||
    pathname.startsWith("/welcome") ||
    pathname.startsWith("/verify-email-success") ||
    /* The invitee opening their link is not a persona either: whether they
       have an account at all is the question SCR-INV-04 is answering. */
    pathname.startsWith("/invitation/");

  /** In story order, from the one list of who is drivable. The id is kept
   *  alongside so the switcher passes a PersonaId rather than a bare string. */
  const personas = [
    ...PERSONAS.flatMap((id) => {
      const person = people.find((p) => p.id === id);
      /* Nobody without an account can be driven as: on the platform's day
         zero that is almost everyone, and they appear as they sign up. */
      return person && person.hasAccount !== false ? [{ id: person.id, person }] : [];
    }),
    /* Then whoever joined by an invitation at an address the story does not
       know — each has a record of their own, and appears once they accept. */
    ...people
      .filter((p) => p.joinedBy && p.hasAccount !== false && !(PERSONAS as string[]).includes(p.id))
      .map((person) => ({ id: person.id, person })),
  ];

  /* `developer` is on only for the developers' list: screens then leave
     out what that build phase doesn't need (harness.developer). Set every
     time, because the three-months-on state keeps the harness it found. */
  const walk = (f: Pick<FlowEntry, "persona" | "route" | "selfService" | "start" | "bicma">, developer = false) => {
    resetDemo();
    if (f.bicma) startBicma(f.bicma);
    else if (f.start === "dayZero") startDayZero();
    else if (f.start === "platformReady") startPlatformReady();
    else if (f.start === "firstDay") startFirstDay();
    else if (f.start === "teamReady") startTeamReady();
    else if (f.start === "controllerReady" || f.start === "tpnHeld" || f.start === "authorityGiven") {
      /* A later part starts where the parts before it leave the story, so
         it can be shown on its own without walking them first. */
      startTeamReady();
      appointUgyenToReceive();
      if (f.start !== "controllerReady") storyTpnHeld();
      if (f.start === "authorityGiven") storyAuthorityGiven();
    }
    else restoreStoryState();
    setDeveloperMode(developer);
    /* The first release ships into a platform that already has its
       administrators and organisations, none of whom has confirmed it's
       them yet (ADR-001 Amendment 1). Each confirms at their first
       protected action. New admins confirm as they accept. */
    if (developer && f.start === "platformReady") markUnconfirmed(["tshering", "tshendu", "yeshey", "kesang"]);
    if (f.persona) setPersona(f.persona);
    if (f.selfService !== undefined) setSelfServiceSignup(f.selfService);
    setOpen(false);
    setPart(null);
    router.push(f.route);
  };

  /* A part of the presentation is a jump like any other, with no guide card:
     the client sees the product, not the presenter's notes. */
  const present = (d: Deck, i: number) => {
    walk(DECKS[d].parts[i], d === "developer");
    setGuideStep(null);
    setDeck(d);
    setPart(i);
    setSeenActor(null);
    setPanel(null);
  };
  /* What waits for whoever is being driven as, and the way to it. */
  const waiting = inBicmaWorld
    ? bicmaWaiting({ orgInvitations, designations, accreditations, licenceRequests, organizations, adoptions }, harness.persona)
    : waitingFor(
    { people, organizations, relations, parkedOperations, presentationRequests, offers, credentialRequests, authorityGrants },
    harness.persona,
  );
  const toCollect = waitingToCollect({ organizations, authorityGrants });
  /* Everyone in the presentation, whichever part is on — the part's own
     people first — not everyone the full demo can drive as. */
  /* The internal list's cast is everyone the platform has — too many to
     list before a part is chosen — so it shows only the part's people. */
  const listCast = byRole(listed) ? [] : DECKS[listed].cast;
  const onStage = castOnStage(
    { people, orgInvitations, authorityGrants },
    onPart ? [...onPart.cast, ...listCast.filter((id) => !onPart.cast.includes(id))] : listCast,
    harness.persona,
    onPart ? onPart.persona : null,
  );
  /* The internal part's people, while that part is the one on. */
  const ownPeople = byRole(deck) && onPart?.people ? onPart.people : null;
  /* In the BICMA world the parts run on into each other, and a reload or the
     guide has no part at all — so whoever else has an account by now is
     listed after the part's own people, on their dashboard. */
  const partPeople = inBicmaWorld
    ? [
        ...(ownPeople ?? []),
        ...BICMA_CAST.filter(
          (id) => people.some((p) => p.id === id && p.hasAccount !== false) && !ownPeople?.some((pp) => pp.persona === id),
        ).map((id): PartPerson => ({ persona: id, role: people.find((p) => p.id === id)?.title ?? "", route: "/dashboard" })),
      ]
    : ownPeople;
  const goAs = (pp: PartPerson) => {
    if (pp.persona) setPersona(pp.persona);
    if (pp.orgId) setActiveOrg(pp.orgId);
    else if (inBicmaWorld && (pp.persona === "tshering" || pp.persona === "tshendu")) setActiveOrg(NDI_ORG);
    setPanel(null);
    router.push(pp.route);
  };
  const currentName = people.find((p) => p.id === harness.persona)?.name ?? "them";
  const openWaiting = (w: WaitingItem) => {
    if (w.orgId) setActiveOrg(w.orgId);
    setPanel(null);
    router.push(w.href);
  };
  /* A hand-over within a part: a new person picks it up where it is. */
  const handOver = (s: { persona?: PersonaId; route: string }) => {
    if (s.persona) setPersona(s.persona);
    setPanel(null);
    router.push(s.route);
  };

  /* While a part is on screen, a change of who is acting is announced to
     the room for a few seconds. Without it a client watches one cursor do
     everything and reads it as one person — the opposite of the point.
     Adjusted during render rather than in an effect, so the card and the
     new screen arrive together. */
  const actor =
    part !== null && hydrated
      ? presentationActor(
          pathname,
          onAuthScreen,
          people.find((p) => p.id === harness.persona),
          pathname.startsWith("/simulated/mail/")
            ? findMail({ signup, orgInvitations, people, organizations, authorityGrants }, pathname.split("/")[3] ?? "")?.mailbox
            : null,
          inBicmaWorld,
        )
      : null;
  const [seenActor, setSeenActor] = useState<string | null>(null);
  const [handover, setHandover] = useState<Actor | null>(null);
  if (actor && actor.key !== seenActor) {
    setSeenActor(actor.key);
    setHandover(actor);
  }
  /* Publishing the bank's listing finishes on its own, whichever screen the
     presenter moves on to. The approval page drives it too, but someone who
     went straight to the requests log found the approved bank still logged
     as having no approval. */
  const listingNow =
    harness.release === "bicma" ? accreditations.filter((a) => a.state === "LISTING").map((a) => a.id).join(" ") : "";
  useEffect(() => {
    if (!listingNow) return;
    const t = window.setTimeout(() => listingNow.split(" ").forEach((id) => completeListing(id)), 1500);
    return () => window.clearTimeout(t);
    // completeListing is recreated every render; the ids are what matters.
  }, [listingNow]);

  useEffect(() => {
    if (!handover) return;
    const t = setTimeout(() => setHandover(null), 3500);
    return () => clearTimeout(t);
  }, [handover]);

  /* The marker renders on the server along with everything else, and is not
     gated on hydration. It is a disclosure rather than a control: a claim
     about what this page is that should survive slow JavaScript, a failed
     bundle and a screenshot taken before the client caught up.

     The panel is, in effect, gated anyway — `open` starts false, so nothing
     that reads persisted persona or act state can paint before the store has
     been read. The one thing worth waiting for is the act summary, which
     would otherwise show act 1 as Dorji for a frame before swapping to
     whichever act the story was left on. */
  /* A choice made, or a click anywhere else, closes whichever panel is
     open — the presenter shouldn't have to close it by hand after every
     pick. Escape closes it too. */
  const harnessRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!panel) return;
    const away = (e: MouseEvent) => {
      if (harnessRef.current && !harnessRef.current.contains(e.target as Node)) setPanel(null);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPanel(null);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [panel]);

  return (
    /* `ndi-demo-harness` insets the bar past the sidebar on desktop. The bar
       is fixed to the viewport, so without it the marker and the panel sat on
       top of the nav rail rather than beside it — and the rail is exactly
       where somebody's eye is when they go looking for the demo controls.
       Which screens have a rail is not knowable from here (the verifier,
       onboarding and the what's-real page all render without one), so the
       rule keys off the shell's own presence in the document rather than a
       list of routes that would rot. */
    <div ref={harnessRef} className="ndi-demo-harness pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex flex-col items-start gap-2 p-3 min-[641px]:p-4">
      <GuideCard />
      {panel && panel !== "controls" && hydrated ? (
        <div className="pointer-events-auto max-h-[calc(100dvh-80px)] w-full max-w-[440px] overflow-y-auto rounded-2xl border border-grid bg-[var(--chrome-fill-strong)] p-3.5 shadow-[var(--shadow-card)] backdrop-blur-[20px] backdrop-saturate-[140%]">
          {/* ---- Who you are driving as, and what waits for them ----
              Switching never resets: whatever was sent is still waiting,
              however often the presenter switches. And what waits for a
              person is listed, because some of it — an appointment, an
              authority to collect — has no way back once you've left it. */}
          {/* On every page, the sign-up and invitation screens too: the
              presenter can always see who is in the story and switch. */}
          <div className={`mb-3 flex-col gap-2 rounded-[12px] border border-grid px-3 py-2.5 ${panel === "bicma" && !inBicmaWorld ? "hidden" : "flex"}`}>
              <p className="font-display text-[11.5px] font-semibold uppercase tracking-[0.08em] text-faint">Driving as</p>
              {/* The internal presentation: the part's people, each with
                  their role, and one press puts you on their screen for
                  this part — in their organisation, or NDI's console. */}
              {byRole(panel) ? (
                partPeople ? (
                  <div className="flex flex-col gap-1">
                    {partPeople.map((pp) => {
                      const person = pp.persona ? people.find((p) => p.id === pp.persona) : undefined;
                      const on = pp.persona ? harness.persona === pp.persona : pathname.startsWith(pp.route);
                      return (
                        <button
                          key={`${pp.persona ?? pp.name}-${pp.route}`}
                          type="button"
                          onClick={() => goAs(pp)}
                          aria-pressed={on}
                          className={`ndi-navrow flex w-full items-center justify-between gap-3 rounded-[9px] px-2.5 py-1.5 text-left ${pp.persona ? "" : "border border-dashed border-grid"}`}
                          data-active={on ? "1" : "0"}
                        >
                          <span className="flex min-w-0 flex-col gap-0.5">
                            <span className="font-display text-[13px] font-semibold">
                              {person?.name ?? pp.name}
                              {!pp.persona ? <span className="ml-1.5 text-[11px] font-normal text-faint">· no account</span> : null}
                            </span>
                            <span className="text-[11.5px] leading-[1.35] text-muted">{pp.role}</span>
                          </span>
                          <Icon name="arrowRight" size={12} strokeWidth={2.2} className="flex-none opacity-50" />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="m-0 text-[12.5px] leading-[1.45] text-muted">Choose a flow below — its people appear here, each a press away.</p>
                )
              ) : null}
              <div className={`flex flex-col gap-1 ${byRole(panel) ? "hidden" : ""}`}>
                {onStage.map((c) => {
                  const who = (
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-display text-[13px] font-semibold">
                        {c.name}
                        {!c.persona ? (
                          <span className="ml-1.5 text-[11px] font-normal text-faint">
                            · {c.tag ?? (c.href ? "invited" : "not joined yet")}
                          </span>
                        ) : null}
                      </span>
                      <span className="text-[11.5px] leading-[1.35] text-muted">{c.role}</span>
                      {c.note ? <span className="text-[11.5px] leading-[1.35] text-faint">{c.note}</span> : null}
                      {c.inviteAt ? (
                        <span className="text-[11.5px] leading-[1.35] text-faint">
                          Invite at <span className="font-mono text-[11px]">{c.inviteAt}</span>
                        </span>
                      ) : null}
                    </span>
                  );
                  if (c.persona)
                    return (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => {
                          /* A new cast member starts on their own dashboard:
                             the page left open was the last person's. */
                          const changed = harness.persona !== c.persona;
                          setPersona(c.persona as PersonaId);
                          setPanel(null);
                          if (changed) router.push("/dashboard");
                        }}
                        aria-pressed={harness.persona === c.persona}
                        className="ndi-navrow flex w-full rounded-[9px] px-2.5 py-1.5 text-left"
                        data-active={harness.persona === c.persona ? "1" : "0"}
                      >
                        {who}
                      </button>
                    );
                  /* Not joined, not invited: shown so the presenter knows who
                     is coming, but there is nobody to drive as yet. */
                  if (!c.href)
                    return (
                      <div key={c.key} className="flex w-full rounded-[9px] border border-dashed border-grid px-2.5 py-1.5 opacity-70">
                        {who}
                      </div>
                    );
                  /* Invited, not joined: the row opens the link they were sent. */
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => {
                        setPanel(null);
                        router.push(c.href ?? "/");
                      }}
                      className="ndi-navrow flex w-full rounded-[9px] border border-dashed border-grid px-2.5 py-1.5 text-left"
                    >
                      {who}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 font-display text-[11.5px] font-semibold uppercase tracking-[0.08em] text-faint">
                Waiting for {currentName}
              </p>
              {waiting.length ? (
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                  {waiting.map((w) => (
                    <li key={w.key}>
                      <button
                        type="button"
                        onClick={() => openWaiting(w)}
                        className="ndi-plainlink inline-flex items-start gap-1.5 text-left text-[12.5px] font-medium leading-[1.45] text-accent"
                      >
                        <Icon name="arrowRight" size={12} strokeWidth={2.2} className="mt-[3px] flex-none" />
                        {w.label}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="m-0 text-[12.5px] leading-[1.45] text-muted">Nothing is waiting for them right now.</p>
              )}
              {toCollect.length ? (
                <>
                  <p className="mt-1 font-display text-[11.5px] font-semibold uppercase tracking-[0.08em] text-faint">
                    No account — opened from a link
                  </p>
                  <ul className="m-0 flex list-none flex-col gap-1 p-0">
                    {toCollect.map((w) => (
                      <li key={w.key}>
                        <button
                          type="button"
                          onClick={() => openWaiting(w)}
                          className="ndi-plainlink inline-flex items-start gap-1.5 text-left text-[12.5px] font-medium leading-[1.45] text-accent"
                        >
                          <Icon name="arrowRight" size={12} strokeWidth={2.2} className="mt-[3px] flex-none" />
                          {w.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
          </div>
          <p className="font-display text-[12px] font-semibold uppercase tracking-[0.08em] text-faint">{DECKS[panel].label}</p>
          <p className="mt-1 text-[12.5px] leading-[1.5] text-muted">
            {panel === "bicma"
              ? "BICMA as the one authority. Each part opens as if the parts before it were done, so any can be shown on its own. Everyone in it is made up, and the licence's fields are samples until BICMA sends its own."
              : panel === "internal"
              ? "Every flow we have built, in the order it happens. Each opens on its key screen with the story already there, so any can be shown on its own."
              : panel === "developer"
                ? "What to build first: NDI's own side of the platform, before any Entity Wallet flow. Each opens on the flow's first screen. While one is on, what a verifier may ask people for is left out, and identity is confirmed as ADR-001 Amendment 1 sets out: no scan at sign-up, but admins and officials confirm their identity at their first protected action — proposing, approving or sending an invitation, an accreditation or a designation, or accepting one."
                : "Each one opens on its first screen as if the parts before it were done, so any can be shown on its own."}
          </p>
          <ol className="mt-2.5 flex flex-col gap-1.5">
            {DECKS[panel].parts.map((p, i, all) => (
              <li key={p.title}>
                {/* A heading where a section starts, in a list long enough to need them. */}
                {p.section && p.section !== all[i - 1]?.section ? (
                  <p className={`mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-faint ${i > 0 ? "mt-2" : ""}`}>{p.section}</p>
                ) : null}
                <button
                  type="button"
                  onClick={() => present(panel, i)}
                  aria-current={deck === panel && part === i ? "step" : undefined}
                  className="ndi-navrow flex w-full items-center justify-between gap-3 rounded-[10px] border border-grid px-3 py-2.5 text-left"
                  data-active={deck === panel && part === i ? "1" : "0"}
                >
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-display text-[13.5px] font-semibold text-body">{p.title}</span>
                    <span className="text-[12px] leading-[1.45] text-muted">{p.shows}</span>
                    {/* Who is in it, by role, before it is chosen. */}
                    {p.people ? (
                      <span className="text-[11.5px] leading-[1.45] text-faint">
                        {p.people.map((pp) => `${people.find((x) => x.id === pp.persona)?.name ?? pp.name} (${pp.role.split(" · ")[0]})`).join(" · ")}
                      </span>
                    ) : null}
                  </span>
                  <Icon name="arrowRight" size={14} strokeWidth={2} className="flex-none opacity-60" />
                </button>
                {deck === panel && part === i && p.switchTo ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 pl-3">
                    <span className="text-[12px] text-faint">Switch to</span>
                    {p.switchTo.map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => handOver(s)}
                        className="ndi-hairline-btn rounded-[9px] border border-grid px-2.5 py-1.5 font-display text-[12.5px] font-medium"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
          {/* What this phase leaves for later, said where developers will ask. */}
          {panel === "developer" ? (
            <p className="mt-3 rounded-[12px] border border-grid px-3.5 py-3 text-[12.5px] leading-[1.5] text-muted">
              <span className="font-semibold text-body">Later phases:</span> the Entity Wallet&rsquo;s flows — a company signing up, its
              members, appointing someone, receiving and sharing credentials, authority to act — and what a verifier may ask people for.
              The guided demo still shows all of it.
            </p>
          ) : null}
          {/* What isn't built, said where the team will ask. */}
          {panel === "internal" ? (
            <p className="mt-3 rounded-[12px] border border-grid px-3.5 py-3 text-[12.5px] leading-[1.5] text-muted">
              <span className="font-semibold text-body">Not designed yet:</span> approvals that need several signatories, suspending and
              revoking, changing who controls a company, and recovering from a lost phone (Flows 10 to 13).
            </p>
          ) : null}
          {/* Practising belongs beside the list it rehearses, not only in
              the demo controls where nobody preparing would look. */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-dashed border-grid px-3.5 py-3">
            <p className="min-w-0 flex-1 text-[12.5px] leading-[1.5] text-muted">
              {panel === "internal" || panel === "developer"
                ? "Preparing? The guided demo walks all of this in order and says what to press."
                : "Preparing? The guide walks the same parts and says what to press and what to say."}
            </p>
            <button
              type="button"
              onClick={() => {
                if (panel === "bicma") startBicmaGuide();
                else if (panel === "internal" || panel === "developer") startGuide();
                else startPresentation();
                setPanel(null);
              }}
              className="ndi-hairline-btn inline-flex h-9 flex-none items-center gap-1.5 rounded-[10px] border border-[var(--ndi-mint-40)] px-3.5 font-display text-[13px] font-semibold text-accent"
            >
              {panel === "internal" || panel === "developer" ? "Start the guided demo" : "Practise with the guide"}
            </button>
          </div>
          {inBicmaWorld ? (
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-faint">
              Other presentations
              {(["presentation", "internal", "developer"] as const).map((d) => (
                <button key={d} type="button" onClick={() => setPanel(d)} className="ndi-plainlink text-[12px] font-medium text-muted">
                  {DECKS[d].label}
                </button>
              ))}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* ---- Who is acting now, for the room ---- */}
      {handover ? (
        <div
          role="status"
          className="pointer-events-none fixed left-1/2 top-5 z-[80] w-max max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-2xl border border-[var(--ndi-mint-40)] bg-[var(--chrome-fill-strong)] px-5 py-3 text-center shadow-[var(--shadow-card)] backdrop-blur-[20px] backdrop-saturate-[140%]"
        >
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-accent">Now acting</p>
          <p className="mt-0.5 font-display text-[18px] font-semibold text-body">{handover.name}</p>
          <p className="text-[13px] leading-[1.45] text-muted">{handover.role}</p>
        </div>
      ) : null}
      {open && hydrated ? (
        <div className="pointer-events-auto max-h-[calc(100dvh-80px)] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-grid bg-[var(--chrome-fill-strong)] p-3.5 shadow-[var(--shadow-card)] backdrop-blur-[20px] backdrop-saturate-[140%]">
          {/* ---- The first release ---- */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-grid px-3.5 py-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="font-display text-[13.5px] font-semibold text-body">Showing BICMA or GovTech?</p>
              <p className="text-[12.5px] leading-[1.5] text-muted">The first release, with BICMA as the one authority.</p>
            </div>
            <button
              type="button"
              onClick={startBicmaGuide}
              className="ndi-hairline-btn inline-flex h-9 flex-none items-center gap-1.5 rounded-[10px] border border-[var(--ndi-mint-40)] px-3.5 font-display text-[13px] font-semibold text-accent"
            >
              Start the BICMA guide
            </button>
          </div>

          {/* ---- Guided demo ---- */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-grid px-3.5 py-3" style={{ background: "var(--ndi-mint-08)" }}>
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="font-display text-[13.5px] font-semibold text-body">New to the demo?</p>
              <p className="text-[12.5px] leading-[1.5] text-muted">
                The guided demo walks the whole story and tells you what to press.
              </p>
            </div>
            <button
              type="button"
              onClick={startGuide}
              className="inline-flex h-9 flex-none items-center gap-1.5 rounded-[10px] px-3.5 font-display text-[13px] font-semibold"
              style={{ background: "var(--grad-mint)", color: "var(--text-on-mint)" }}
            >
              {guiding && !presenting ? "Restart the guide" : "Start the guide"}
            </button>
          </div>

          {/* ---- The presentation ---- */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-grid px-3.5 py-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="font-display text-[13.5px] font-semibold text-body">Practising the presentation?</p>
              <p className="text-[12.5px] leading-[1.5] text-muted">
                The same seven parts as the Presentation list, with a card saying what to press and what to say.
              </p>
            </div>
            <button
              type="button"
              onClick={startPresentation}
              className="ndi-hairline-btn inline-flex h-9 flex-none items-center gap-1.5 rounded-[10px] border border-[var(--ndi-mint-40)] px-3.5 font-display text-[13px] font-semibold text-accent"
            >
              {presenting ? "Restart the practice" : "Practise with the guide"}
            </button>
          </div>

          {/* ---- The spec'd flows ---- */}
          <p className="font-display text-[12px] font-semibold uppercase tracking-[0.08em] text-faint">
            Walk a flow
          </p>
          <div className="mt-2 flex flex-col gap-3">
            {FLOW_GROUPS.map((g) => (
              <div key={g.id} className="flex flex-col gap-1.5">
                <p className="flex flex-wrap items-baseline gap-x-2 text-[12.5px]">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-faint">{g.code}</span>
                  <span className="font-display font-medium text-muted">{g.title}</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[...BICMA_FLOW_ENTRIES, ...FLOW_ENTRIES].filter((f) => f.group === g.id).map((f) => (
                    <button
                      key={f.label}
                      type="button"
                      onClick={() => walk(f)}
                      className="ndi-hairline-btn rounded-[9px] border border-grid px-2.5 py-1.5 font-display text-[12.5px] font-medium"
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* ---- Persona ---- */}
          {!onAuthScreen ? (
            <>
              <div className="my-3 h-px bg-[var(--border-subtle)]" />
              <p className="font-display text-[12px] font-semibold uppercase tracking-[0.08em] text-faint">
                Driving as
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {personas.map(({ id, person }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      /* Start on their own dashboard, not the last person's page. */
                      const changed = harness.persona !== id;
                      setPersona(id);
                      setOpen(false);
                      if (changed) router.push("/dashboard");
                    }}
                    aria-pressed={harness.persona === id}
                    /* Names only, with the role on hover: eight two-line
                       cards took more room than the rest of the panel. */
                    title={person.title}
                    className="ndi-navrow rounded-[9px] px-2.5 py-1.5 font-display text-[12.5px] font-medium"
                    data-active={harness.persona === id ? "1" : "0"}
                  >
                    {person.name}
                  </button>
                ))}
              </div>
            </>
          ) : null}

          {/* ---- State switcher ----
              Folded away: it is a reviewer's tool for checking every state a
              screen declares (the rule that a state nobody can reach is not
              built), not something a demo audience needs to see. */}
          <div className="my-3 h-px bg-[var(--border-subtle)]" />
          <details className="group">
            <summary className="flex cursor-pointer list-none items-baseline justify-between gap-3 font-display text-[12px] font-semibold uppercase tracking-[0.08em] text-faint">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="chevronRight" size={12} strokeWidth={2.2} className="transition-transform duration-200 group-open:rotate-90" />
                For reviewers · this screen&rsquo;s states
              </span>
              {Object.keys(harness.stateOverrides).length > 0 ? (
                <span className="font-display text-[11px] font-medium normal-case tracking-normal text-accent">
                  {Object.keys(harness.stateOverrides).length} pinned
                </span>
              ) : null}
            </summary>
            {Object.keys(harness.stateOverrides).length > 0 ? (
              <button
                type="button"
                onClick={clearStateOverrides}
                className="ndi-plainlink mt-2 font-display text-[12px] font-medium text-muted"
              >
                Clear all
              </button>
            ) : null}
          {/* The acts beyond onboarding need the story three months on —
              appointed controllers, parked approvals, an authority to revoke.
              Out of the prototype's focus, so not a flow above; kept here so
              those screens can still be reviewed. */}
          <button
            type="button"
            onClick={() => {
              resetDemo();
              restoreStoryState();
              setPersona("dorji");
              setOpen(false);
              router.push("/dashboard");
            }}
            className="ndi-plainlink mt-2 flex items-center gap-1.5 font-display text-[12px] font-medium text-muted"
          >
            Beyond onboarding: open the story three months on
            <Icon name="arrowRight" size={12} strokeWidth={2} />
          </button>
          {registered ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {registered.states.map((s, i) => {
                const active = (harness.stateOverrides[registered.screen] ?? registered.states[0]) === s;
                return (
                  <button
                    key={s}
                    type="button"
                    /* The first entry is the natural state, so choosing it
                       removes the override rather than pinning it. */
                    onClick={() => {
                      setStateOverride(registered.screen, i === 0 ? null : s);
                      setOpen(false);
                    }}
                    aria-pressed={active}
                    className="ndi-navrow rounded-[9px] px-2.5 py-1.5 font-display text-[12.5px] font-medium"
                    data-active={active ? "1" : "0"}
                  >
                    {s.replace(/_/g, " ")}
                    {i === 0 ? <span className="text-faint"> · default</span> : null}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="mt-1.5 text-[12.5px] leading-[1.5] text-faint">
              This screen has not declared any states yet.
            </p>
          )}
          </details>

          {/* ---- Reset ---- */}
          <div className="my-3 h-px bg-[var(--border-subtle)]" />
          <div className="flex items-center justify-between gap-3">
            <p className="text-[12px] leading-[1.5] text-faint">
              Every register, approval and decision here is a fixture.
            </p>
            <button
              type="button"
              onClick={() => {
                /* Day zero starts where the story does: root signing in. */
                resetDemo();
                setOpen(false);
                setPart(null);
                router.push("/sign-in");
              }}
              className="ndi-hairline-btn inline-flex h-9 flex-none items-center gap-1.5 rounded-[10px] px-3 font-display text-[13px] font-medium"
            >
              <Icon name="refresh" size={14} strokeWidth={2} />
              Reset demo
            </button>
          </div>
        </div>
      ) : null}

      {/* ---- The marker, and the way in ---- */}
      {/* Each control keeps its label on one line; on a phone the row wraps
          rather than squeezing "Prototype · data simulated" into two broken
          lines beside two squeezed buttons. */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-2 whitespace-nowrap">
        {/* A link, not a label. The marker's whole job is to stop somebody
            concluding that the register integration exists, and "prototype"
            on its own does not tell them which parts are simulated — the
            page behind it does. One click from every screen. */}
        <Link
          href="/whats-real"
          className="ndi-navrow inline-flex items-center gap-2 rounded-full border border-grid bg-[var(--chrome-fill-strong)] px-3 py-1.5 backdrop-blur-[20px]"
          data-active="0"
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 flex-none rounded-full"
            style={{ background: "var(--ndi-warning)" }}
          />
          <span className="font-display text-[11.5px] font-medium tracking-[0.02em]">
            Prototype · data simulated
          </span>
          <Icon name="arrowRight" size={11} strokeWidth={2.2} className="flex-none opacity-60" />
        </Link>

        {/* The first release, for BICMA and GovTech. While its world is on
            it is the only list in the bar: the others tell the story with
            other authorities, and are a press away inside it. */}
        {hydrated ? (
          <button
            type="button"
            onClick={() => setPanel((p) => (p === "bicma" ? null : "bicma"))}
            aria-expanded={panel === "bicma"}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 font-display text-[12px] font-semibold ${inBicmaWorld ? "" : "ndi-hairline-btn border border-[var(--ndi-mint-40)] bg-[var(--chrome-fill-strong)] text-accent"}`}
            style={inBicmaWorld ? { background: "var(--grad-mint)", color: "var(--text-on-mint)" } : undefined}
          >
            {panel === "bicma" ? "Hide" : "BICMA presentation"}
            <Icon
              name="chevronDown"
              size={13}
              strokeWidth={2}
              className="transition-transform duration-200 ease-ndi"
              style={{ transform: `rotate(${panel === "bicma" ? 0 : 180}deg)` }}
            />
          </button>
        ) : null}

        {/* The way in for someone who has never seen the demo: one obvious
            button, beside the controls rather than inside them. Hidden
            while the guide runs — its own card is the control then. */}
        {hydrated && !guiding && !inBicmaWorld ? (
          <button
            type="button"
            onClick={startGuide}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 font-display text-[12px] font-semibold"
            style={{ background: "var(--grad-mint)", color: "var(--text-on-mint)" }}
          >
            <svg aria-hidden="true" viewBox="0 0 10 10" className="h-2.5 w-2.5" style={{ fill: "currentColor" }}>
              <path d="M2 1l7 4-7 4z" />
            </svg>
            Guided demo
          </button>
        ) : null}

        {/* The presentation's list, for showing a client. Outlined rather
            than filled, so it doesn't read as the guided demo's button. */}
        {hydrated && !inBicmaWorld ? (
          <button
            type="button"
            onClick={() => setPanel((p) => (p === "presentation" ? null : "presentation"))}
            aria-expanded={panel === "presentation"}
            className="ndi-hairline-btn inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--ndi-mint-40)] bg-[var(--chrome-fill-strong)] px-3.5 font-display text-[12px] font-semibold text-accent backdrop-blur-[20px]"
          >
            {panel === "presentation" ? "Hide" : "Presentation"}
            <Icon
              name="chevronDown"
              size={13}
              strokeWidth={2}
              className="transition-transform duration-200 ease-ndi"
              style={{ transform: `rotate(${panel === "presentation" ? 0 : 180}deg)` }}
            />
          </button>
        ) : null}

        {/* Everything built, for the team's own managers. */}
        {hydrated && !inBicmaWorld ? (
          <button
            type="button"
            onClick={() => setPanel((p) => (p === "internal" ? null : "internal"))}
            aria-expanded={panel === "internal"}
            className="ndi-hairline-btn inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--ndi-mint-40)] bg-[var(--chrome-fill-strong)] px-3.5 font-display text-[12px] font-semibold text-accent backdrop-blur-[20px]"
          >
            {panel === "internal" ? "Hide" : "Internal presentation"}
            <Icon
              name="chevronDown"
              size={13}
              strokeWidth={2}
              className="transition-transform duration-200 ease-ndi"
              style={{ transform: `rotate(${panel === "internal" ? 0 : 180}deg)` }}
            />
          </button>
        ) : null}

        {/* What to build first, for developers. */}
        {hydrated && !inBicmaWorld ? (
          <button
            type="button"
            onClick={() => setPanel((p) => (p === "developer" ? null : "developer"))}
            aria-expanded={panel === "developer"}
            className="ndi-hairline-btn inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--ndi-mint-40)] bg-[var(--chrome-fill-strong)] px-3.5 font-display text-[12px] font-semibold text-accent backdrop-blur-[20px]"
          >
            {panel === "developer" ? "Hide" : "For developers"}
            <Icon
              name="chevronDown"
              size={13}
              strokeWidth={2}
              className="transition-transform duration-200 ease-ndi"
              style={{ transform: `rotate(${panel === "developer" ? 0 : 180}deg)` }}
            />
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="ndi-hairline-btn inline-flex h-8 items-center gap-1.5 rounded-full border border-grid bg-[var(--chrome-fill-strong)] px-3 font-display text-[12px] font-medium backdrop-blur-[20px]"
        >
          {open ? "Hide" : "Demo controls"}
          <Icon
            name="chevronDown"
            size={13}
            strokeWidth={2}
            className="transition-transform duration-200 ease-ndi"
            style={{ transform: `rotate(${open ? 0 : 180}deg)` }}
          />
        </button>
      </div>
    </div>
  );
}
