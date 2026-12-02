import type { BlockedAction } from './identityConfirmation'

/**
 * Every word on "Confirm your identity" (SCR-ONB-06, UX-EW-01 v0.25), in one
 * place so Dzongkha can be added later without touching the screen (UX-EW-01
 * §2.4: English only at first release).
 *
 * Copy marked SPEC is quoted from SCR-ONB-06 or §3.5 and must not be reworded
 * here: change the spec first. Copy marked NOT IN SPEC fills a gap the spec
 * leaves; it is listed for the UX/UI Designer to confirm.
 *
 * Never add the CID or the anchor to any string here: neither is shown anywhere.
 */
export const confirmIdentityText = {
  // SPEC: heading; "Confirm your identity" everywhere — heading, body and entry links.
  pageTitle: 'Confirm your identity',
  breadcrumbProfile: 'Profile',
  // SPEC: body, shown before the person approves (ADR-001 Transparency).
  body: 'We’ll ask your NDI wallet for your name and citizenship ID. We keep your name and a protected reference to your citizenship ID, so this account can only ever be yours.',
  // SPEC: primary button.
  confirm: 'Confirm with my NDI wallet',
  // SPEC: secondary actions.
  notNow: 'Not now',
  noWalletLink: 'I don’t have the NDI wallet app',

  // NOT IN SPEC: the spec asks the QR code or deep link to name NDI as the party
  // asking; the name must match what the wallet shows (§3.4 Authority attribution).
  askingParty: 'Bhutan NDI',
  waitingScan: (party: string): string =>
    `${party} is asking for your name and citizenship ID. Scan this code with your NDI wallet app.`,
  waitingScanSameDevice: (party: string): string =>
    `${party} is asking for your name and citizenship ID.`,
  openWallet: 'Open the NDI wallet app',
  qrLabel: 'QR code for the Bhutan NDI identity request',
  waitingIndicator: 'Waiting for the request to be scanned…',

  // NOT IN SPEC: the request screen's layout and copy, from the Entity Wallet
  // prototype (SCR-ACC-ID). The spec body is split here: the share list says
  // what is asked, `kept` says what is kept.
  pageLead:
    'You need to confirm your identity once, before you send, approve, propose or accept an invitation, an accreditation or a designation.',
  kept: 'We keep your name and a protected reference to your citizenship ID, so this account can only ever be yours.',
  requestTitle: 'Bhutan NDI is asking who you are',
  requestPurpose: 'Approve the request in your NDI wallet app.',
  sharingHeading: 'What you will share',
  sharing: [
    'Your full name, as it is on your citizen ID',
    'Your citizenship ID number',
  ],
  notSharingHeading: 'Not shared',
  notSharing: [
    'Your date of birth, gender or anything else on your citizen ID',
    'Anything else in your NDI wallet',
  ],
  walletNeverReceives:
    'Your wallet proves who you are. It never receives the organisation’s keys or credentials.',
  status: {
    waitingScan: {
      label: 'Waiting to be scanned',
      detail: 'Scan the code with the Bhutan NDI Wallet on your phone.',
    },
    waitingScanSameDevice: {
      label: 'Waiting for you to open the wallet',
      detail:
        'Open Bhutan NDI Wallet on this phone and answer the request there.',
    },
    // Detail is SPEC (Waiting for your answer).
    waitingAnswer: {
      label: 'Waiting for your answer',
      detail: 'Check your NDI wallet and approve the request.',
    },
    // Label is SPEC (Checking).
    checking: {
      label: 'Checking…',
      detail: 'Your answer has arrived. This takes a moment.',
    },
  },
  timeLeft: (time: string): string => `Expires in ${time}`,

  // NOT IN SPEC: a short status heading on every state (status-display-guide §2.2), so
  // the state is clear at a glance; the spec copy follows it unchanged.
  statusHeading: {
    default: 'Not confirmed yet',
    starting: 'Preparing the request',
    success: 'Confirmed',
    declined: 'Declined in the wallet',
    timedOut: 'Timed out',
    noWallet: 'No NDI wallet app',
    alreadyUsed: 'Already linked to another account',
    offline: 'You’re offline',
    serviceUnavailable: 'Service unavailable',
    alreadyConfirmed: 'Already confirmed',
    roleAccount: 'Role account',
  },
  startingDetail: 'Sending the request to Bhutan NDI…',
  mockPanel: {
    label: 'Mock data · stands in for scanning with your phone',
    labelAnswer: 'Mock data · stands in for answering in the wallet',
    scan: 'Simulate the scan',
    approve: 'Simulate approving',
  },

  // NOT IN SPEC: the NDI scan card, as in the Entity Wallet prototype and other NDI verifiers.
  scanCard: {
    titleBefore: 'Scan with ',
    titleBrand: 'Bhutan NDI',
    titleAfter: ' Wallet',
    mockCaption: 'Not a working code — mock data',
    stepOpen: 'Open Bhutan NDI Wallet on your phone',
    stepScanBefore: 'Tap the scan button',
    stepScanAfter: 'located on the menu bar and scan the QR code',
    videoGuide: 'Watch video guide',
    noWallet: 'Don’t have the Bhutan NDI Wallet?',
    downloadNow: 'Download now',
    googlePlayTop: 'GET IT ON',
    googlePlayName: 'Google Play',
    appStoreTop: 'Download on the',
    appStoreName: 'App Store',
    getSupport: 'Get support',
    callSupport: 'Call Bhutan NDI support',
    emailSupport: 'Email Bhutan NDI support',
  },
  // SPEC: Waiting for your answer.
  waitingAnswer: 'Check your NDI wallet and approve the request.',
  // SPEC: Checking.
  checking: 'Checking…',
  // SPEC: Waiting states offer Cancel.
  cancel: 'Cancel',

  // SPEC: Success; the person's own verified name, no CID.
  success: (name: string): string => `Confirmed as ${name}.`,
  // NOT IN SPEC: if the platform sends no name.
  successNoName: 'Confirmed.',
  // SPEC: Continue is the fallback if the return does not happen.
  continue: 'Continue',

  // SPEC: Declined.
  declined: 'Nothing was saved.',
  // SPEC: Timed out (the request lasts 5 minutes).
  timedOut: 'The request lasted 5 minutes and has expired. Nothing was saved.',
  // SPEC: No wallet.
  noWallet:
    'You need the NDI wallet app for this — there’s no other way to confirm your identity.',
  // SPEC (by role): another Platform Admin or NDI support for an administrator; NDI support for an organisation's official.
  noWalletWhoToAskAdmin:
    'If you need help, ask another Platform Admin or NDI support.',
  noWalletWhoToAskOfficial: 'If you need help, ask NDI support.',
  // SPEC: where to get the app.
  getTheApp: 'Get the NDI wallet app:',
  googlePlay: 'Google Play',
  appStore: 'App Store',
  // SPEC: No wallet action.
  haveItNow: 'I have it now',
  // SPEC: Already used; names neither the other account nor its address.
  alreadyUsed: 'This identity is already linked to another account.',
  signInExisting: 'Sign in to the account you already have',
  contactSupport: 'Contact support',
  // SPEC: Offline banner.
  offline: 'Nothing was saved.',
  retry: 'Retry',
  // SPEC: Service unavailable.
  serviceUnavailable:
    'We can’t check your identity right now. Nothing was saved — try again shortly.',
  // SPEC: Declined, timed out and service unavailable offer Try again.
  tryAgain: 'Try again',

  // NOT IN SPEC: SCR-ONB-06 removes the entry for these accounts; a direct visit lands here.
  alreadyConfirmed:
    'Your identity is already confirmed. There’s nothing more to do.',
  roleAccount:
    'This is a role account, such as the NDI root account. Role accounts are never confirmed with a person’s identity.',
  backToProfile: 'Back to your profile',

  // NOT IN SPEC: the toast for an action refused with E15 on a screen that has
  // no inline entry of its own; the message is the platform's (#157).
  neededToast:
    'Confirm your identity with your NDI wallet before you continue.',
  neededToastAction: 'Confirm your identity',
} as const

