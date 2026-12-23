import type {
  InvitationKind,
  InvitationPurpose,
  InvitationStatus,
} from '@/features/platformInvitations/invitationContract'

/**
 * User-facing copy for agency (Kind O) and platform-admin (Kind A)
 * invitations, FLOW-ONB-02.
 *
 * Source: UX-EW-01 v0.25 (ndi-delegated-authority-docs PR #17), §3.2
 * SCR-INV-01 to SCR-INV-05 and §3.5 (ONB-02 error content), with the
 * SCR-ONB-06 safety lines for E15. Every string the invitation screens show
 * lives here (UX-EW-01 §2.4). The spec writes {Inviter}, {organisation} and
 * {Name} as placeholders; those are the function arguments below.
 */

export const purposeLabel: Record<InvitationPurpose, string> = {
  FOUNDATIONAL_ISSUER: 'Confirm registrations as a foundational issuer',
  ACCREDITATION: 'Be approved to verify or issue',
  BUSINESS_REGISTRATION: 'Register as a business',
}

export const kindLabel: Record<InvitationKind, string> = {
  ORGANISATION: 'Agency official',
  PLATFORM_ADMIN: 'Platform administrator',
}

/** Status words, also the keys StatusPill colours by. */
export const statusLabel: Record<InvitationStatus, string> = {
  PENDING_APPROVAL: 'waiting for a second administrator',
  PENDING: 'sent',
  ACCEPTED: 'accepted',
  DECLINED: 'declined',
  REJECTED: 'not approved',
  EXPIRED: 'expired',
  REVOKED: 'cancelled',
  VOID: 'no longer valid',
}

