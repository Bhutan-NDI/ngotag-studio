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
 * The QR code, deep link, "what you will share" and the waiting states are on
 * the NDI Hosted Verification page now, in its words, not here.
 *
 * Never add the CID or the anchor to any string here: neither is shown anywhere.
 */
export const confirmIdentityText = {
  // SPEC: heading; "Confirm your identity" everywhere — heading, body and entry links.
  pageTitle: 'Confirm your identity',
  breadcrumbProfile: 'Profile',
  // SPEC: body, shown before the person approves (ADR-001 Transparency). Names
  // Bhutan NDI Studio, the party the hosted page and the wallet show as asking.
  body: 'Bhutan NDI Studio will ask your NDI wallet for your name and citizenship ID. We keep your name and a protected reference to your citizenship ID, so this account can only ever be yours.',
  // SPEC: primary button.
  confirm: 'Confirm with my NDI wallet',
  // SPEC: secondary actions.
  notNow: 'Not now',
  noWalletLink: 'I don’t have the NDI wallet app',

  // NOT IN SPEC: the line under the heading, from the Entity Wallet prototype.
  pageLead:
    'You need to confirm your identity once, before you send, approve, propose or accept an invitation, an accreditation or a designation.',

  // NOT IN SPEC: a short status heading on every state, so the state is clear
  // at a glance; the spec copy follows it unchanged.
  statusHeading: {
    default: 'Not confirmed yet',
    starting: 'Opening Bhutan NDI',
    checking: 'Checking…',
    success: 'Confirmed',
    declined: 'Declined in the wallet',
    timedOut: 'Timed out',
    cancelled: 'Request cancelled',
    notAccepted: 'Not confirmed',
    notCitizenshipId: 'This ID can’t be used',
    noWallet: 'No NDI wallet app',
    alreadyUsed: 'Already linked to another account',
    offline: 'You’re offline',
    serviceUnavailable: 'Service unavailable',
    tooMany: 'Too many tries',
    lost: 'Request not found',
    alreadyConfirmed: 'Already confirmed',
    roleAccount: 'Role account',
  },
  // NOT IN SPEC: while the request is created, before the browser leaves for the hosted page.
  startingDetail: 'Taking you to Bhutan NDI…',
  // SPEC (Checking); the detail is NOT IN SPEC.
  checking: 'Your answer has arrived. This takes a moment.',
  // NOT IN SPEC: if checking takes longer than expected.
  checkAgain: 'Check again',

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
  // NOT IN SPEC: the person left the hosted page without answering.
  cancelled: 'You stopped the request before answering. Nothing was saved.',
  // SPEC (Not accepted): never says why the answer was refused.
  notAccepted:
    'We couldn’t confirm your identity from that answer. Nothing was saved.',
  // SPEC: Not a citizenship ID; UXD-61 allows "citizenship ID" here. Followed
  // by who to ask, by role, as for No wallet.
  notCitizenshipId:
    'This needs your citizenship ID. A passport or work permit can’t be used here. Nothing was saved.',
  // SPEC: No wallet.
  noWallet:
    'You need the NDI wallet app for this — there’s no other way to confirm your identity.',
  // SPEC (by role): another Platform Admin or NDI support for an administrator;
  // NDI support for an organisation's official.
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
  // SPEC: Offline banner; its action is Try again (b4ca706).
  offline: 'Nothing was saved.',
  // SPEC: Service unavailable.
  serviceUnavailable:
    'We can’t check your identity right now. Nothing was saved — try again shortly.',
  // NOT IN SPEC: more than 10 requests in an hour (#161).
  tooMany:
    'You’ve tried too many times in the last hour. Wait a while, then try again. Nothing was saved.',
  // NOT IN SPEC: back from the hosted page, but there is no request to finish
  // here (another tab or browser, a new sign-in, or it ran out).
  lost: 'We couldn’t find the request to finish. Start again to confirm your identity.',
  // SPEC: these states offer Try again.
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
  // SPEC: SCR-DSG-03, Identity not confirmed (UX-EW-02 v0.9).
  'decide-designation':
    'To accept or decline this, first confirm your identity.',
  // NOT IN SPEC: worded as the line above.
  'restore-ndi-access':
    'To turn NDI’s access back on, first confirm your identity.',
  // NOT IN SPEC: the administrator's side, worded as the invitations' line.
  'manage-designation':
    'To propose or approve a designation, first confirm your identity.',
  // NOT IN SPEC: as above, for SCR-DSG-04.
  'activate-designation':
    'To run the activation checks, first confirm your identity.',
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
  'decide-designation': 'Nothing has been accepted or declined.',
  'restore-ndi-access': 'NDI’s access hasn’t been changed.',
  'manage-designation': 'Nothing has been proposed or approved.',
  'activate-designation': 'Nothing has been switched on.',
}

/** Where the No wallet state sends people to get the app. */
export const walletStoreLinks = {
  googlePlay: 'https://play.google.com/store/search?q=bhutan%20ndi',
  appStore: 'https://apps.apple.com/search?term=bhutan%20ndi',
} as const

/** "Contact support": Bhutan NDI support, not Studio's marketplace support. */
export const ndiSupportEmail =
  process.env.NEXT_PUBLIC_NDI_SUPPORT_EMAIL || 'ndifeedback@bhutanndi.bt'
