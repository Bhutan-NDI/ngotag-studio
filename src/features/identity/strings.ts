/**
 * Every word on "Confirm your identity", in one place so Dzongkha can be added
 * later without touching the screen (English only at first release).
 *
 * The privacy copy is ADR-001's own ("Transparency"): what is asked (name and
 * citizenship ID number only) and what is kept. Never add the CID or the
 * anchor to any string here: neither is shown anywhere.
 */
export const confirmIdentityText = {
  pageTitle: 'Confirm your identity',
  breadcrumbProfile: 'Profile',
  lead: 'Tie this account to you with one scan of your Bhutan NDI Wallet. Many people share a name; nobody shares a citizenship ID, so this account can only ever be yours, and nobody can set one up in your name.',
  whyNeededForAction:
    'This needs a confirmed identity. Confirm who you are, then go back and carry on.',

  requestTitle: 'Bhutan NDI is asking who you are',
  keptAndWhy:
    'We keep your name and a protected reference to your citizenship ID, so this account can only ever be yours.',
  sharingHeading: 'You will share',
  sharing: [
    'Your full name, as it is on your citizen ID',
    'Your citizenship ID number',
  ],
  notSharingHeading: 'You will not share',
  notSharing: [
    'Your date of birth, gender or anything else on your citizen ID',
    'Anything else in your NDI wallet',
  ],
  start: 'Continue',
  noWalletLink: 'I don’t have the NDI wallet',

  scanTitle: 'Scan with Bhutan NDI Wallet',
  scanHint: 'Open the Bhutan NDI Wallet app on your phone and scan this code.',
  openWallet: 'Open Bhutan NDI Wallet',
  or: 'or',
  qrLabel: 'QR code for the Bhutan NDI identity request',
  timeLeft: (time: string): string => `The request expires in ${time}`,
  waitingForScan: 'Waiting for you to scan the code…',
  scanned: 'Approve the request in your Bhutan NDI Wallet.',
  cancel: 'Cancel',

  approvedTitle: (name: string): string => `This account is yours, ${name}`,
  approvedTitleNoName: 'This account is now yours',
  approvedBody:
    'It can only ever belong to you. Whenever you prove who you are later, it’s checked against this.',
  continueBack: 'Continue',
  backToProfile: 'Back to your profile',

  declinedTitle: 'You didn’t approve the request',
  declinedBody: 'Nothing was shared. Your account isn’t confirmed yet.',

  timedOutTitle: 'The request ran out of time',
  timedOutBody:
    'Nothing was shared. Start again when you have your phone to hand.',

  noWalletTitle: 'You’ll need the NDI wallet to confirm who you are',
  noWalletBody:
    'Bhutan NDI Wallet is on the App Store and Google Play. Setting it up adds your identity.',
  haveItNow: 'I have it now',
  googlePlay: 'Get it on Google Play',
  appStore: 'Download on the App Store',

  inUseTitle: 'Your identity is already tied to another account',
  inUseBody:
    'Each citizen can have only one account, so this one can’t be confirmed. Sign in with the account you set up before, or contact Bhutan NDI support if you don’t recognise it.',

  alreadyConfirmedTitle: 'Your identity is already confirmed',
  alreadyConfirmedBody:
    'This account is tied to you. There is nothing more to do.',

  unavailableTitle: 'We couldn’t start the request',
  unavailableBody: 'Nothing was shared. Please try again in a few minutes.',

  roleAccountTitle: 'This account isn’t tied to a person',
  roleAccountBody:
    'It is NDI’s shared root account, used only to set up the first administrators. Role accounts are never confirmed with a citizen’s identity.',

  tryAgain: 'Try again',
  startAgain: 'Start again',

  profileConfirmed: 'Identity confirmed',
  profileNotConfirmed: 'Identity not confirmed',
  profileConfirmAction: 'Confirm your identity',
} as const

/** Where the "no NDI wallet" state sends people to get the app. */
export const walletStoreLinks = {
  googlePlay: 'https://play.google.com/store/search?q=bhutan%20ndi',
  appStore: 'https://apps.apple.com/search?term=bhutan%20ndi',
} as const
