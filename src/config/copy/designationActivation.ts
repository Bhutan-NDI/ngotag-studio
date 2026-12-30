/** SCR-DSG-04 — the one screen where the platform’s own words are used. */
export const activationCopy = {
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
  /** On the button, while the panel says `runningChecks`. */
  running: 'Running…',
  runningChecks: 'Running the checks…',
  copy: 'Copy details for the authority',
  copied: 'Copied',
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
  viewAcceptance: 'View the acceptance status',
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
  viewIncumbent: 'View the incumbent',
  /** Success */
  success: (organisation: string): string =>
    `${organisation} is designated. Nothing is live yet — they need to agree what people will be asked, for each kind of business.`,
  notChecked: 'The checks haven’t run yet.',
  /** On the platform: it answers with the results only when they are run. */
  runTitle: 'Run the checks to see where this stands.',
  runMessage:
    'The results of an earlier run aren’t kept here. If every check passes, this designation is switched on.',
  run: 'Run the checks',
  alreadyRunning:
    'These checks are already being run for this designation. Try again in a moment.',
  /** UX-EW-02 SCR-DSG-04, "Checks cannot run". */
  checksUnread:
    'The checks couldn’t finish. Nothing has changed, and the designation stays pending. Try again in a moment.',
  unknownOutcome:
    'We lost touch with the platform, so we don’t know how the checks ended. Reload to see whether this is switched on.',
  copyForNdi: 'Copy details',
  copyFailed: 'Your browser didn’t allow copying. Select the text instead.',
  notCheckedMessage: 'They run when the organisation accepts.',
} as const
