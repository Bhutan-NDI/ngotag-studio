import { BICMA_ORG, type BicmaStage } from "./bicma";
import { NDI_ORG, type DemoState, type PersonaId } from "./demoData";
import type { PresentationPart, WaitingItem } from "./demoPresentation";
import type { FlowEntry } from "./demoStory";

/**
 * The BICMA presentation: the first release, for BICMA and GovTech.
 *
 * TWO SECTIONS, BECAUSE THEY ARE TWO PROMISES
 *
 * Both are in the first release (EW-FRP). The first section is what the
 * showcase covers: BICMA is brought on, decides
 * what people are asked, and NDI approves verifiers while the platform
 * watches. The second is what BICMA's licence credential will do once
 * issuing is built. They are kept apart, and every screen in the second is
 * marked "Later stage", so nobody leaves thinking they were shown one product
 * arriving on one day.
 *
 * Every part starts from the state the part before it leaves behind
 * (bicmaState), so any can be opened on its own.
 */
const RELEASE_1 = "For the showcase";
const RELEASE_2 = "Optional · later in the first release";

const KINZANG = { name: "Kinzang Dorji", persona: "tshering" as PersonaId, orgId: NDI_ORG };
const TSHENDU = { name: "Tshendu", persona: "tshendu" as PersonaId, orgId: NDI_ORG };

type BicmaPart = PresentationPart & { bicma: BicmaStage };

export const BICMA_PARTS: BicmaPart[] = [
  {
    section: RELEASE_1,
    title: "NDI proposes BICMA",
    shows: "One NDI administrator proposes it, with its licence types and legal basis",
    persona: "tshering",
    route: "/admin/invitations/new",
    start: "platformReady",
    bicma: "ready",
    cast: ["tshering", "tshendu"],
    people: [
      { ...KINZANG, role: "NDI administrator · proposes", route: "/admin/invitations/new" },
      { ...TSHENDU, role: "NDI administrator · the second approver", route: "/admin/approvals" },
    ],
  },
  {
    section: RELEASE_1,
    title: "A second administrator approves",
    shows: "Nothing is sent to BICMA until a different administrator agrees",
    persona: "tshendu",
    route: "/admin/approvals",
    start: "platformReady",
    bicma: "proposed",
    cast: ["tshendu", "tshering"],
    people: [
      { ...TSHENDU, role: "NDI administrator · approves", route: "/admin/approvals" },
      { ...KINZANG, role: "NDI administrator · can't approve their own", route: "/admin/invitations" },
    ],
  },
  {
    section: RELEASE_1,
    title: "BICMA's official accepts",
    shows: "One scan with their Bhutan NDI Wallet, then BICMA registers itself",
    persona: null,
    route: "/simulated/mail/inv-bicma",
    start: "platformReady",
    bicma: "invited",
    cast: ["bicma"],
    people: [{ persona: null, name: "Namgay Lhamo", role: "BICMA's official · opening the email", route: "/simulated/mail/inv-bicma" }],
  },
  {
    section: RELEASE_1,
    title: "BICMA is designated and listed",
    shows: "BICMA grants NDI's access; NDI's checks run; it goes on the NDI Trust Registry",
    persona: "bicma",
    route: "/designation/dsg-bicma",
    start: "platformReady",
    bicma: "registered",
    cast: ["bicma", "tshering"],
    people: [
      { persona: "bicma", name: "Namgay Lhamo", role: "BICMA's official · grants the access", route: "/designation/dsg-bicma", orgId: BICMA_ORG },
      { ...KINZANG, role: "NDI administrator · sees it listed", route: "/admin/designations" },
    ],
  },
  {
    section: RELEASE_1,
    title: "BICMA adopts what people are asked",
    shows: "What an ISP and a cable operator will be asked, and the licence credential, for BICMA to adopt",
    persona: "bicma",
    route: "/authority",
    start: "platformReady",
    bicma: "designated",
    cast: ["bicma"],
    people: [{ persona: "bicma", name: "Namgay Lhamo", role: "BICMA's official · adopts", route: "/authority", orgId: BICMA_ORG }],
  },
  {
    section: RELEASE_1,
    title: "NDI approves a verifier",
    shows: "Partner Bank was already verifying, so it is recognised: proposed, approved, accepted",
    persona: "tshering",
    route: "/admin/accreditations",
    start: "platformReady",
    bicma: "adopted",
    cast: ["tshering", "tshendu", "yeshey"],
    people: [
      { ...KINZANG, role: "NDI administrator · proposes", route: "/admin/accreditations" },
      { ...TSHENDU, role: "NDI administrator · approves", route: "/admin/accreditations" },
      { persona: "yeshey", name: "Yeshey Choden", role: "Partner Bank's owner · accepts", route: "/verify-or-issue", orgId: "org-bob" },
    ],
  },
  {
    section: RELEASE_1,
    title: "Requests are logged, not refused",
    shows: "Every request goes through; the log marks who has no approval yet",
    persona: "tshering",
    route: "/admin/requests-log",
    start: "platformReady",
    bicma: "verifier",
    cast: ["tshering"],
    people: [{ ...KINZANG, role: "NDI administrator · watches", route: "/admin/requests-log" }],
  },
  {
    section: RELEASE_2,
    title: "A licensee gets its licence",
    shows: "An ISP signs up; BICMA's records confirm it; the licence arrives in its own wallet",
    persona: null,
    route: "/sign-up",
    selfService: true,
    start: "platformReady",
    bicma: "verifier",
    cast: ["sonam", "tandin"],
    people: [{ persona: null, name: "Sonam Dolkar", role: "Owner of Dungkar Broadband · signs up", route: "/sign-up" }],
  },
  {
    section: RELEASE_2,
    title: "A bank checks the licence",
    shows: "Partner Bank asks for four fields; the licensee sees what goes and what stays",
    persona: "yeshey",
    route: "/verification/licence",
    start: "platformReady",
    bicma: "licensed",
    cast: ["yeshey", "sonam"],
    people: [
      { persona: "yeshey", name: "Yeshey Choden", role: "Partner Bank · asks", route: "/verification/licence", orgId: "org-bob" },
      { persona: "sonam", name: "Sonam Dolkar", role: "Owner of Dungkar Broadband · decides", route: "/wallet/licence-requests" },
    ],
  },
  {
    section: RELEASE_2,
    title: "BICMA suspends or renews a licence",
    shows: "One change in BICMA's records, and the credential and the bank's check follow",
    persona: "bicma",
    route: "/licences",
    start: "platformReady",
    bicma: "licensed",
    cast: ["bicma", "sonam", "yeshey"],
    people: [
      { persona: "bicma", name: "Namgay Lhamo", role: "BICMA's official · decides", route: "/licences", orgId: BICMA_ORG },
      { persona: "sonam", name: "Sonam Dolkar", role: "Owner of Dungkar Broadband · holds it", route: "/wallet/credentials" },
      { persona: "yeshey", name: "Yeshey Choden", role: "Partner Bank · checks it", route: "/verification/licence", orgId: "org-bob" },
    ],
  },
];

