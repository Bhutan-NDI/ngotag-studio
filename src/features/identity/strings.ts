import type { BlockedAction } from './identityConfirmation'

/**
 * Every word on "Confirm your identity" (SCR-ONB-06, UX-EW-01 v0.26), in one
 * place so Dzongkha can be added later without touching the screen (UX-EW-01
 * §2.4: English only at first release).
 *
 * Copy marked SPEC is quoted from SCR-ONB-06 or §3.5 and must not be reworded
 * here: change the spec first. Copy marked NOT IN SPEC fills a gap the spec
 * leaves; it is listed for the UX/UI Designer to confirm.
 *
 * "Citizenship ID" appears only in the privacy sentence and the not a
 * citizenship ID state (UXD-06, UXD-61). Never add the CID or the anchor to
 * any string here: neither is shown anywhere.
 */
export const confirmIdentityText = {
  // SPEC: heading; "Confirm your identity" everywhere — heading, body and entry links.
  pageTitle: 'Confirm your identity',
  breadcrumbProfile: 'Profile',
  // NOT IN SPEC: a lead line under the heading, from the Entity Wallet prototype.
  pageLead:
    'You need to confirm your identity once, before you send, approve, propose or accept an invitation, an accreditation or a designation.',
  // SPEC: body, the privacy sentence naming Bhutan NDI Studio as the party
  // asking (UXD-62), shown before the person approves (ADR-001 Transparency).
  body: 'Bhutan NDI Studio will ask your NDI wallet for your name and citizenship ID. We keep your name and a protected reference to your citizenship ID, so this account can only ever be yours.',
  // SPEC: primary button.
  confirm: 'Confirm with my NDI wallet',
  // SPEC: secondary actions.
  notNow: 'Not now',
  noWalletLink: 'I don’t have the NDI wallet app',

  // NOT IN SPEC: a short status heading on every state (status-display-guide
  // §2.2), so the state is clear at a glance; the spec copy follows it unchanged.
  statusHeading: {
    default: 'Not confirmed yet',
    starting: 'Opening Bhutan NDI',
    checking: 'Checking…',
    success: 'Confirmed',
    declined: 'Declined in the wallet',
    timedOut: 'Timed out',
    cancelled: 'Cancelled',
    notAccepted: 'Not accepted',
    notCitizenshipId: 'Not a citizenship ID',
    noWallet: 'No NDI wallet app',
    alreadyUsed: 'Already linked to another account',
    offline: 'You’re offline',
    serviceUnavailable: 'Service unavailable',
    alreadyConfirmed: 'Already confirmed',
    roleAccount: 'Role account',
  },
  // NOT IN SPEC: while the request is created, before the move to the hosted page.
  startingDetail:
    'Taking you to Bhutan NDI to scan with your NDI wallet. You’ll come back here after.',
  // NOT IN SPEC: under SPEC "Checking…", while the platform exchanges the code.
  checkingDetail: 'Your answer has arrived. This takes a moment.',

  // SPEC: Success; the person's own verified name, no CID.
  success: (name: string): string => `Confirmed as ${name}.`,
  // NOT IN SPEC: if the platform sends no name.
  successNoName: 'Confirmed.',
  // NOT IN SPEC: what happens next, as SCR-ONB-06 Success describes it.
  successReturning:
    'Taking you back. What you entered is kept: press the button once more to finish.',
  // SPEC: Continue is the fallback if the return does not happen.
  continue: 'Continue',

  // SPEC: Declined.
  declined: 'Nothing was saved.',
  // SPEC: Timed out (the request lasts 5 minutes).
  timedOut: 'The request lasted 5 minutes and has expired. Nothing was saved.',
  // SPEC: Cancelled.
  cancelled: 'Nothing was saved.',
  // SPEC: Not accepted; never the reason.
  notAccepted:
    'We couldn’t confirm your identity from that answer. Nothing was saved.',
  // SPEC: Not a citizenship ID.
  notCitizenshipId:
    'This needs your citizenship ID. A passport or work permit can’t be used here. Nothing was saved.',
  // SPEC: No wallet.
  noWallet:
    'You need the NDI wallet app for this — there’s no other way to confirm your identity.',
  // SPEC (by role): another Platform Admin or NDI support for an administrator; NDI support for an organisation's official.
  whoToAskAdmin: 'If you need help, ask another Platform Admin or NDI support.',
  whoToAskOfficial: 'If you need help, ask NDI support.',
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
  // SPEC: error states offer Try again.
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
  invite: 'Your invitation hasn’t been sent.',
  'approve-invitation': 'Nothing has been approved.',
  'accept-invitation':
    'Nothing has been accepted. Your invitation is still waiting.',
}

/** Where the "no wallet" state sends people to get the app. */
export const walletStoreLinks = {
  googlePlay: 'https://play.google.com/store/search?q=bhutan%20ndi',
  appStore: 'https://apps.apple.com/search?term=bhutan%20ndi',
} as const

/** "Contact support": Bhutan NDI support, not Studio's marketplace support. */
export const ndiSupportEmail =
  process.env.NEXT_PUBLIC_NDI_SUPPORT_EMAIL || 'ndifeedback@bhutanndi.bt'

/** The stand-in for the hosted page, shown only with mock data. */
export const mockHostedText = {
  title: 'Stand-in for the NDI Hosted Verification page',
  intro:
    'Mock data. In the real flow, id.bhutanndi.com shows the QR code and the waiting, declined and expired states here, then sends you back to Studio. Choose how this one ends:',
  approve: 'Approve',
  approvePassport: 'Answer with a passport',
  approveRefused: 'Answer the platform refuses',
  approveInUse: 'Answer with an identity already in use',
  approvedButFailed: 'Approve, but return with error=failed',
  decline: 'Decline',
  expire: 'Let it expire',
  cancel: 'Cancel',
  fail: 'Fail',
} as const
