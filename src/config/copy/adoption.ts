import type {
  AdoptionProblem,
  StopChoice,
} from '@/features/adoption/adoptionContract'

/**
 * User-facing copy for foundational artefact adoption, FLOW-ORG-03.
 *
 * Source: UX-EW-02 v0.7, §3.2 SCR-ADO-01 to SCR-ADO-04 and §3.5
 * (FLOW-ORG-03 error content), first-release cut applied (EW-FLOW5-SD/D19,
 * D22): no "Checked by NDI" line and no E8, and changing what is asked is a
 * stop then a new adoption. Every string these screens show lives here
 * (UXD-07). Placeholders such as <entity type> are the function arguments.
 *
 * §2.4 binds this file: never "revoke", "endorse", "schema", "proof request"
 * or "DID". The sentence that stopping un-verifies no one must survive review
 * unchanged (UXD-20).
 */

/** The standing statement, on every surface where a stop is visible (UXD-20). */
export const NOTHING_UNVERIFIED =
  'None of these un-verifies a business. A business you’ve already confirmed stays confirmed.'

/** "sole proprietorships", or "that type" while none is chosen. */
function asType(entityType: string | null): string {
  return entityType ? `${entityType}s` : 'that type'
}

export const adoptionCopy = {
  console: {
    /** The page, as the prototype names it; SCR-ADO-03 is its "Live in your name" section. */
    pageTitle: 'Your authority',
    crumb: 'Authority',
    title: 'Live in your name',
    lead: 'Everything people are asked in your organisation’s name, and since when.',
    stopSomething: 'Stop something',
    /** SCR-ADO-03 row summary (UC-18). */
    liveRow: (
      entityType: string,
      since: string,
      version: number,
      by: string,
    ): string =>
      `${entityType} — live since ${since}, version ${version}, adopted by ${by}`,
    stoppedRow: (on: string, by: string): string =>
      `Stopped on ${on} by ${by}. Businesses verified before then are not affected.`,
    earlierVersions: (previous: number): string =>
      `Version ${previous} is kept. Businesses verified while it was in force are recorded against it.`,
    notAdopted: 'Not live yet.',
    draftWaiting: 'Ready for you to review.',
    draftNotReady: 'NDI is preparing what people will be asked.',
    objectionOpen: 'On hold: your objection is with NDI.',
    review: 'Review what people will be asked',
    readAgain: 'Adopt again',
    viewEarlier: 'Earlier versions',
    versionLine: (
      version: number,
      adoptedAt: string,
      by: string,
      withdrawnAt: string | null,
    ): string => {
      const state = withdrawnAt ? `stopped ${withdrawnAt}` : 'in use now'
      return `Version ${version} — adopted ${adoptedAt} by ${by}, ${state}`
    },
    emptyTitle: 'Nothing is live in your name.',
    emptyMessage:
      'People can’t verify with you until you agree what they’ll be asked.',
    ndiHeading: 'NDI’s access',
    removeNdi: 'Remove NDI’s access',
    ndiPresent:
      'NDI’s service account can send the request you approved, in your name. Remove it and that stops immediately.',
    ndiRemoved:
      'NDI’s service account can no longer send in your name. Your designation and what you’ve agreed are unchanged. Ask NDI to turn it back on.',
    unavailableTitle: 'Your organisation isn’t designated',
    unavailableMessage:
      'This page shows what an authority has agreed people will be asked. Your organisation has no designation, so there is nothing here.',
    stale:
      'We couldn’t refresh this. It shows what we last knew, and nothing has changed. Try again.',
    readOnly: (owner: string): string =>
      `You can see this, but only ${owner} can change it.`,
    ownerFallback: 'your organisation’s owner',
  },

  review: {
    title: 'What people will be asked',
    /** SCR-ADO-01 framing. */
    framing: (entityType: string): string =>
      `This is what a person will see in their NDI wallet when they ask to verify a ${entityType} with you.`,
    purposeLabel: 'Why, as their wallet shows it',
    itemsHeading: 'They’ll be asked for',
    whyLabel: 'Why it’s needed',
    containsHeading: 'What the credential will contain',
    minimality:
      'Each item is listed with why it’s needed to answer your question. If something here isn’t needed, say so — this doesn’t have to be agreed today.',
    authorship:
      'NDI may have drafted this. You are the one adopting it, and your name is on it.',
    /** First release: no "Checked by NDI on <date>" (EW-FLOW5-SD/D22). */
    provenance: (reference: string, draftedBy: 'NDI' | 'AUTHORITY'): string =>
      `Prepared from ${reference}, drafted by ${
        draftedBy === 'NDI' ? 'NDI' : 'your organisation'
      }.`,
    continue: 'Continue to adopt',
    object: 'Raise an objection',
    print: 'Print',
    back: 'Back',
    emptyTitle: 'There’s nothing to review yet.',
    emptyMessage: 'NDI is preparing it with you.',
    objectionScopeLabel: 'What does your objection cover?',
    objectionThisType: (entityType: string): string => `Only ${entityType}`,
    objectionGeneral: 'Everything NDI has drafted for us',
    objectionNoteLabel: 'What should change?',
    objectionNotePlaceholder:
      'For example: we don’t need the date of birth to answer this.',
    objectionNoteRequired: 'Say what should change, so NDI can revise it.',
    sendObjection: 'Send to NDI',
    cancel: 'Cancel',
    /** FLOW-ORG-03 A5. */
    objectionOpen: (entityType: string): string =>
      `Your objection has gone to NDI. Adopting ${entityType} is on hold until they revise the draft or you withdraw your objection.`,
    objectionDetail: (by: string, at: string): string =>
      `Raised by ${by} on ${at}.`,
    withdrawObjection: 'Withdraw the objection',
    objectionWithdrawn: 'Your objection is withdrawn. You can adopt this now.',
    readOnly: 'Only your organisation’s owner can adopt this or object to it.',
  },

  adopt: {
    title: (entityType: string): string => `Adopt for ${entityType}`,
    lead: 'Adopting agrees three things together. Read them before you adopt.',
    credentialHeading: '1 · What the credential contains',
    schemaAddress: 'Its address',
    publishedLabel: 'Published',
    publishedBy: (by: string, at: string): string =>
      `Published by ${by} on ${at}`,
    requestHeading: '2 · What people will be asked',
    requestVersion: (version: number): string =>
      `Version ${version} of what people are asked`,
    accessHeading: '3 · NDI’s permission',
    access:
      'NDI’s service account may send this request, in your name, for this entity type only. You can stop that at any time, without asking us.',
    /** SC 3.3.4 — the consequence, not "Are you sure?". */
    consequence: (entityType: string): string =>
      `From the moment you adopt this, businesses can verify with you as ${entityType}s, and people will be asked exactly what you’ve just read.`,
    atomicity:
      'These three things go together. You can stop any of them afterwards, separately.',
    changingLater:
      'If you change what people are asked, that’s a new version: you stop this one and adopt the new one, and new verifications pause in between. People already verified stay verified, under the version that was in force at the time.',
    adopt: 'Adopt',
    back: 'Back',
    successTitle: (entityType: string): string => `${entityType} is now live`,
    success: (entityType: string, version: number): string =>
      `Businesses can verify with you as ${entityType}s from now, and people are asked version ${version} of what you agreed.`,
    goToConsole: 'Go to what’s live in your name',
    ndiAdminTitle: 'Only the authority can adopt',
    ndiAdmin:
      'Adopting is the authority’s decision, made by its own owner. NDI has no route to it.',
    notOwner: (owner: string): string =>
      `Only ${owner} can adopt this for your organisation.`,
    offline: 'Nothing was adopted. Try again.',
  },

  stop: {
    title: 'Stop something',
    heading: 'What do you want to stop?',
    /** Option A — A3. The option most often wanted (UC-12). */
    pauseTitle: 'Pause NDI’s access',
    pauseBody:
      'NDI’s service account can no longer send requests in your name. What you’ve agreed stays agreed. Ask NDI to turn it back on.',
    /** Option B — A2 (UC-13). */
    stopTitle: 'Stop an entity type',
    stopBody: (entityType: string | null): string =>
      `New businesses can’t verify with you as ${asType(entityType)}. Businesses already verified are not affected. Other entity types carry on.`,
    /** Option C — A1, first release: A2 then a new adoption (D19). */
    changeTitle: 'Change what people are asked',
    changeBody: (entityType: string | null): string =>
      `Stop this entity type and adopt a new version. New businesses can’t verify with you as ${asType(entityType)} until you adopt it. The old version is kept as the record of what was asked before.`,
    anEntityType: 'an entity type',
    whatStops: 'What stops',
    whatContinues: 'What carries on',
    howToUndo: 'How to undo it',
    ndiAlreadyPaused:
      'NDI’s access is already paused. Ask NDI to turn it back on.',
    noneLive:
      'Nothing is live in your name, so there’s no entity type to stop.',
    whichEntityType: 'Which entity type?',
    continue: 'Continue',
    cancel: 'Cancel',
    chooseFirst: 'Choose what you want to stop.',
    chooseEntityType: 'Choose the entity type.',
    /** The confirmation's title restates the choice (SC 3.3.4). */
    confirmTitle(choice: StopChoice, entityType: string): string {
      if (choice === 'PAUSE_NDI') {
        return 'Pause NDI’s access?'
      }
      return choice === 'STOP_ENTITY_TYPE'
        ? `Stop ${entityType}s?`
        : `Stop ${entityType}s and adopt a new version?`
    },
    confirmAction: 'Yes, go ahead',
    confirmBack: 'Go back',
    successTitle: 'Done',
    goToConsole: 'Go to what’s live in your name',
    adoptNewVersion: 'Review the new version',
    failed: 'Nothing stopped and nothing changed. Try again.',
    notOwner: (owner: string): string =>
      `You can read this, but only ${owner} can stop anything.`,
  },

  /** FLOW-ORG-03 §6 messages, as UX-EW-02 §3.5 words them. */
  problem: (problem: AdoptionProblem, entityType: string): string => {
    switch (problem) {
      case 'E1':
        return `Your designation doesn’t cover ${entityType}. NDI would need to propose a new designation that does.`
      case 'E2':
        return 'That schema isn’t published yet. Publish it first, from your schemas.'
      case 'E3':
        return 'This schema belongs to another organisation. A foundational credential has to be published by the authority that issues it.'
      case 'E4':
        return 'This request can’t be used as written. Send it back to NDI with a note.'
      case 'E7':
        return `Someone else has just adopted for ${entityType}.`
      case 'OBJECTION_OPEN':
        return `Adopting ${entityType} is on hold while your objection is with NDI.`
      case 'CHANGED':
        return 'This changed while you had it open. Nothing was done — check what’s there now and try again.'
      case 'SIGNED_OUT':
        return 'Your session has ended. Sign in again, then try again.'
      case 'NO_PERMISSION':
        return 'Only your organisation’s owner can do this.'
      case 'NOT_FOUND':
        return 'We couldn’t find this. It may have changed — go back and try again.'
      case 'OFFLINE':
        return 'We couldn’t reach the platform. Nothing has changed — try again.'
      default:
        return 'Something went wrong. Nothing has changed — try again.'
    }
  },

  /** Who resolves each adoption error (SCR-ADO-02 error state). */
  whoResolves: (problem: AdoptionProblem): string | null => {
    switch (problem) {
      case 'E1':
      case 'E4':
        return 'NDI resolves this.'
      case 'E2':
      case 'E3':
        return 'Your organisation resolves this.'
      default:
        return null
    }
  },
}

