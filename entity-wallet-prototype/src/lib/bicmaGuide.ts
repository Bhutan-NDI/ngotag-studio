import type { GuideScript } from "./demoPresentation";
import type { GuideChapter, GuideStep } from "./demoGuide";

/**
 * The BICMA guide. The showcase ends at chapter 6. Chapters 7 and 8 are an
 * optional look at licences: also in the first release, but live later and
 * reviewed separately.
 *
 * It starts on an empty platform and never resets, so each step relies on
 * the one before it. To show one part on its own, use the BICMA
 * presentation panel instead (lib/bicmaPresentation.ts): each part there
 * opens from a ready state.
 *
 * Steps name buttons exactly as they are on screen. If a button is renamed,
 * rename it here too.
 */
const CHAPTERS: GuideChapter[] = [
  { title: "Before you start", shows: "What the first release is, and who takes part" },
  { title: "NDI proposes BICMA", shows: "One administrator proposes, a second approves" },
  { title: "BICMA joins", shows: "Its official accepts, registers BICMA and grants NDI's access" },
  { title: "BICMA adopts", shows: "BICMA reads and adopts what each kind of licensee is asked" },
  { title: "A verifier is approved", shows: "Partner Bank is recognised, and its requests are logged" },
  { title: "What you have seen", shows: "What is still to settle, and what comes next" },
  { title: "Later: the licence", shows: "An ISP gets its licence as a credential" },
  { title: "Later: checking it", shows: "A bank checks the licence, and BICMA suspends it" },
];