export const BICMA_CAST: PersonaId[] = [...new Set(BICMA_PARTS.flatMap((p) => p.cast))];

/** The same parts, as jumps in Demo controls. */
export const BICMA_FLOW_ENTRIES: FlowEntry[] = BICMA_PARTS.map((p) => ({
  group: "bicma",
  label: p.section === RELEASE_2 ? `Later stage · ${p.title}` : p.title,
  persona: p.persona,
  route: p.route,
  selfService: p.selfService,
  start: p.start,
  bicma: p.bicma,
}));

/** What waits for whoever is being driven as, in this world (see waitingFor). */
export function bicmaWaiting(
  s: Pick<DemoState, "orgInvitations" | "designations" | "accreditations" | "licenceRequests" | "organizations" | "adoptions">,
  personId: string,
): WaitingItem[] {
  const items: WaitingItem[] = [];
  const mine = s.organizations.filter((o) => o.memberIds.includes(personId)).map((o) => o.id);
  if (personId === "tshering" || personId === "tshendu") {
    for (const i of s.orgInvitations.filter((x) => x.state === "PENDING_APPROVAL" && x.invitedBy !== personId))
      items.push({ key: i.id, label: `Approve or decline inviting ${i.legalName ?? "an authority"}`, href: "/admin/approvals", orgId: NDI_ORG });
    for (const a of s.accreditations.filter((x) => x.state === "PROPOSED" && x.proposedBy !== personId))
      items.push({ key: a.id, label: `Approve or decline ${a.orgName}`, href: `/admin/accreditations/${a.id}`, orgId: NDI_ORG });
  }
  for (const d of s.designations.filter((x) => mine.includes(x.orgId) && x.state !== "ACTIVE" && !x.ndiGrant))
    items.push({ key: d.id, label: "Grant NDI's access", href: `/designation/${d.id}`, orgId: d.orgId });
  if (mine.includes(BICMA_ORG) && s.designations.some((d) => d.orgId === BICMA_ORG && d.state === "ACTIVE"))
    for (const k of ["isp", "cable_operator"] as const)
      if (!s.adoptions.some((a) => a.orgId === BICMA_ORG && a.entityType === k && a.state === "ACTIVE"))
        items.push({
          key: `adopt-${k}`,
          label: `Adopt what ${k === "isp" ? "an Internet service provider" : "a cable operator"} is asked`,
          href: `/authority/${k}`,
          orgId: BICMA_ORG,
        });
  for (const a of s.accreditations.filter((x) => x.state === "PENDING_ACCEPTANCE" && x.orgId && mine.includes(x.orgId)))
    items.push({ key: a.id, label: "Accept or decline NDI's approval", href: `/verify-or-issue/${a.id}`, orgId: a.orgId ?? undefined });
  const licensee = mine.find((id) => id !== BICMA_ORG && id !== NDI_ORG && id !== "org-bob");
  if (licensee)
    for (const r of s.licenceRequests.filter((x) => x.state === "OPEN"))
      items.push({ key: r.id, label: `Answer ${r.verifierName}'s request`, href: "/wallet/licence-requests", orgId: licensee });
  return items;
}
