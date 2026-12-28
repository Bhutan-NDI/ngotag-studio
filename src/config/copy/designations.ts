/**
 * Copy for the designation screens. The layout and wording follow the
 * entity-wallet prototype; where the prototype and UX-EW-02 differ, the
 * specification wins (the prototype's 30-day lapse is left out: the first
 * release has no timers).
 *
 * Terminology is binding (UX-EW-02 §2.4): "designation" and "adoption", never
 * "endorsement"; "stop" and "withdraw", never "revoke"; no DID, schema or
 * ledger outside SCR-DSG-04, where an engineer acts on the exact method.
 *
 * Two sentences must survive review unchanged: `proposal.ndiAccess` and
 * `status.stoppedStatement`. Do not reword them without the Product Owner.
 */

import type { DesignationStage } from '@/features/designations/designationContract'

export const designationCopy = {
  mock: {
    title: 'Dummy data',
    note: 'These screens are not connected to the platform yet. What you see and do here is a sample, and nothing is saved.',
    previewAs: 'Look at the authority’s screens as',
    organisation: 'Organisation',
    role: 'Role',
    owner: 'Owner',
    member: 'Member',
    identity: 'Identity',
    identityConfirmed: 'Confirmed',
    identityNotConfirmed: 'Not confirmed',
    reset: 'Reset the samples',
  },

  /** Who, when the platform gives an id and Studio can't find the name. */
  people: {
    you: 'You',
    anotherAdministrator: 'Another administrator',
    newOrganisation: 'A new organisation',
    unnamedOrganisation: (shortId: string): string => `Organisation ${shortId}`,
    reference: (reference: string): string => `Reference: ${reference}`,
  },
  /** A new organisation's designation ends with its invitation. */
  endedWithInvitation: {
    INVITATION_EXPIRED: 'the organisation’s invitation expired.',
    INVITATION_REVOKED: 'the organisation’s invitation was revoked.',
    INVITATION_DECLINED: 'the organisation declined its invitation.',
    INVITATION_VOID: 'the organisation’s invitation could no longer be used.',
  } as Record<string, string | undefined>,

  /** Words for where a designation stands, for the status pill. */
  stage: {
    AWAITING_APPROVAL: 'waiting for a second administrator',
    AWAITING_OWNERSHIP: 'waiting for ownership',
    AWAITING_AUTHORITY: 'waiting for the organisation',
    AWAITING_ACTIVATION: 'checks not passing',
    ACTIVE: 'designated',
    WITHDRAWN: 'withdrawn',
  } satisfies Record<DesignationStage, string>,
  stopped: 'stopped',
  /** Every check passed, but NDI's public list hasn't taken it (E17–E21). */
  notListed: 'not on the trusted list yet',
  /** Accepted, and why it isn't on yet isn't a failed check, or isn't known. */
  notSwitchedOn: 'not switched on yet',
  /** The authority's own view of an accepted designation, before it is on. */
  waitingForYou: 'Waiting for you',
  notLive: 'Not live',

  nav: {
    designations: 'Designations',
    authority: 'Authority',
  },

  common: {
    organisation: 'Organisation',
    legalIdentity: 'Legal identity',
    official: 'Official',
    willConfirm: 'Will confirm',
    youWouldConfirm: 'You would confirm',
    legalBasis: 'Legal basis',
    legalReference: 'Reference',
    proposedBy: 'Proposed by',
    approvedBy: 'Approved by',
    accepted: 'Accepted',
    anNdiAdministrator: 'NDI administrator',
    withdrawnBy: 'Withdrawn by',
    reason: 'Reason',
    on: (who: string, date: string): string => `${who}, ${date}`,
    loading: 'Loading…',
    notFoundTitle: 'We can’t find that designation',
    notFoundMessage:
      'It may have been removed, or the link may be wrong. Go back to the list to find it.',
    backToList: 'Back to designations',
    couldntLoad: 'We couldn’t load this. Nothing has changed.',
    /** The platform refused the read, as it does for a platform admin. */
    notVisibleTitle: 'You can’t see this organisation’s designation',
    notVisibleMessage:
      'Your role in it doesn’t include this. If you belong to another organisation, switch to it at the top of the page.',
    retry: 'Try again',
    unreachable: 'We couldn’t reach the platform. Nothing has changed.',
    wrongState:
      'This designation has moved on since you opened it. Reload to see where it stands.',
    reasonLabel: 'Your reason',
    reasonRequired: 'Give a reason.',
    notAllowed:
      'Only the owner of your organisation can decide on this. Nothing has changed.',
    /** Kind E: an owner isn't enough, it has to be the official NDI named. */
    notAllowedOfficial:
      'Only the official NDI named can decide on this, once they own your organisation here. Nothing has changed.',
    /** The same refusal, on the administrator's screens. */
    notAllowedAdmin:
      'Your account can’t decide on this designation. Nothing has changed.',
    identityNeeded:
      'Confirm your identity first, then try again. Nothing has changed.',
    protectedOrganisation:
      'This is the platform’s own organisation, so it can’t be designated.',
    invalid: 'The platform didn’t accept this. Nothing has changed.',
    /** The owner's part is recorded; trying again finishes it. */
    ndiNotAccepted:
      'NDI’s service account hasn’t taken up its access yet, so it still can’t send in your name. Try again in a moment, or contact NDI if this continues.',
    /** The platform has no NDI service account to give the access to yet. */
    ndiNotReady:
      'NDI hasn’t finished setting up its side, so this can’t be recorded yet. Nothing has changed. Contact NDI.',
  },

  /** The administrator's list: every pending item reachable, never only by email. */
  list: {
    /** The group the administrator pages sit under, as the prototype has it. */
    group: 'NDI administration',
    crumb: 'Designations',
    title: 'Designations',
    intro:
      'Which authority confirms which kind of business. A designation makes an organisation the root of trust for those businesses, so it takes two administrators, the organisation’s own acceptance, and checks before it switches on — and even then nothing is live until the authority agrees what people will be asked.',
    propose: 'Propose a designation',
    awaitingApproval: 'Waiting for approval',
    withAuthority: 'Waiting for the organisation',
    checksNotPassing: 'Accepted — checks not passing yet',
    designated: 'Designated',
    ended: 'Ended',
    nothingToApprove: 'Nothing is waiting for your approval.',
    nothingToApproveMessage:
      'Designations a colleague proposes come here for a second administrator.',
    nothingWithAuthority: 'Nothing is waiting for an organisation to accept.',
    nothingChecking: 'Nothing is waiting on the activation checks.',
    nothingDesignated: 'No organisation is designated yet.',
    proposedLine: (who: string, date: string): string =>
      `Proposed by ${who}, ${date}`,
    approvedLine: (who: string, date: string): string =>
      `Approved by ${who}, ${date}`,
    acceptedLine: (who: string, date: string): string =>
      `Accepted by ${who}, ${date}`,
    sinceLine: (date: string): string => `Since ${date}`,
    endedLine: (date: string): string => `Ended ${date}`,
    delisted: 'taken off the trusted list',
  },

  /** SCR-DSG-01 */
  propose: {
    crumb: 'Propose',
    title: 'Propose a designation',
    organisationLabel: 'Organisation',
    organisationHelp:
      'An organisation already on the platform. The official you name below will be asked to accept.',
    organisationPlaceholder: 'Choose an organisation',
    /** Goes once the platform lists every organisation (ngotag-platform #138). */
    organisationOnlyYours:
      'For now, only organisations you belong to are listed.',
    organisationsLoading: 'Loading organisations…',
    organisationsFailed: 'We couldn’t load your organisations.',
    organisationsNone:
      'You don’t belong to an organisation that can be proposed.',
    officialLabel: 'The authority’s official',
    officialHelp: (organisation: string): string =>
      `Who at ${organisation} will take it over? Use the name and email agreed with them. When this is approved, they’re invited to become the owner, and every other account in the organisation, your team’s included, becomes a member.`,
    officialNameLabel: 'Name',
    officialEmailLabel: 'Email',
    officialNameRequired: 'Enter the official’s name.',
    officialEmailRequired: 'Enter the official’s email address.',
    officialEmailInvalid: 'Enter an email address, like name@agency.gov.bt.',
    scopeLabel: 'It will confirm',
    heldBy: (authority: string, entityType: string): string =>
      `${authority} is already the foundational issuer for ${entityType}. Replacing it isn’t supported yet.`,
    legalBasisLabel: 'Legal basis',
    legalBasisPlaceholder:
      'For example, the licensing of businesses under the Ministry’s mandate',
    legalReferenceLabel: 'Reference (optional)',
    legalReferencePlaceholder: 'Reference, for example NDI/DSG/2026/002',
    summaryEmpty: (organisation: string): string =>
      `Choose what ${organisation} will confirm.`,
    summary: (organisation: string, entityTypes: string): string =>
      `${organisation} will be able to issue the credential that makes ${entityTypes} real on the platform. Nothing else.`,
    immutable:
      'Once this is approved and switched on, the scope can’t be edited. Widening it later means a new designation and a second approval.',
    secondApproval:
      'A different administrator has to approve this before anything happens.',
    submit: 'Propose',
    submitting: 'Proposing…',
    cancel: 'Cancel',
    saveDraft: 'Save and finish later',
    draftSaved: 'Saved on this device. Come back to finish it.',
    organisationRequired: 'Choose an organisation.',
    scopeRequired: 'Choose at least one thing it will confirm.',
    legalBasisRequired: 'State the legal basis.',
    legalBasisTooLong: (over: number): string =>
      `Shorten the legal basis and reference by ${over} characters.`,
    sentTitle: 'Proposed. A different administrator has to approve it.',
    sentMessage: (organisation: string): string =>
      `Nothing has happened for ${organisation} yet. After a second administrator approves it, ${organisation} is asked to accept it.`,
    goToList: 'Go to pending list',
    failed: 'Nothing was proposed. What you entered is still here. Try again.',
    /** No answer came back, so it may have been recorded. */
    uncertain:
      'We couldn’t confirm that this was proposed. Look for it in the list before you try again. What you entered is still here.',
  },

  /** SCR-DSG-02 */
  review: {
    crumb: 'Designation',
    title: 'Approve a designation',
    kicker: 'Designation proposed',
    means: (organisation: string, entityTypes: string): string =>
      `${organisation} would become the authority that confirms ${entityTypes} on the platform: when a business says it is registered with them, they answer.`,
    selfApproval:
      'You proposed this designation, so a different administrator has to approve it.',
    canApprove: (names: string): string => `${names} can.`,
    anyoneElseCanApprove: 'Any other administrator can.',
    approveUnavailable: 'Approve is unavailable because you proposed this.',
    guidance: (organisation: string): string =>
      `Approving asks ${organisation} to accept. Refusing means it is never asked. Asking for more information changes nothing — the proposal stays here.`,
    approve: 'Approve',
    refuse: 'Refuse',
    ask: 'Ask for more information',
    withdrawIt: 'Withdraw it',
    withdraw: 'Withdraw this designation',
    approveTitle: (organisation: string): string => `Approve ${organisation}?`,
    approveBody: (organisation: string, singular: string): string =>
      `${organisation} will be able to create the credential that makes ${singular} real. Everyone on the platform will trust what it issues.`,
    stopsHeading: 'What this stops',
    stops: (organisation: string): string[] => [
      `${organisation} is asked to accept.`,
      'It is recorded with your name as the second administrator — permanently.',
      'Nothing switches on until it accepts and the activation checks pass.',
    ],
    approveConfirm: 'Approve',
    approving: 'Recording…',
    cancel: 'Cancel',
    approved: (organisation: string): string =>
      `Approved. ${organisation} has been asked to accept.`,
    refuseTitle: 'Why are you refusing?',
    refuseHelp: 'The proposer is told your reason, as you write it.',
    refuseSubmit: 'Refuse this designation',
    refused: 'Refused. The proposer has been told your reason.',
    askTitle: 'What do you need to know?',
    askHelp: 'This asks the proposer. It changes nothing.',
    askSubmit: 'Send the question',
    asked: 'Asked. The proposal stays open.',
    askedBy: (name: string, question: string): string =>
      `${name} asked: ${question}`,
    answeredBy: (name: string, answer: string): string =>
      `${name} replied: ${answer}`,
    reply: 'Reply',
    replyTitle: 'Your reply',
    replyHelp:
      'It’s shown here to the administrator who asked. The proposal stays open.',
    replySubmit: 'Send the reply',
    replied: 'Replied. The proposal stays open.',
    /** The platform gave only the organisation's id. */
    unnamed: (id: string): string =>
      `We can’t show this organisation’s name yet. Its ID is ${id}. Check it with the administrator who proposed this before you decide.`,
    /** Kind N: decided with the invitation that brings the organisation in. */
    onInvitation:
      'This came with the invitation to a new organisation, so it’s decided there, not here.',
    /** The same, once approved: its acceptance is the invitation's too. */
    invitationUnanswered: (organisation: string): string =>
      `${organisation} hasn’t accepted its invitation yet.`,
    openApprovals: 'Open approvals',
    openInvitations: 'Open invitations',
    withdrawHelp: 'Your reason is shown to the organisation.',
    withdrawn: 'Withdrawn.',
    waiting: (organisation: string): string =>
      `${organisation} hasn’t accepted yet.`,
    waitingForOwnership: (
      official: string,
      organisation: string,
      date: string,
    ): string =>
      `Waiting for ${official} to take ownership of ${organisation} since ${date}.`,
    /** The platform doesn't say which of the two is outstanding. */
    waitingForOfficial: (
      official: string,
      organisation: string,
      date: string,
    ): string =>
      `Waiting since ${date} for ${official} to take ownership of ${organisation} and accept this.`,
    withdrawMayCancelInvitation: (official: string): string =>
      `Your reason is shown to the organisation. If ${official} hasn’t taken ownership yet, their invitation is cancelled too.`,
    approvedNoEmail: (official: string): string =>
      `Approved, but the invitation email to ${official} didn’t go. Send it again below.`,
    resendEmail: 'Send the invitation email again',
    resending: 'Sending…',
    resent: (official: string): string =>
      `Sent the invitation email to ${official} again.`,
    notResent: 'The email didn’t go. Try again in a while.',
    approvedOwnership: (official: string, organisation: string): string =>
      `Approved. ${official} has been invited to take ownership of ${organisation}.`,
    withdrawCancelsInvitation: (official: string): string =>
      `Your reason is shown to the organisation. Withdrawing also cancels ${official}’s invitation to take ownership.`,
    handoverDeclined: (official: string, organisation: string): string =>
      `${official} declined to take ownership of ${organisation}.`,
    handoverDeclinedNote: 'The designation is withdrawn and nothing changed.',
    proposeAgain: 'Propose again',
    delisted: (organisation: string): string =>
      `${organisation} has been taken off NDI’s public list of trusted organisations, because its designation was not switched on.`,
    sampleKicker: 'Sample only',
    sampleOwnershipHelp:
      'On the platform, the official answers their invitation. Here you can play their part. Taking ownership opens what they see next.',
    sampleTakeOwnership: 'They take ownership',
    sampleDeclineOwnership: 'They decline',
    notOn: (organisation: string): string =>
      `It hasn’t been switched on. If it shouldn’t go ahead, withdraw it with a reason. ${organisation} is told.`,
    checksFailing: 'Accepted, but not every activation check passes yet.',
    /** The platform doesn't say how the checks went. */
    awaitingChecks:
      'Accepted, but not switched on yet. It switches on when every activation check passes.',
    seeChecks: 'See the checks',
    seeFailedChecks: 'See which checks failed',
    designatedNote: (date: string): string =>
      `Designated since ${date}. Nothing is live yet: the organisation still needs to agree what people will be asked.`,
    refusedBy: (who: string, reason: string): string =>
      `${who} refused this: ${reason}`,
    withdrawnNotice: (reason: string): string =>
      `This designation was withdrawn: ${reason}`,
    declinedByAuthority: (who: string, reason: string): string =>
      `${who} declined it: ${reason}`,
    ended: 'This designation has ended. It confers nothing.',
    notAdmin: 'Only administrators can decide on a designation.',
  },

  /** SCR-DSG-03 — the most consequential screen in the document. */
  proposal: {
    crumb: 'Authority',
    title: 'What is being proposed',
    kicker: 'What this means',
    means: (organisation: string, entityTypes: string): string =>
      `NDI is asking ${organisation} to be the authority that confirms ${entityTypes} on the platform. When a business says it is registered with you, you are the one who answers.`,
    accessKicker: 'NDI’s access',
    /** Must survive review unchanged (UX-EW-02 §2.4). */
    ndiAccess:
      'To ask a person for their identity on your behalf, NDI’s service account needs to be a member of your organisation. When you accept, you add it. You can see it in your members list and remove it at any time, without asking us. That account can only send the request you approve. NDI hosts your organisation’s keys, as it does for every organisation on the platform — so this is a permission you control, not a technical barrier.',
    notLive:
      'Accepting this doesn’t switch anything on. Nothing happens in your name until you agree what people will be asked.',
    /** Kind E only, for an organisation NDI handed over (FLOW-ORG-02 S9). */
    apiSecretKicker: 'Your API secret',
    apiSecret:
      'NDI’s systems still hold your organisation’s API secret and use it to issue and verify in your name. They can’t change who has access to your organisation. Changing the secret stops that, and stops those systems working, so agree it with NDI first.',
    /** "Identity not confirmed" (FLOW-ORG-02 A2), in place of the decision. */
    identityNeeded: 'To accept or decline this, first confirm your identity.',
    identitySafety: 'Nothing has been accepted or declined.',
    confirmIdentity: 'Confirm your identity',
    decline: 'You can decline. Nothing is created and NDI is told.',
    accept: 'Accept',
    /** Kind N, which accepted by its invitation (FLOW-ORG-02 step 2). */
    grant: 'Grant NDI’s access',
    accepting: 'Recording…',
    declineButton: 'Decline',
    declineTitle: 'Why are you declining?',
    declineHelp: 'NDI is told your reason, as you write it.',
    declineSubmit: 'Decline this designation',
    cancel: 'Cancel',
    print: 'Print what is being proposed',
    notOwner: (owner: string): string =>
      `Only the owner of your organisation can decide on this.${owner ? ` That is ${owner}.` : ''} You can read it and print it.`,
    /** Kind E: said to every other member, an owner included. */
    notOfficial:
      'Only the official NDI named can decide on this, once they own your organisation here. You can read it and print it.',
    acceptedMessage: (organisation: string): string =>
      `${organisation} has accepted, and granted NDI's access.`,
    acceptedNext:
      'Nothing is live yet. NDI finishes switching this on — its service account then appears in your members list — and then you agree what people will be asked, for each kind of business. Until you do, nobody can verify with you.',
    continue: 'Continue to your authority console',
    declinedTitle: 'Declined',
    declinedMessage: 'Nothing was created, and NDI has been told.',
    withdrawnTitle: 'NDI has withdrawn this designation',
    withdrawnMessage: (reason: string): string =>
      `NDI has withdrawn this designation${reason ? `: ${reason}` : ''}. Nothing was switched on.`,
    contactNdi: 'Contact NDI',
    alreadyDecided:
      'This has already been decided. Reload to see where it stands.',
    /** The proposal names a different organisation from the one being viewed. */
    notYours:
      'This proposal is for a different organisation. Switch to the organisation it names to decide on it.',
    /** NDI hasn't approved the proposal yet, so there is nothing to decide. */
    notReadyTitle: 'This isn’t ready for you yet',
    notReadyMessage:
      'NDI is still approving this proposal. You will be told when it is ready for you to read and decide on.',
    notReadyOwnership: (official: string, organisation: string): string =>
      `This is waiting for ${official} to take ownership of ${organisation}. Once they have, they decide on it.`,
  },

  /** SCR-DSG-04 — the one screen where the platform’s own words are used. */
  activation: {
    crumb: 'Activation',
    title: 'Activation result',
    intro: (organisation: string, entityTypes: string): string =>
      `${organisation} · ${entityTypes}. Before it switches on, NDI checks the organisation can actually do this. Each check says who resolves it if it fails.`,
    pass: 'Passed',
    fail: 'Failed',
    notRun: 'Not run',
    oneFailed: 'One check failed. Nothing has been switched on.',
    manyFailed: (count: number): string =>
      `${count} checks failed. Nothing has been switched on.`,
    resolvedByNdi: 'Resolved by NDI',
    resolvedByAuthority: 'Resolved by the organisation',
    observed: 'Observed',
    grant: 'Grant them',
    granting: 'Granting…',
    lastRun: (date: string): string => `Last run ${date}.`,
    rerun: 'Re-run checks',
    rerunning: 'Running the checks…',
    copy: 'Copy details for the authority',
    copied: 'Copied.',
    view: 'View the designation',
    continue: 'Continue',
    withdraw: 'Withdraw this designation',
    withdrawHelp: 'Your reason is shown to the organisation.',
    withdrawSubmit: 'Withdraw this designation',
    cancel: 'Cancel',
    stillFailing: 'Still failing. Nothing has changed.',
    grantedOthersFailing:
      'Access granted. Another check still fails, so nothing has been switched on.',
    checks: {
      P1: 'Approved by two administrators',
      P2: 'Accepted by the organisation, and NDI’s access granted',
      P3: 'Organisation set up — agent and wallet',
      P4: 'Issuing identity is did:ethr on the national network',
      P5: 'Entitlements: schema creation, issuance, verification',
      P6: 'No other foundational issuer for these entity types',
      P8: 'Only the official has more than member access',
    },
    /** E1 */
    e1: (organisation: string): string =>
      `This designation is waiting for ${organisation} to accept it.`,
    /** E2 */
    e2: (organisation: string): string =>
      `${organisation} hasn’t finished setting up. They need to complete that before this can be switched on.`,
    /** E3 — the only place the method is named. */
    e3: (organisation: string, observed: string): string =>
      `This organisation’s issuing identity is ${observed}. A foundational issuer has to use did:ethr on the national network. ${organisation} adds this themselves — NDI can’t do it for them.`,
    /** E3, unseeded network. */
    e3Unseeded: (namespace: string): string =>
      `This organisation’s issuing identity is on a network we can’t resolve (${namespace}). Don’t activate — this will fail later, at issuance, looking like something else.`,
    /** E4 */
    e4: (organisation: string, missing: string): string =>
      `${organisation} is missing: ${missing}. NDI grants these.`,
    /** E16 */
    e16: (organisation: string, accounts: string, official: string): string =>
      `Other accounts in ${organisation} have more than member access: ${accounts}. Only ${official} can have more than member access before this is switched on.`,
    resolvedByOfficial: (official: string): string =>
      `Resolved by ${official}, in the members list`,
    /** After the checks: NDI's public list (FLOW-ORG-02 step 4a). NDI only. */
    registryKicker: 'NDI’s public list of trusted organisations',
    checksPassedHeldBack:
      'Every check passed, but nothing has been switched on yet.',
    /**
     * E17. The specification adds "We’re trying again"; the platform doesn't
     * yet, so this says how to. Put it back when it does.
     */
    e17: (authority: string): string =>
      `We couldn’t add ${authority} to NDI’s public list of trusted organisations yet. Nothing is switched on until it works. Re-run the checks to try again.`,
    /** E18 */
    e18: 'This organisation’s issuing identity is already on NDI’s public list under another organisation. Don’t switch this on until that is put right.',
    /** E19 */
    e19: (authority: string, reason: string): string =>
      `NDI’s public list of trusted organisations refused to add ${authority}: ${reason}. Nothing is switched on. Put this right, then switch it on again.`,
    /** E21 */
    e21: (authority: string): string =>
      `NDI’s public list of trusted organisations has ${authority}, but no longer trusts its issuing identity. Nothing is switched on until that is put right.`,
    /** E20, before the listing could be undone. */
    stillListed: (authority: string): string =>
      `${authority} wasn’t switched on, but it couldn’t be taken off NDI’s public list of trusted organisations yet.`,
    /** FLOW-ORG-02 step 4. */
    accessKicker: 'NDI’s access',
    ndiAccess: (organisation: string): string =>
      `NDI’s service account couldn’t take up its access to ${organisation} yet. Nothing is switched on. Re-run the checks to try again.`,
    platformSaid: (reason: string): string => `The platform said: ${reason}`,
    noIdentity: 'not set',
    unknownNetwork: 'unknown',
    anotherAuthority: 'Another authority',
    /** E5 */
    e5: (authority: string, entityType: string): string =>
      `${authority} is already the foundational issuer for ${entityType}. Only one authority can be, so this can’t be switched on.`,
    /** Success */
    success: (organisation: string): string =>
      `${organisation} is designated. Nothing is live yet — they need to agree what people will be asked, for each kind of business.`,
    notChecked: 'These checks have not been run yet.',
    /** On the platform: it answers with the results only when they are run. */
    runTitle: 'Run the checks to see where this stands.',
    runMessage:
      'The results of an earlier run aren’t kept here. If every check passes, this designation is switched on.',
    run: 'Run the checks',
    alreadyRunning:
      'These checks are already being run for this designation. Try again in a moment.',
    unknownOutcome:
      'We lost touch with the platform, so we don’t know how the checks ended. Reload to see whether this is switched on.',
    copyForNdi: 'Copy details',
    copyFailed: 'Your browser didn’t allow copying. Select the text instead.',
    notCheckedMessage:
      'They run once the organisation has accepted the designation.',
  },

  /** SCR-DSG-05 — a region of the authority console. */
  status: {
    crumb: 'Authority',
    title: 'Your authority',
    designation: 'Your designation',
    summary: (organisation: string, entityTypes: string): string =>
      `${organisation} is the authority that confirms ${entityTypes} on the platform.`,
    confirms: 'Confirms',
    proposedAndApproved: 'Proposed and approved',
    accepted: 'Accepted',
    switchedOn: 'Switched on',
    finishing:
      'You’ve accepted. NDI is finishing switching it on. Nothing is needed from you.',
    pendingMessage: (organisation: string, entityTypes: string): string =>
      `NDI has proposed that ${organisation} act as the authority that confirms ${entityTypes}.`,
    pendingOpen: 'Review it',
    /** Must survive review unchanged (UX-EW-02 §3.2, matches SCR-ADO-04). */
    stoppedStatement:
      'New verifications have stopped until this is put right. Businesses already verified are not affected.',
    stoppedHeading: 'Stopped',
    stoppedIdentity: (organisation: string): string =>
      `${organisation}’s issuing identity has changed since it was designated.`,
    stoppedUnavailable: (organisation: string): string =>
      `${organisation} is no longer available, so requests in its name are refused. Its designation is unchanged.`,
    stoppedAction: 'Put the previous issuing identity back, or contact NDI.',
    none: 'Your organisation has no designation.',
    noneMessage:
      'When NDI proposes one, it appears here for you to read and decide on.',
    withdrawnHeading: 'Withdrawn',
    withdrawnMessage: (reason: string): string =>
      `This designation was withdrawn${reason ? `: ${reason}` : '.'}`,
    /** The organisation's own decline, not a withdrawal by NDI. */
    declinedMessage: (reason: string): string =>
      `Your organisation declined this: ${reason}`,
    withdrawnNothing:
      'Nothing is live in your name. Businesses already verified are not affected.',
  },

  /** SCR-DSG-05 — removing NDI's access, and turning it back on (FLOW-ORG-03 A3, A4). */
  ndiAccess: {
    heading: 'NDI’s access',
    present:
      'NDI’s service account can send the request you approved, in your name. Remove it and that stops immediately.',
    removed:
      'NDI’s service account can no longer send in your name. Your designation and what you’ve agreed are unchanged, and you can turn it back on.',
    /** For anyone who can't turn it back on themselves. */
    removedReadOnly:
      'NDI’s service account can no longer send in your name. Your designation and what you’ve agreed are unchanged.',
    membersList: 'Your members list',
    cancel: 'Cancel',
    remove: {
      open: 'Remove NDI’s access',
      title: 'Remove NDI’s access?',
      lead: 'NDI’s service account will no longer be able to send requests in your name, from this moment. What you’ve agreed stays agreed, and you can turn it back on.',
      consequences: [
        'Businesses can’t verify with you while it’s removed.',
        'Businesses already verified are not affected.',
      ],
      confirm: 'Remove NDI’s access',
      working: 'Removing…',
      done: 'NDI’s service account can no longer send requests in your name. What you’ve agreed stays agreed.',
    },
    restore: {
      open: 'Turn NDI’s access back on',
      title: 'Turn NDI’s access back on?',
      lead: 'You add NDI’s service account to your organisation again, as when you accepted. It can again send the request you approved, in your name, for each kind of business that’s live.',
      consequences: [
        'Nothing is adopted again. What you agreed is unchanged.',
        'You can remove it again at any time.',
      ],
      confirm: 'Turn it back on',
      working: 'Turning it back on…',
      done: 'NDI’s service account can send requests in your name again.',
    },
    notOwner: 'Only the owner of your organisation can change this.',
    identityNeeded:
      'To turn NDI’s access back on, first confirm your identity.',
    confirmIdentity: 'Confirm your identity',
    /** Someone else changed it, here or in the members list. */
    alreadyChanged:
      'NDI’s access has changed since you opened this page. Check where it stands now, then try again if you need to.',
  },
} as const

export const stageLabel = (stage: DesignationStage): string =>
  designationCopy.stage[stage]
