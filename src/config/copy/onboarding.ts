/**
 * User-facing copy for account sign-up (Entity Wallet Flow 1, FLOW-ONB-01).
 *
 * Source: UX-EW-01 v0.24, §3.2 (SCR-ONB-01 to SCR-ONB-05) and §3.5 (ONB-01
 * error content), in the ndi-delegated-authority-docs repository.
 *
 * Every string the sign-up screens show lives here, not in components
 * (UX-EW-01 §2.4): Dzongkha is deferred from the first release (UXD-07), and
 * keeping the copy in one place is what makes adding it later cheap.
 *
 * First-release cuts (FLOW-ONB-01 §1.1) are already applied: no resend
 * control, no 7-day expiry note, and E1 keeps the platform's own message.
 */
export const signUpCopy = {
  /** SCR-ONB-01 — Sign up */
  signUp: {
    heading: 'Create your account',
    body: "You'll need an email address you can open now. We'll send you a link to confirm it.",
    emailLabel: 'Email address',
    emailPlaceholder: 'name@company.bt',
    emailHelper:
      "Use an address you check — we'll send anything important here.",
    proxyNotice:
      "This account should belong to you, not to someone helping you. When you verify an organisation you'll confirm your identity, and this account will then be recorded as yours.",
    /** A one-line summary; the full checklist is on SCR-ONB-04. */
    passwordPolicySummary: (symbols: string): string =>
      `You'll set a password next: at least 8 characters, with a lowercase and an uppercase letter, a number, and one of these symbols: ${symbols}`,
    continue: 'Continue',
    continuing: 'Sending…',
    alreadyHaveAccount: 'Already have an account?',
    signIn: 'Sign in',
    emailInvalid: 'Enter an email address, like name@company.bt.',
    emailRequired: 'Enter your email address.',
    /** Offline / degraded — the request never reached the platform. */
    notSent: 'Your request was not sent, and nothing was created. Try again.',
    /** Any other failure without a message from the platform. */
    genericFailure:
      "We couldn't continue with that address. Try again shortly.",
    /** ONB-01/A1 — an invitee who already has an account. */
    alreadyHaveAccountForInvitation:
      'You already have an account — sign in to accept this invitation.',
  },

  /**
   * SCR-ONB-01 — "Disabled / no permission": public sign-up is switched off
   * and the person did not come from an invitation.
   */
  signUpClosed: {
    heading: 'Sign-up is by invitation',
    body: 'New accounts are created by invitation for now. If you have been invited, open the link in your invitation email to create your account.',
    request:
      'No invitation yet? Contact support and tell us who you are and why you need access.',
    contactSupport: 'Contact support',
    alreadyHaveAccount: 'Already have an account?',
    signIn: 'Sign in',
  },

  /** SCR-ONB-02 — Check your email */
  checkEmail: {
    heading: 'Check your email',
    bodyBeforeAddress: "We've sent a link to",
    bodyAfterAddress: 'Open it to carry on.',
    bodyNoAddress:
      "We've sent a link to the address you entered. Open it to carry on.",
    closeNote: 'You can close this page — the link will still work.',
    wrongAddress: 'Wrong address?',
    changeIt: 'Change it',
    didNotArrive: "Didn't arrive?",
    contactSupport: 'Contact support',
    alreadyHaveAccount: 'Already have an account?',
    signIn: 'Sign in',
  },

  /** SCR-ONB-03 — Link outcome. No email address is ever shown here. */
  linkOutcome: {
    checkingHeading: 'Checking your link',
    checkingBody: 'This takes a moment.',
    confirmedHeading: 'Your email is confirmed',
    confirmedBody: 'Next, choose a password.',
    continue: 'Continue',
    /** ONB-01/E3 */
    usedHeading: 'This link has already been used',
    usedBody:
      'Sign in — if you have forgotten your password, you can reset it from the sign-in page. If you never finished creating your account, start again or contact support.',
    signIn: 'Sign in',
    /** First release: a malformed or unknown link (expiry is deferred). */
    invalidHeading: "This link isn't valid",
    invalidBody: 'Contact support if you need a new one.',
    contactSupport: 'Contact support',
    startAgain: 'Start again',
    /** Offline / degraded */
    offlineHeading: "We couldn't check your link",
    offlineBody: 'The link has not been used up. Try again.',
    retry: 'Try again',
  },

  /** SCR-ONB-04 — Set your password */
  setPassword: {
    heading: 'Set your password',
    subheading: 'Your name and a password',
    firstNameLabel: 'First name',
    lastNameLabel: 'Last name',
    passwordLabel: 'Password',
    confirmPasswordLabel: 'Confirm password',
    passwordPolicyHeading: 'Your password needs:',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    createAccount: 'Create account',
    creatingAccount: 'Creating account…',
    accountCreated: 'Your account is ready. Taking you to sign in…',
    changeEmail: 'Change',
    passwordPlaceholder: 'Choose a password',
    confirmPasswordPlaceholder: 'Enter it again',
    startAgain: 'Start again',
    firstNameRequired: 'Enter your first name.',
    lastNameRequired: 'Enter your last name.',
    nameTooShort: 'Enter at least two characters.',
    nameTooLong: 'Use 50 characters or fewer.',
    passwordRequired: 'Enter a password.',
    confirmRequired: 'Enter your password again.',
    passwordsDoNotMatch: "The passwords don't match.",
    /** ONB-01/E8 — completed with the unmet rule, lower-cased. */
    passwordNeeds: (rule: string): string => `Your password needs ${rule}.`,
    /** ONB-01/E5 */
    couldNotFinish:
      "We couldn't finish setting up your account. Nothing you entered was lost — try again.",
    /** Offline / degraded */
    notSent: 'Your details were not sent. Nothing was submitted — try again.',
    /** ONB-01/E9 — set-password token expired or used */
    expiredHeading: 'This link has expired',
    expiredBody: "We'll send a new one to the address you confirmed.",
    sendNewLink: 'Send me a new link',
    sendingNewLink: 'Sending…',
    newLinkSentHeading: 'Check your email',
    newLinkSentBody: "We've sent a new link to the address you confirmed.",
    newLinkFailed: "We couldn't send a new link. Try again.",
    /** ONB-01/E9 — no set-password token, or one the platform does not recognise */
    invalidHeading: "This link isn't valid",
    /** A confirmed address with no token: the platform can't issue one from here yet. */
    stuckHeading: "We can't finish this sign-up here",
    stuckBody:
      'Your email is confirmed, but we need to send you a new link to set a password. Contact support and we will sort it out.',
    contactSupport: 'Contact support',
  },

  /** SCR-ONB-05 — You're in — what next (empty state) */
  accountReady: {
    heading: 'Your account is ready',
    body: "There's nothing here yet. To use the platform, add the organisation you act for — we'll check its registration and set it up.",
    addOrganisation: 'Add your organisation',
    expectingInvitation:
      "If you're expecting an invitation from someone else, you don't need to do this — ask them to resend it.",
  },

  /** Left-rail copy on the Bhutan NDI auth shell. */
  rail: {
    emailTitleLead: 'Set up your',
    emailTitleEmphasis: 'account',
    emailLead:
      'One account, whichever side you are on — issue credentials, ask for proofs, or both.',
    passwordTitleLead: 'Set a password you',
    passwordTitleEmphasis: 'won’t reuse',
    passwordLead:
      'It guards every credential you issue and every proof you request, so give it length over cleverness.',
  },

  /** The "Step N of 2" progress label on the auth shell. */
  stepOf: (step: number, total: number): string => `Step ${step} of ${total}`,
  freePlanNotice:
    'You are registering using the Free plan with limited usage. Upgrade to avoid any interruptions.',
} as const

/** Where "Contact support" goes from the sign-up screens. */
export const SUPPORT_ROUTE = '/legal/support'