export const invitationCopy = {
  /** The root account's display name on the invitee's screens (UXD-56). */
  rootInviterName: 'Bhutan NDI root administrator',
  platformTeam: 'the NDI platform team',
  /** When the platform doesn't name the other administrator. */
  anotherAdmin: 'another administrator',
  adminOrganisation: 'the Bhutan NDI platform',

  /** The Platform admins page: the invitation form for Kind A (prototype). */
  admins: {
    group: 'NDI administration',
    title: 'Platform admins',
    lead: 'The people who run the platform day to day. The root account brings on the first two; after that, administrators invite each other, and each invitation needs a second administrator to approve it.',
    formTitle: 'Invite a platform admin',
    formLead:
      'The invitation goes to this address. They open the link, set up their own account — name and password — and become a platform admin.',
    emailPlaceholder: 'name@bhutanndi.bt',
    /** The root account issues Kind A only, so the organisation page says so. */
    rootNoOrganisations:
      'The root account doesn’t bring organisations onto the platform — platform administrators do.',
    goToAdmins: 'Invite a platform admin',
  },

  /** SCR-INV-01 — Invite someone */
  invite: {
    title: 'Bring an organisation onto the platform',
    crumb: 'Invitations',
    kindLabel: 'Who are you inviting?',
    kindOrganisation: 'An agency official, to bring on their organisation',
    kindAdmin: 'A member of NDI staff, as a platform administrator',
    emailLabel: 'Their email address',
    emailPlaceholder: 'registrar@agency.gov.bt',
    emailHelper:
      'The invitation can only be accepted by someone signed in with this address.',
    orgNameLabel: 'Organisation to be registered',
    orgNameHelper: 'Its legal name, as registered.',
    registrationNumberLabel: 'Its legal identity',
    registrationNumberHelper:
      'Its registration number, if it has one. Optional.',
    purposeLabel: 'What it is being brought on for',
    purposeOptions: {
      FOUNDATIONAL_ISSUER: {
        title: 'To issue the credential that constitutes other organisations',
        note: 'A foundational issuer — a root of trust. Needs a second administrator.',
      },
      BUSINESS_REGISTRATION: {
        title: 'To register as an ordinary business',
        note: 'Registers as a business. No second administrator is needed.',
      },
    },
    scopeLabel: 'It will confirm',
    scopeHelper:
      'Once this is approved and switched on, the scope can’t be edited. Widening it later means a new designation and a second approval.',
    scopeRequired: 'Choose at least one thing it will confirm.',
    scopeLeftOut: (lines: string[]): string => {
      if (lines.length === 1) {
        return `The invitation you are correcting also covered ${lines[0]}, which isn’t on the list any more, so it isn’t ticked. Choose again if it should still be covered.`
      }
      const named = `${lines.slice(0, -1).join(', ')} and ${lines[lines.length - 1]}`
      return `The invitation you are correcting also covered ${named}, which aren’t on the list any more, so they aren’t ticked. Choose again if they should still be covered.`
    },
    legalBasisLabel: 'Legal basis',
    legalBasisHelper:
      'The law or order that gives it this role, with its reference. The approver sees this.',
    legalBasisPlaceholder:
      'For example, the licensing of businesses under the Ministry’s mandate, NDI/DSG/2026/002',
    purposeNoteLabel: 'What it will issue — for the approver',
    purposeNoteHelper: 'Optional. The approver sees this.',
    summaryHeading: 'What this invitation does',
    /** The side card's two lines, then its footnote (the prototype's wording). */
    doesRegister: (organisation: string): string =>
      `When they accept, they’ll register ${organisation} and become its owner — creating its own keys, not receiving any from NDI.`,
    doesRegisterFallback: 'the organisation',
    doesNotIssue:
      'It won’t be able to issue anything until its designation is activated.',
    doesNotActFor:
      'It won’t be able to act for anyone else until it is registered and verified.',
    expiryNote:
      'It expires if nobody accepts it, and you can revoke it at any time before then.',
    /** Grant summary, Kind O (purpose-specific line first). */
    grantOrganisation:
      'They’ll be able to register this organisation on the platform and become its owner. Nothing more is granted until it is registered.',
    /** Grant summary, Kind A — mirrors FLOW-ONB-02 Q7 and S2. */
    grantAdmin:
      'They’ll be able to administer the platform, including approving what other administrators propose. They won’t be able to approve anything they propose themselves.',
    /** Shown where a second approval is required (Kind O except business registration; Kind A). */
    approvalNotice:
      'This needs a second administrator to approve before it is sent.',
    send: 'Send invitation',
    sendForApproval: 'Send for approval',
    sending: 'Sending…',
    cancel: 'Cancel',
    sentQueued:
      'Recorded. It will be sent once a second administrator approves it.',
    sentDelivered: 'Sent.',
    sentNotDelivered: (address: string): string =>
      `Recorded, but we couldn't deliver it to ${address}. Check the address on the pending list.`,
    alreadyLive:
      'An invitation to this address is already open. It is on the pending list.',
    goToPending: 'Go to pending invitations',
    /** The result card that replaces the form once something has been sent. */
    seeInvitations: 'See invitations',
    openApprovals: 'Open the approvals queue',
    queuedMessage: (address: string): string =>
      `Nothing has been sent to ${address}. A different administrator has to approve this before it goes out — it’s in their approvals queue now.`,
    /** The result card that says what happened to the invitation just sent. */
    sentQueuedTitle: 'Waiting for a second administrator',
    sentDeliveredTitle: 'Invitation sent',
    sentNotDeliveredTitle: 'Recorded, but not delivered',
    alreadyLiveTitle: 'Already invited',
    inviteAnother: 'Invite someone else',
    /** "Correct the address": the original is cancelled only once this exists. */
    correctingNotice:
      'You’re correcting an invitation. The original is cancelled once this one is sent. The new one may need another administrator’s approval.',
    correctedOriginalCancelled: 'The original invitation has been cancelled.',
    correctedOriginalStillOpen:
      'The original invitation is still open: we couldn’t revoke it. Revoke it from the invitations list.',
    emailRequired: 'Enter the email address.',
    emailInvalid: 'Enter an email address, like name@agency.gov.bt.',
    orgNameRequired: 'Enter the organisation’s name.',
    purposeRequired: 'Choose what it is being brought on for.',
    legalBasisRequired: 'State the legal basis.',
    notAllowed:
      'Only platform administrators can invite agencies and administrators.',
    /** Root account (S9, P8) — Kind A only, custodians named, reason optional. */
    rootNotice:
      'You’re using the NDI root account. Name the custodians present — this is logged and every administrator is told. A reason helps them understand why.',
    custodiansLabel: 'Custodians present',
    custodianPlaceholder: 'Full name',
    addCustodian: 'Add another custodian',
    removeCustodian: 'Remove',
    custodiansRequired: 'Name at least one custodian who is present.',
    rootReasonLabel: 'Reason',
    rootReasonHelper: 'Optional. Logged with this use of the root account.',
  },

  /** SCR-INV-02 — Approvals */
  approvals: {
    title: 'Approvals',
    crumb: 'Approvals',
    lead: 'Invitations and new administrators another administrator has proposed. Each one needs a second person, so that no single account can bring a root of trust onto the platform or make someone an administrator.',
    emptyTitle: 'Nothing awaiting approval',
    emptyMessage: 'Invitations other administrators propose will appear here.',
    proposedBy: (name: string): string => `Proposed by ${name}`,
    daysLeft: (n: number): string =>
      `${n === 1 ? '1 day' : `${n} days`} left to decide`,
    /** v0.25 */
    deadlineRunning: (n: number): string =>
      `${n === 1 ? '1 day' : `${n} days`} left to decide. Asking a question doesn't pause this.`,
    confirmOrganisation:
      'This organisation will be able to issue credentials that everyone on the platform trusts.',
    confirmAdmin: (name: string): string =>
      `${name} will be able to administer the platform, including approving what other administrators propose.`,
    kicker: 'Invitation proposed',
    legalIdentity: 'Legal identity',
    broughtOnFor: 'Brought on for',
    invitationTo: 'Invitation to',
    proposedByLabel: 'Proposed by',
    willIssue: 'What it will issue',
    willConfirm: 'It will confirm',
    legalBasis: 'Legal basis',
    designationMissing: 'Not recorded',
    /** In place of the hint, when the platform would refuse the approval. */
    cannotApproveMissing: (mine: boolean): string =>
      `This invitation was made before its scope was recorded, so it can’t be approved. ${mine ? 'Withdraw' : 'Refuse'} it and send a new one.`,
    cannotApproveClosed: (mine: boolean): string =>
      `The designation this invitation would bring on is no longer open, so it can’t be approved. ${mine ? 'Withdraw' : 'Refuse'} it and send a new one.`,
    hint: 'Approving sends the invitation. Refusing means it is never sent.',
    approveTitle: (subject: string): string => `Approve ${subject}?`,
    approveStopsHeading: 'What happens',
    approveSends: (address: string): string =>
      `The invitation goes to ${address} now`,
    approveRecorded:
      'It is recorded with your name as the second administrator — permanently',
    approveNoIssue:
      'The organisation still issues nothing until its designation is activated',
    approveAndSend: 'Approve and send',
    refuseTitle: (subject: string): string => `Refuse ${subject}?`,
    refuseBody:
      'The invitation is never sent. If it should go ahead later, it has to be proposed again — and approved again.',
    withdrawIt: 'Withdraw it',
    withdrawTitle: (subject: string): string => `Withdraw ${subject}?`,
    withdrawBody:
      'The invitation is never sent. If it should go ahead later, it has to be proposed again — and approved again.',
    withdrawing: 'Withdrawing…',
    withdrawn: 'Withdrawn. Nothing was sent.',
    approve: 'Approve',
    approving: 'Approving…',
    refuse: 'Refuse',
    refusing: 'Refusing…',
    refuseReasonLabel: 'Why are you refusing it?',
    refuseReasonHelper: 'Required. The person who proposed it is shown this.',
    ask: 'Ask a question',
    askAgain: 'Ask again',
    asking: 'Sending…',
    questionLabel: 'Your question',
    questionHelper: 'It goes to the person who proposed it.',
    send: 'Send',
    cancel: 'Cancel',
    questionAsked: (asker: string, question: string): string =>
      `${asker} asked: ${question}`,
    waitingForReply: (proposer: string): string =>
      `Waiting for ${proposer} to reply.`,
    reply: (text: string): string => `Reply: ${text}`,
    /** E11 — in place of the controls, never after pressing them. */
    selfApproval:
      'You issued this invitation, so a different administrator must approve it.',
    approved: 'Approved and sent.',
    approvedNotDelivered: (address: string): string =>
      `Approved, but we couldn't deliver it to ${address}.`,
    refused: 'Refused. The person who proposed it has been told why.',
    asked: 'Question sent.',
    notRecorded: 'Your decision was not recorded. Try again.',
    readOnly:
      'You can’t reach the platform right now, so decisions are off. Try again shortly.',
    /** E13 — the screen isn't offered to root; this covers a direct visit. */
    notForRoot:
      'The root account doesn’t approve invitations. Approvals are made by two named administrators.',
  },

  /** SCR-INV-03 — Pending invitations */
  pending: {
    title: 'Organisation invitations',
    crumb: 'Invitations',
    lead: 'Organisations that cannot sign up for themselves — the authorities other organisations depend on — are brought on by invitation. A foundational issuer takes two administrators: one to propose it and a different one to approve it.',
    invite: 'Bring an organisation on',
    openHeading: 'Open',
    settledHeading: 'Settled',
    columns: ['Invited', 'Organisation', 'Sent', 'Expires', 'Status', ''],
    emptyTitle: 'No one is waiting on an invitation',
    emptyMessage:
      'Invitations to organisations being brought onto the platform appear here until they are accepted.',
    settledEmptyMessage: 'Invitations that have been settled appear here.',
    notSent: 'Not sent',
    invitedBy: (name: string): string => `by ${name}`,
    daysLeft: (n: number): string => `${n === 1 ? '1 day' : `${n} days`} left`,
    /** Before it is approved the inviter takes it back; after, it is revoked. */
    withdraw: 'Withdraw',
    adminOrganisation: 'Platform administrator',
    /** E8 */
    notDelivered: (address: string): string =>
      `We couldn't deliver to ${address}.`,
    /** E10 */
    awaitingApproval: 'Waiting for a second administrator to approve.',
    /** v0.25 — an approver's question */
    question: (approver: string, question: string): string =>
      `${approver} asked: ${question}`,
    replyGuidance: (approver: string): string =>
      `Your reply goes to ${approver}. If the answer changes the invitation, revoke it and send a new one — it will need approval again.`,
    replyLabel: 'Your reply',
    sendReply: 'Send reply',
    replySent: 'Reply sent.',
    /** E16 */
    refusedHeading: 'Another administrator did not approve this.',
    refusedReasonLabel: 'Reason:',
    /** The accessible name of a row's actions menu button. */
    actionsFor: (address: string): string => `Actions for ${address}`,
    resend: 'Resend',
    resent: 'Sent again.',
    revoke: 'Revoke',
    revokeConfirm:
      'Cancel this invitation? The link stops working straight away.',
    revoked: 'Cancelled.',
    /** v0.25 — correcting an address reissues, then cancels the original */
    correctAddress: 'Correct the address',
    stale: 'This list may be out of date — we couldn’t reach the platform.',
    retry: 'Try again',
    listUnavailableTitle: 'The invitation list isn’t available yet',
    listUnavailableMessage:
      'The platform doesn’t list agency and administrator invitations yet. Invitations you send are still recorded and emailed.',
    daysUnit: (n: number): string => (n === 1 ? '1 day' : `${n} days`),
  },

  /** SCR-INV-04 — Review invitation */
  review: {
    checking: 'Opening your invitation…',
    heading: (inviter: string, organisation: string): string =>
      `${inviter} has invited you to ${organisation}`,
    youWillOrganisation: (organisation: string): string =>
      `Register ${organisation} on the platform and become its owner.`,
    notIncludedOrganisation: (organisation: string): string =>
      `This does not let you act for ${organisation} yet. That comes once it is registered and verified.`,
    youWillAdmin:
      'Administer the Bhutan NDI platform, including approving what other administrators propose.',
    notIncludedAdmin:
      'This does not let you approve anything you propose yourself.',
    whatYouCanDo: 'What you’ll be able to do',
    whatItDoesNot: 'What this does not do',
    purposeNote: 'Why you’re being invited',
    expires: (date: string): string => `This invitation expires on ${date}.`,
    expiresLabel: 'Invitation expires',
    daysLeft: (n: number): string => `${n === 1 ? '1 day' : `${n} days`} left`,
    accept: 'Accept',
    accepting: 'Accepting…',
    decline: 'Decline',
    declining: 'Declining…',
    /** ONB-02/A1 */
    needAccount:
      'You’ll need an account to accept this. It takes a minute — we’ll bring you straight back here.',
    createAccount: 'Create an account',
    haveAccount: 'Already have an account?',
    signIn: 'Sign in',
    /** ONB-02/A2 */
    declined: 'You’ve declined this invitation.',
    signOut: 'Sign out',
    /** ONB-02/E4 */
    expired: (inviter: string): string =>
      `This invitation has expired. Ask ${inviter} to send you a new one.`,
    expiredRoot:
      'This invitation has expired. Ask the NDI platform team to send you a new one.',
    /** ONB-02/E5 — never says why */
    revoked: 'This invitation is no longer valid.',
    /** ONB-02/E6 — must read as a lapse, never as a rejection of them */
    void: (organisation: string): string =>
      `This invitation can no longer be accepted. Ask ${organisation}’s administrator to send a new one.`,
    voidAdmin:
      'This invitation can no longer be accepted. Ask the NDI platform team to send a new one.',
    /** ONB-02/E7 */
    alreadyAccepted: 'You’ve already accepted this invitation.',
    goOn: 'Continue',
    /** ONB-02/E9 */
    notCompleted:
      'We couldn’t complete this. Your link still works — try again shortly.',
    retry: 'Try again',
    /** v0.8 E17 */
    differentAddress:
      'This invitation is for a different email address. Sign in with the address it was sent to.',
    signInAsSomeoneElse: 'Sign in as someone else',
    /** v0.8 E18 */
    emailNotVerified: 'Verify your email address to open this invitation.',
    emailNotVerifiedHelp:
      'Open the verification link we emailed you when you created your account, then come back to this invitation. If you can’t find it, contact support.',
    contactSupport: 'Contact support',
    notFound: 'We can’t find this invitation. Check the link in your email.',
  },

  /** SCR-INV-05 — Invitation accepted */
  accepted: {
    headingOrganisation: (organisation: string): string =>
      `You’re in — next, register ${organisation}`,
    bodyOrganisation:
      'Registering takes a few steps: what kind of organisation it is, its registration details, and a check with your NDI wallet.',
    registerOrganisation: 'Register the organisation',
    continueRegistration: 'Continue setting up the organisation',
    headingAdmin: 'You’re now a platform administrator',
    bodyAdmin:
      'You can invite agencies and administrators, and approve what other administrators propose.',
    goToAdminConsole: 'Go to the admin console',
    signOut: 'Sign out',
  },

  /** Registering the organisation an accepted invitation names (FLOW-ORG-02 step 1). */
  registration: {
    lockedName: 'This is the name on your invitation.',
    unread:
      'We couldn’t read your invitation, so the organisation can’t be registered yet. Reload the page to try again.',
    /** E11 */
    unfinished:
      'Your organisation isn’t set up yet. Finish setting it up to continue.',
  },

  /** E15 → SCR-ONB-06, Confirm your identity (Wangchuk's screen). */
  identity: {
    toCreate:
      'To invite agencies and administrators, first confirm your identity.',
    toApprove:
      'To approve agency and administrator invitations, first confirm your identity.',
    toAccept: 'To accept this invitation, first confirm your identity.',
    confirm: 'Confirm your identity',
    /** Safety lines, so nobody thinks the check cost them the action. */
    safeInvitation: 'Your invitation is still waiting.',
    safeApproval: 'Nothing has been approved.',
    safeProposal: 'Your invitation hasn’t been sent.',
    safeAcceptance: 'Nothing has been accepted.',
  },

  /** Shared errors (§3.5, ONB-02). */
  errors: {
    /** E1 */
    notAllowed: 'You don’t have permission to do this.',
    /** E3 */
    alreadyAdmin: 'That person is already a platform administrator.',
    /** E12 */
    noSecondAdmin:
      'There’s no other administrator to approve this. Ask the root account custodians to restore one.',
    /** E13 / E14 */
    rootCannotApprove: 'The root account can’t approve invitations.',
    rootOutsideS9:
      'The root account can add administrators only while fewer than two are active, and only with the custodians named.',
    wrongState:
      'This invitation has changed since you opened it. Refresh to see where it stands.',
    invalid:
      'Some details are missing or not valid. Check the form and try again.',
    scopeTooMany:
      'A designation can name at most 10 credential types. Remove some and try again.',
    offline:
      'You’re offline or the platform can’t be reached. Nothing was changed — try again.',
    unavailable:
      'Something went wrong on our side. Nothing was changed — try again shortly.',
    signedOut: 'Your session has ended. Sign in again to carry on.',
    generic: 'That didn’t work. Nothing was changed — try again.',
  },
} as const