/** SCR-ADO-04: what each option stops, what carries on, how to undo it. */
export function stopOutcome(
  choice: StopChoice,
  entityType: string | null,
): { stops: string; continues: string; undo: string } {
  switch (choice) {
    case 'PAUSE_NDI':
      return {
        stops:
          'NDI’s service account can no longer send requests in your name, for any entity type.',
        continues:
          'What you’ve agreed stays agreed. Businesses already verified stay verified.',
        // A4 (turning it back on from the console) isn't built yet; until it is, NDI does it.
        undo: 'Ask NDI to turn it back on.',
      }
    case 'STOP_ENTITY_TYPE':
      return {
        stops: `New businesses can’t verify with you as ${asType(entityType)}.`,
        continues:
          'Businesses already verified are not affected. Your other entity types carry on.',
        undo: `Adopt for ${entityType ?? 'that type'} again.`,
      }
    default:
      return {
        stops: `New businesses can’t verify with you as ${asType(entityType)} until you adopt the new version.`,
        continues:
          'Businesses already verified stay verified, recorded against the version in force at the time. Your other entity types carry on.',
        undo: 'Adopt the new version to start again.',
      }
  }
}

/** SCR-ADO-04 confirmation: the choice restated, with what continues (SC 3.3.4). */
export function stopConfirmation(
  choice: StopChoice,
  entityType: string,
): string {
  const { continues } = stopOutcome(choice, entityType)
  switch (choice) {
    case 'PAUSE_NDI':
      return `You’re about to pause NDI’s access, so it can no longer send requests in your name. ${continues}`
    case 'STOP_ENTITY_TYPE':
      return `You’re about to stop ${entityType}s, so new businesses can’t verify with you as one. ${continues}`
    default:
      return `You’re about to stop ${entityType}s and then adopt a new version. New verifications pause until you adopt it. ${continues}`
  }
}

/** SCR-ADO-04 success, FLOW-ORG-03 A2 and A3 as UX-EW-02 §3.5 words them. */
export function stopDone(choice: StopChoice, entityType: string): string {
  switch (choice) {
    case 'PAUSE_NDI':
      return 'NDI’s service account can no longer send requests in your name. What you’ve agreed stays agreed.'
    case 'STOP_ENTITY_TYPE':
      return `New verifications for ${entityType} have stopped. Businesses already verified are not affected. Your other entity types carry on.`
    default:
      return `New verifications for ${entityType} have stopped until you adopt the new version. Businesses already verified are not affected.`
  }
}