const STEPS: GuideStep[] = [
  /* ---- 0 · Before you start ---- */
  {
    chapter: 0,
    title: "BICMA, first",
    happening:
      "The first release has one authority that can issue: BICMA, for Internet service providers and cable television operators. This run brings BICMA on from nothing. Everyone in it is made up, and the licence's fields are samples until BICMA sends its own.",
    doThis: "Press **Next**.",
    say: "Today a licence is a paper certificate. By the end you'll see what happens when it isn't.",
    persona: "tshering",
    route: "/dashboard",
  },
  {
    chapter: 0,
    title: "What today covers",
    happening:
      "Chapters 2 to 5 are today's session: BICMA joins and adopts, and NDI approves verifiers while every request is logged and none refused. Chapter 6 closes it. Chapters 7 and 8 are optional: they show licences being issued and checked. That is in the first release too, but goes live later, and those screens carry a Later stage tag.",
    doThis: "Press **Next**.",
    say: "Today is about bringing BICMA on. Licences come in their own session.",
    persona: "tshering",
    route: "/dashboard",
  },

  /* ---- 1 · NDI proposes BICMA ---- */
  {
    chapter: 1,
    title: "One administrator proposes",
    needs: "ready",
    happening:
      "Kinzang Dorji, an NDI administrator, proposes BICMA: who it is in law, which licences it confirms, the legal basis, and the official who will accept. The legal basis is a placeholder until BICMA confirms its reference.",
    doThis: "Press **Fill in BICMA's details**, read them through, then press **Send for approval**.",
    say: "Nothing has gone to BICMA yet. One person at NDI can't bring an authority on alone.",
    persona: "tshering",
    route: "/admin/invitations/new",
  },
  {
    chapter: 1,
    title: "A second administrator approves",
    needs: "proposed",
    happening:
      "Tshendu sees everything Kinzang entered. Only a different administrator can approve it, and only then does the invitation go out.",
    doThis: "Press **Approve**, then **Approve and send**.",
    persona: "tshendu",
    route: "/admin/approvals",
  },

  /* ---- 2 · BICMA joins ---- */
  {
    chapter: 2,
    title: "The invitation arrives",
    needs: "invited",
    happening:
      "This is the inbox of Namgay Lhamo, BICMA's official. The email says who is inviting BICMA, what for, and what happens next.",
    doThis: "Press **View the invitation**.",
    route: "/simulated/mail/inv-bicma",
  },
  {
    chapter: 2,
    title: "One scan to accept",
    needs: "invited",
    happening:
      "Namgay accepts with the Bhutan NDI Wallet on their own phone. That proves the right person accepted, and records it by name.",
    doThis: "Press **Simulate the scan** and wait for the next page.",
    say: "No forms, and no copies of an ID card.",
    route: "/invitation/inv-bicma",
  },
  {
    chapter: 2,
    title: "What happens next",
    needs: "accepted",
    happening: "The account is ready. This page lists the steps left, and who does each.",
    doThis: "Press **Register the organisation**.",
    route: "/invitation/inv-bicma/accepted",
  },
  {
    chapter: 2,
    title: "BICMA registers itself",
    needs: "accepted",
    happening:
      "BICMA's public identity is made here, in its own session. NDI doesn't create it and hand it over. It is a did:ethr identity on the national network.",
    doThis: "Press **Register Bhutan InfoComm and Media Authority**, wait for the three steps, then press **Continue to NDI's access**.",
    route: "/invitation/inv-bicma/register",
  },
  {
    chapter: 2,
    title: "BICMA grants NDI's access",
    needs: "registered",
    happening:
      "NDI's service account may send one request in BICMA's name, and nothing else. BICMA grants it, and can remove it at any time without asking NDI.",
    doThis: "Press **Grant NDI's access**. When the checks finish, press **See the activation result**.",
    say: "BICMA stays in charge of what is asked in its name.",
    persona: "bicma",
    route: "/designation/dsg-bicma",
  },
  {
    chapter: 2,
    title: "Designated and listed",
    needs: "designated",
    happening:
      "Every check passed. BICMA is on the NDI Trust Registry, the public list anyone can use to see which authority confirms which licence.",
    doThis: "Show the listing and the public identity, then press **Continue**.",
    persona: "bicma",
    route: "/admin/designations/dsg-bicma/activation",
  },

  /* ---- 3 · BICMA adopts ---- */
  {
    chapter: 3,
    title: "Nothing is asked until BICMA says so",
    needs: "designated",
    happening: "BICMA is designated, and nothing has been adopted. Internet service providers and cable operators are listed separately, because each is adopted separately.",
    doThis: "Under Internet service providers, press **Review and adopt**.",
    persona: "bicma",
    route: "/authority",
  },
  {
    chapter: 3,
    title: "What an ISP will be asked",
    needs: "designated",
    happening:
      "Two items from the citizen ID, each with its reason, and the credential the ISP will hold. NDI and BICMA review this together outside the system; this is where BICMA decides. Each field can be shared on its own.",
    doThis: "Go through the list of fields, then press **Continue to adopt**.",
    say: "These fields are samples. This is the list we need from BICMA by 15 January.",
    persona: "bicma",
    route: "/authority/isp",
  },
  {
    chapter: 3,
    title: "Adopted in BICMA's name",
    needs: "designated",
    happening:
      "Three things are adopted together: what the credential contains, what people are asked, and NDI's permission to ask. Each can be stopped separately later.",
    doThis: "Press **Adopt**, then **Adopt** again to confirm. Cable television works the same way, so do it too if there is time.",
    persona: "bicma",
    route: "/authority/isp/adopt",
  },

  /* ---- 4 · A verifier is approved ---- */
  {
    chapter: 4,
    title: "Every request is logged",
    needs: "adopted",
    happening:
      "Partner Bank has been asking people for information since before approvals existed. Its requests go through. The log marks each as having no approval, so NDI knows who to approve before approvals are enforced.",
    doThis: "Point to the marked requests, then press **Next**.",
    say: "Nothing is refused in the first release. We watch first, so nobody's service stops.",
    persona: "tshering",
    route: "/admin/requests-log",
  },
  {
    chapter: 4,
    title: "NDI finds who to approve",
    needs: "adopted",
    happening: "The same bank is listed here as operating without approval. An organisation that is already running is recognised, rather than starting again. Its own owner has to accept; NDI staff can't.",
    doThis: "Next to Partner Bank, press **Propose to verify**.",
    persona: "tshering",
    route: "/admin/accreditations",
  },
  {
    chapter: 4,
    title: "Propose what it may ask for",
    needs: "adopted",
    happening:
      "The form is filled from what the bank was seen asking for. NDI removes what its purpose doesn't need. The list is recorded with the approval; it isn't checked in the first release.",
    doThis: "Untick **Date of birth** and **Permanent address**, then press **Propose**.",
    persona: "tshering",
    route: "/admin/accreditations/new?recognise=org-bob:verifier",
    match: "^/admin/accreditations/new$",
  },
  {
    chapter: 4,
    title: "The second administrator again",
    needs: "verifierProposed",
    happening: "The same rule as for BICMA: a different administrator approves.",
    doThis: "Open **Partner Bank Ltd.** from the list, then press **Approve**.",
    persona: "tshendu",
    route: "/admin/accreditations",
    match: "^/admin/accreditations(/acc-[^/]+)?$",
  },
  {
    chapter: 4,
    title: "The bank accepts",
    needs: "verifierApproved",
    happening:
      "Yeshey Choden owns Partner Bank's account. They see in plain words what the bank is approved for, and accept with their own wallet.",
    doThis: "Press **Review it**, then **Accept with your NDI wallet**. Press **Set it up**, then **Simulate the scan**.",
    persona: "yeshey",
    route: "/dashboard",
    match: "^/(dashboard|verify-or-issue(/.*)?)$",
  },
  {
    chapter: 4,
    title: "The log shows the difference",
    needs: "verifier",
    happening: "The bank's next request is logged as approved. The earlier ones stay marked, because they were sent before the approval.",
    doThis: "At the bottom, press **Send a request from Partner Bank**, then look at the top of the log.",
    say: "The bank did nothing new. NDI can now tell the two apart.",
    persona: "tshering",
    route: "/admin/requests-log",
  },

  /* ---- 5 · What you have seen ---- */
  {
    chapter: 5,
    title: "Three things still to settle",
    needs: "verifier",
    happening:
      "The demo shows one answer to each. Licensees: Internet service provider and cable TV operator are their own kinds of organisation; the other way is a BICMA licence held by a company another authority registers. The licence: sample fields until BICMA sends its own by 15 January. BICMA's account: one owner; the other way is several.",
    doThis: "Ask the room about each one, and write down what they say. Then press **Next**.",
    say: "These are choices, not decisions. What fits how you work?",
    persona: "bicma",
    route: "/authority",
  },
  {
    chapter: 5,
    title: "What you have seen",
    needs: "verifier",
    happening:
      "BICMA joins, is listed, and adopts what people are asked. Verifiers are approved by two administrators. Every request is logged and none refused. Next in the first release come licences: issued, shared, renewed and suspended.",
    doThis: "Take questions, and stop here for the showcase. Press **Next** only if the room asks what licences will look like.",
    say: "Is this how your business works?",
    persona: "bicma",
    route: "/dashboard",
  },

  /* ---- 6 · Later: the licence ---- */
  {
    chapter: 6,
    title: "Later: a licensee signs up",
    needs: "verifier",
    happening:
      "From here on is a later stage of the first release, when licences are issued. Sonam Dolkar owns Dungkar Broadband, a made-up ISP, and gets an account as a person first.",
    doThis: "Press **Sonam Dolkar · ISP**, then **Continue**. On the next page press **Open Sonam Dolkar's inbox**.",
    say: "This is in the first release too, but it goes live later. BICMA reviews it separately.",
    route: "/sign-up",
    match: "^/sign-up(/check-email)?$",
  },
  {
    chapter: 6,
    title: "Confirm the address, then the person",
    continues: true,
    happening: "One link confirms the email address, and one scan ties the account to Sonam. The name comes from the wallet, so nobody can type a different one.",
    doThis:
      "Press **Confirm my email address**, **Continue**, then **Simulate the scan**. Choose any password of 12 characters with a capital, a number and a symbol, and press **Create account**.",
    route: "/simulated/mail/verify",
    match: "^/(simulated/mail/verify|sign-up/(verify|confirm-identity|password))$",
  },
  {
    chapter: 6,
    title: "Add the organisation",
    continues: true,
    happening: "The account is Sonam's. The company comes next.",
    doThis: "Press **Add your organisation**, keep **Internet service provider (ISP)**, and press **Continue**.",
    route: "/welcome",
    match: "^/(welcome|onboarding)$",
  },
  {
    chapter: 6,
    title: "The licence number",
    continues: true,
    happening:
      "Sonam gives the licence number. BICMA checks it against its own records, and the answer is BICMA's. The other two samples show a refusal: BICMA doesn't confirm a suspended licence, or one held by somebody else.",
    doThis: "Press **BICMA/ISP/2024/07**, then **Verify with Bhutan InfoComm and Media Authority**.",
    route: "/onboarding/details",
  },
  {
    chapter: 6,
    title: "BICMA asks who is there",
    continues: true,
    happening: "The request comes in BICMA's name, and asks for exactly the two items BICMA adopted.",
    doThis: "Press **Simulate the scan**, wait for the checks, then press **Accept responsibility**.",
    say: "This is what BICMA adopted a few minutes ago, now being used.",
    route: "/onboarding/prove",
    match: "^/onboarding/(prove|verifying|responsibility)$",
  },
  {
    chapter: 6,
    title: "The licence arrives",
    continues: true,
    happening:
      "BICMA's licence is in Dungkar Broadband's own wallet. Nobody typed it in, and there is nothing to collect.",
    doThis: "Go through the fields, then press **Go to Dungkar Broadband**. Look round its dashboard, then press **Next**.",
    say: "The licence belongs to the company, not to Sonam. If the owner changes, it stays.",
    route: "/onboarding/foundational",
    match: "^/(onboarding/foundational|dashboard)$",
  },

  /* ---- 7 · Later: checking it ---- */
  {
    chapter: 7,
    title: "A bank asks for the licence",
    needs: "licensed",
    happening: "Partner Bank needs to know that a business customer holds a current licence. It asks for four fields and says why.",
    doThis: "Press **Ask for the licence**.",
    persona: "yeshey",
    route: "/verification/licence",
  },
  {
    chapter: 7,
    title: "The licensee decides",
    needs: "licensed",
    happening: "On the left is what the bank will see. On the right is what stays with Dungkar Broadband. Sonam can share or decline.",
    doThis: "Press **Share these 4 fields**, then **See what Partner Bank sees**.",
    say: "With a photocopy, the bank gets everything. Here it gets what it asked for.",
    persona: "sonam",
    route: "/wallet/licence-requests",
  },
  {
    chapter: 7,
    title: "Four checks, without a call to BICMA",
    needs: "licensed",
    happening: "The bank sees that BICMA signed the licence, that BICMA is on the Trust Registry, that it isn't suspended or revoked, and that it is in date.",
    doThis: "Point to the four checks, then press **Go to BICMA's licences**.",
    persona: "yeshey",
    route: "/verification/licence",
  },
  {
    chapter: 7,
    title: "BICMA suspends the licence",
    needs: "licensed",
    happening:
      "One change in BICMA's records. This page stands in for BICMA's own licensing system, which would tell the platform itself.",
    doThis: "Press **Suspend**, type a reason, and press **Suspend the licence**.",
    persona: "bicma",
    route: "/licences",
  },
  {
    chapter: 7,
    title: "The bank's answer changes",
    needs: "licensed",
    happening: "The bank asked for nothing new. The same check now says not to rely on the licence, because BICMA suspended it.",
    doThis: "Show the result, then press **Next**.",
    say: "A paper certificate would still look fine today.",
    persona: "yeshey",
    route: "/verification/licence",
  },
  {
    chapter: 7,
    title: "Reinstated, or renewed",
    needs: "licensed",
    happening:
      "Reinstating makes the same credential work again. Renewing sends a new one with the new end date and revokes the old one; the licensee does nothing. This is the last step.",
    doThis: "Press **Reinstate**, then **Reinstate it**. If there is time, press **Renew**, then **Renew it**.",
    persona: "bicma",
    route: "/licences",
  },
];

export const BICMA_GUIDE: GuideScript = { id: "bicma", label: "BICMA guide", chapters: CHAPTERS, steps: STEPS };