/**
 * SPEC (SCR-ONB-06 Body from a blocked action, §3.5 ONB-02/E15): the action it
 * unlocks, as "To {action}, first confirm your identity."
 */
export const blockedActionLine: Record<BlockedAction, string> = {
  invite:
    'To invite or approve agency and administrator invitations, first confirm your identity.',
  'approve-invitation':
    'To invite or approve agency and administrator invitations, first confirm your identity.',
  'accept-invitation':
    'To accept this invitation, first confirm your identity.',
}

/**
 * SPEC (SCR-ONB-06 Safety line): shown in every error state, matched to the
 * blocked action, so nobody thinks the scan cost them what they were doing.
 * Omitted when the person came from account settings.
 */
export const safetyLine: Record<BlockedAction, string> = {
  // NOT IN SPEC: the spec has lines for an invitation (the invitee's), an
  // approval, a proposal and an acceptance; none for issuing an invitation.
  invite: 'Your invitation hasn’t been sent.',
  'approve-invitation': 'Nothing has been approved.',
  'accept-invitation': 'Your invitation is still waiting.',
}

/** Where the "no wallet" state sends people to get the app. */
export const walletStoreLinks = {
  googlePlay: 'https://play.google.com/store/search?q=bhutan%20ndi',
  appStore: 'https://apps.apple.com/search?term=bhutan%20ndi',
} as const

/** "Contact support" in the already-used state: Bhutan NDI support, not Studio's marketplace support. */
export const ndiSupportEmail =
  process.env.NEXT_PUBLIC_NDI_SUPPORT_EMAIL || 'ndifeedback@bhutanndi.bt'

/** Bhutan NDI's support line, on the scan card. */
export const ndiSupportPhone =
  process.env.NEXT_PUBLIC_NDI_SUPPORT_PHONE || '1199'

/** "Watch video guide" on the scan card; the button is left out until a guide's address is set. */
export const ndiVideoGuideUrl =
  process.env.NEXT_PUBLIC_NDI_VIDEO_GUIDE_URL || undefined
