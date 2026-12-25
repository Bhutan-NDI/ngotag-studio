import { formatDate } from "@/features/controllership/scopeModel";
import {
  NDI_ORG,
  NDI_SERVICE_PRINCIPAL,
  ISSUER_ENTITLEMENTS,
  OBSERVED_OPERATORS,
  SEED,
  day,
  draftFor,
  isLicenceKind,
  platformReadyState,
  type Accreditation,
  type ActivationCheck,
  type AskItem,
  type ControllershipRelation,
  type DemoState,
  type Designation,
  type GateLogEntry,
  type HeldCredential,
  type LicenceRecord,
  type LicenceRequest,
  type OrgInvitation,
  type OrgKind,
  type Organization,
  type Person,
  type PersonaId,
  type PersonId,
} from "./demoData";

/**
 * The BICMA world: the first release as agreed with GovTech.
 *
 * ONE AUTHORITY
 *
 * The Bhutan InfoComm and Media Authority is the first and only foundational
 * issuer, for Internet service providers and cable television operators
 * (docs#38). The other decks tell their stories with the Corporate
 * Regulatory Authority and the Ministry of Industry, Commerce & Employment,
 * which agreed to nothing yet — so in this world they don't exist. It is a
 * state of its own (`harness.release === "bicma"`), not a filter over the
 * others', and no screen in it can reach them.
 *
 * WHAT IS SAMPLE
 *
 * Everyone here is fictional, and so is every licensee. The licence's
 * fields follow BICMA's December answers, but BICMA hasn't sent its content
 * yet (due 15 January 2027), so every screen that lists them says "sample".
 * The licence numbers' shape is ours too.
 *
 * WHAT COMES LATER
 *
 * All of it is the first release, in stages (EW-FRP §3). The showcase designates BICMA, lets it adopt, and approves verifiers with
 * the gate watching. Issuing a licence, sharing it and suspending it come
 * after; the screens and the guide mark them.
 */

export const BICMA_ORG = "org-bicma";
export const BICMA_NAME = "Bhutan InfoComm and Media Authority";
export const BICMA_EMAIL = "namgay.lhamo@bicma.example";
export const BANK_ORG = "org-bob";

export const BICMA_PROPOSAL = {
  email: BICMA_EMAIL,
  legalName: BICMA_NAME,
  legalIdentity: "Statutory authority that licenses ICT and media services",
  /* A placeholder on purpose: BICMA hasn't given the reference, so no screen cites a law as if it had. */
  legalBasis: "BICMA's mandate to license Internet service providers and cable television operators (exact reference to confirm with BICMA)",
  legalRef: "NDI/DSG/2027/001",
  purpose: "First foundational issuer: confirms Internet service providers and cable television operators from its own licence records.",
  entityTypes: ["isp", "cable_operator"] as OrgKind[],
};

export const SAMPLE_NOTE =
  "Sample fields. BICMA sends its final licence content by 15 January 2027, and this list changes to match.";

/** Licence types as BICMA words them on a licence. */
export const licenceName = (k: OrgKind) => (k === "cable_operator" ? "Cable Television Licence" : "ISP Licence");

/* ---- Cast ---- */

const BICMA_PEOPLE: Person[] = [
  {
    id: "bicma",
    name: "Namgay Lhamo",
    cid: "•••• •••• 3076",
    email: BICMA_EMAIL,
    title: "Licensing focal person · BICMA",
    cidVerified: false,
    hasAccount: false,
  },
  {
    id: "sonam",
    name: "Sonam Dolkar",
    cid: "•••• •••• 6642",
    email: "sonam.dolkar@dungkar.example",
    title: "Owner · Dungkar Broadband",
    cidVerified: false,
    hasAccount: false,
  },
  {
    id: "tandin",
    name: "Tandin Wangdi",
    cid: "•••• •••• 9315",
    email: "tandin.wangdi@riksum.example",
    title: "Owner · Riksum Cable Service",
    cidVerified: false,
    hasAccount: false,
  },
];

/** Who a licence of this type belongs to in the story — who the wallet answers as. */
export const licenseePersona = (k: OrgKind): PersonaId => (k === "cable_operator" ? "tandin" : "sonam");

/* ---- BICMA's licence records (its own system, simulated) ---- */

/** The last day of a licence running `years` from its first day. */
const yearsAfter = (from: string, years: number): string => {
  const d = new Date(`${from}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + years);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

const nextDay = (iso: string): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

const record = (r: Omit<LicenceRecord, "validTill" | "statusReason" | "orgId" | "history"> & { years: number; statusReason?: string }): LicenceRecord => {
  const { years, statusReason, ...rest } = r;
  return {
    ...rest,
    validTill: yearsAfter(r.issuedOn, years),
    statusReason: statusReason ?? null,
    orgId: null,
    history: [{ at: r.issuedOn, text: "Licence issued" }],
  };
};

export const LICENCE_RECORDS: LicenceRecord[] = [
  record({
    id: "lic-dungkar",
    kind: "isp",
    number: "BICMA/ISP/2024/07",
    establishment: "Dungkar Broadband Pvt. Ltd.",
    licenceType: "Internet Service Provider",
    licenceClass: "Class A",
    area: "Thimphu, Paro, Punakha",
    issuedOn: day(-790),
    years: 5,
    ownerName: "Sonam Dolkar",
    holderId: "sonam",
    status: "ACTIVE",
  }),
  record({
    id: "lic-riksum",
    kind: "cable_operator",
    number: "BICMA/CTV/2026/112",
    establishment: "Riksum Cable Service",
    licenceType: "Cable Television Service",
    licenceClass: null,
    area: "Radhi, Trashigang",
    issuedOn: day(-160),
    years: 1,
    ownerName: "Tandin Wangdi",
    holderId: "tandin",
    status: "ACTIVE",
  }),
  /* Two that BICMA doesn't confirm, each for a different reason the person
     is never told apart (FLOW-ORG-01 S6). */
  record({
    id: "lic-norling",
    kind: "isp",
    number: "BICMA/ISP/2023/11",
    establishment: "Norling Net Pvt. Ltd.",
    licenceType: "Internet Service Provider",
    licenceClass: "Class B",
    area: "Bumthang, Trongsa",
    issuedOn: day(-1130),
    years: 5,
    ownerName: "Sonam Dolkar",
    holderId: "sonam",
    status: "SUSPENDED",
    statusReason: "Annual returns not filed",
  }),
  record({
    id: "lic-lhomen",
    kind: "isp",
    number: "BICMA/ISP/2022/03",
    establishment: "Lhomen Connect Pvt. Ltd.",
    licenceType: "Internet Service Provider",
    licenceClass: "Class B",
    area: "Samtse, Chhukha",
    issuedOn: day(-1420),
    years: 5,
    ownerName: "Karma Yonten",
    holderId: null,
    status: "ACTIVE",
  }),
];

/** The credential's claims, in the words BICMA's records use (sample). */
export const licenceAttributes = (r: LicenceRecord): { name: string; value: string }[] => [
  { name: "Licence number", value: r.number },
  { name: "Name of establishment", value: r.establishment },
  { name: "Type of licence", value: r.licenceType },
  ...(r.licenceClass ? [{ name: "Licence class", value: r.licenceClass }] : []),
  { name: "Area of operation", value: r.area },
  { name: "Date of issue", value: r.issuedOn },
  { name: "Valid till", value: r.validTill },
  { name: "Owner's name", value: r.ownerName },
];

/* ---- The verifier ---- */

/** What Partner Bank asks a licensee for — four of the fields, never the owner's name. */
export const BANK_LICENCE_ITEMS = ["Licence number", "Name of establishment", "Type of licence", "Valid till"];
export const BANK_PURPOSE = "Checking that a business customer holds a current BICMA licence";
/** A verifier that isn't on the platform yet (FLOW-ACC-01, door NEW). Fictional. */
export const NEW_VERIFIER = {
  legalName: "Gangkar Savings and Credit Ltd.",
  officerEmail: "compliance@gangkar.example",
  purpose: "Checking that an Internet service provider applying for a loan holds a current BICMA licence",
  agreementRef: "NDI/AGR/2027/002",
  ask: [
    { credential: "BICMA licence", item: "Licence is current", checkOnly: true },
    ...BANK_LICENCE_ITEMS.map((item) => ({ credential: "BICMA licence", item, checkOnly: false })),
  ] as AskItem[],
};
export const BANK_ASK: AskItem[] = [
  { credential: "BICMA licence", item: "Licence is current", checkOnly: true },
  ...BANK_LICENCE_ITEMS.map((item) => ({ credential: "BICMA licence", item, checkOnly: false })),
  { credential: "Citizen ID", item: "Full name", checkOnly: false },
  { credential: "Citizen ID", item: "Citizenship ID number", checkOnly: false },
];

/** What a verifier may be approved to ask for in this world: citizens' credentials and BICMA's. */
export const BICMA_PUBLISHED: { credential: string; issuer: string; items: { item: string; checkOnly: boolean }[] }[] = [
  {
    credential: "BICMA licence",
    issuer: BICMA_NAME,
    items: [
      { item: "Licence is current", checkOnly: true },
      { item: "Licence number", checkOnly: false },
      { item: "Name of establishment", checkOnly: false },
      { item: "Type of licence", checkOnly: false },
      { item: "Licence class", checkOnly: false },
      { item: "Area of operation", checkOnly: false },
      { item: "Date of issue", checkOnly: false },
      { item: "Valid till", checkOnly: false },
      { item: "Owner's name", checkOnly: false },
    ],
  },
  {
    credential: "Citizen ID",
    issuer: "Department of Civil Registration and Census",
    items: [
      { item: "Is over 18", checkOnly: true },
      { item: "Is a Bhutanese citizen", checkOnly: true },
      { item: "Full name", checkOnly: false },
      { item: "Date of birth", checkOnly: false },
      { item: "Citizenship ID number", checkOnly: false },
      { item: "Photo", checkOnly: false },
      { item: "Permanent address", checkOnly: false },
    ],
  },
];

/** What the gate has seen Partner Bank doing: more than its purpose needs. */
export const BICMA_OBSERVED = {
  orgId: BANK_ORG,
  capability: "verifier" as const,
  since: day(-34),
  ask: [
    { credential: "Citizen ID", item: "Full name", checkOnly: false },
    { credential: "Citizen ID", item: "Citizenship ID number", checkOnly: false },
    { credential: "Citizen ID", item: "Date of birth", checkOnly: false },
    { credential: "Citizen ID", item: "Permanent address", checkOnly: false },
  ] as AskItem[],
  issue: [],
  suggestedPurpose: "Confirming who a business customer is, and that it holds a current licence",
};

/** Who the gate has seen verifying or issuing without approval, by world. */
export const observedOperators = (bicma: boolean): typeof OBSERVED_OPERATORS => (bicma ? [BICMA_OBSERVED] : OBSERVED_OPERATORS);

/* ---- Observe mode ---- */

const NOT_APPROVED = "No approval to verify";

/** The record the gate writes for a request, whoever makes it. Nothing is refused (observe mode). */
export function gateEntry(
  s: Pick<DemoState, "accreditations" | "organizations" | "designations">,
  orgId: string,
  what: string,
  items: string[],
  at = new Date().toISOString(),
): GateLogEntry {
  /* Accepted counts from the moment it is accepted: the listing takes a second or two here, and a presenter can be quicker. */
  const acc = s.accreditations.find((a) => a.orgId === orgId && a.capability === "verifier" && (a.state === "ACTIVE" || a.state === "LISTING"));
  return {
    id: `gate-${Math.random().toString(36).slice(2, 9)}`,
    at,
    orgId,
    orgName: s.organizations.find((o) => o.id === orgId)?.name ?? "An organisation",
    capability: "verifier",
    what,
    items,
    accreditationId: acc?.id ?? null,
    wouldRefuse: acc ? null : NOT_APPROVED,
  };
}

const stamp = (offset: number, time: string) => `${day(offset)}T${time}:00+06:00`;

const seededLog = (): GateLogEntry[] =>
  (
    [
      [-1, "15:42"],
      [-2, "11:08"],
      [-5, "10:21"],
      [-9, "14:55"],
    ] as const
  ).map(([d, t], i) => ({
    id: `gate-seed-${i}`,
    at: stamp(d, t),
    orgId: BANK_ORG,
    orgName: "Partner Bank",
    capability: "verifier",
    what: "Identity check for a new customer",
    items: ["Full name", "Citizenship ID number", "Date of birth", "Permanent address"],
    accreditationId: null,
    wouldRefuse: NOT_APPROVED,
  }));

/* ================================================================== */
/* The world, and each point the demo can start from                   */
/* ================================================================== */

/**
 * Where a part of the demo starts. Each is the state the one before leaves
 * behind, built by the same steps, so jumping to a part and walking to it
 * land in the same place.
 */
export type BicmaStage =
  /** Two NDI administrators, one verifier the gate has been watching. */
  | "ready"
  /** Kinzang proposed BICMA; Tshendu has yet to approve. */
  | "proposed"
  /** Approved: the invitation is in BICMA's official's inbox. */
  | "invited"
  /** The official accepted with their wallet; BICMA still to register. */
  | "accepted"
  /** Accepted and registered; NDI's access still to grant. */
  | "registered"
  /** Designated, listed. Nothing adopted. */
  | "designated"
  /** Both licence types adopted. */
  | "adopted"
  /** Kinzang proposed Partner Bank; Tshendu has yet to approve. */
  | "verifierProposed"
  /** Approved: Partner Bank's owner has yet to accept. */
  | "verifierApproved"
  /** Partner Bank approved to verify and listed. */
  | "verifier"
  /** Later stage — Dungkar Broadband holds its licence. */
  | "licensed";

const ORDER: BicmaStage[] = [
  "ready",
  "proposed",
  "invited",
  "accepted",
  "registered",
  "designated",
  "adopted",
  "verifierProposed",
  "verifierApproved",
  "verifier",
  "licensed",
];

const BICMA_DID = "did:ethr:0x4be1c07a93d2f58e61b0a7c4d9f3e2851c6d70ab";
const BANK_DID = "did:ethr:0x91d7e3a05c4b28f6e0a1d39b7c52f8460be3a71d";

function readyState(): DemoState {
  const base = platformReadyState(SEED);
  const seedBank = SEED.organizations.find((o) => o.id === BANK_ORG)!;
  const bank: Organization = {
    ...seedBank,
    description: "Commercial bank. Verifies its customers on NDI.",
    capabilities: ["verifier"],
    /* Its verifying identity predates approvals: none that is did:ethr, so
       accepting creates one (FLOW-ACC-01 step 5). */
    publicDid: undefined,
    members: 1,
  };
  return {
    ...base,
    organizations: [...base.organizations.filter((o) => o.id === NDI_ORG), bank],
    people: [
      ...base.people.filter((p) => p.platformRole || p.id === "yeshey"),
      ...BICMA_PEOPLE,
    ],
    designations: [],
    adoptions: [],
    authorisations: [],
    artefactObjections: [],
    draftRevisions: [],
    accreditations: [],
    offerings: [],
    credentialRequests: [],
    refusedOffers: [],
    returnAddresses: [],
    activity: [],
    licenceRecords: LICENCE_RECORDS,
    gateLog: seededLog(),
    licenceRequests: [],
    /* Never the story of Pelden's first day: nothing here is restored from
       the other world's seed. */
    firstRun: false,
    activeOrgId: NDI_ORG,
  };
}

export const invitationRow = (by: PersonId, input: Pick<OrgInvitation, "email" | "legalName" | "legalIdentity" | "purpose"> & NonNullable<OrgInvitation["designation"]>): OrgInvitation => ({
  id: "inv-bicma",
  kind: "O",
  email: input.email,
  orgId: null,
  role: null,
  legalName: input.legalName,
  legalIdentity: input.legalIdentity,
  purpose: input.purpose,
  designation: { entityTypes: input.entityTypes, legalBasis: input.legalBasis, legalRef: input.legalRef },
  needsSecondApproval: true,
  invitedBy: by,
  approvedBy: null,
  createdAt: day(0),
  sentAt: null,
  expiresAt: null,
  state: "PENDING_APPROVAL",
  delivery: "not_sent",
  decidedAt: null,
  acceptedName: null,
});

/** FLOW-ONB-02 Kind O, accepted with one wallet scan: the person now has a confirmed account. */
export function withInvitationAccepted(s: DemoState, invitationId: string): DemoState {
  const inv = s.orgInvitations.find((i) => i.id === invitationId);
  if (!inv) return s;
  const person = s.people.find((p) => p.email.toLowerCase() === inv.email.toLowerCase());
  const id = person?.id ?? "bicma";
  return {
    ...s,
    people: s.people.map((p) =>
      p.id === id ? { ...p, email: inv.email, hasAccount: true, cidVerified: true } : p,
    ),
    orgInvitations: s.orgInvitations.map((i) =>
      i.id === invitationId
        ? { ...i, state: "ACCEPTED" as const, decidedAt: day(0), acceptedName: person?.name ?? "BICMA's official" }
        : i,
    ),
    harness: { ...s.harness, persona: id },
  };
}

/**
 * FLOW-ORG-02 step 1 — the official registers the authority, in their own
 * session: its agent, its wallet and its did:ethr are made there, and they
 * become its OWNER. The designation exists from here, ACCEPTED through the
 * invitation, waiting for NDI's access (step 2).
 */
export function withAuthorityRegistered(s: DemoState, invitationId: string, did: string): DemoState {
  const inv = s.orgInvitations.find((i) => i.id === invitationId);
  if (!inv || s.organizations.some((o) => o.id === BICMA_ORG)) return s;
  const owner = s.people.find((p) => p.email.toLowerCase() === inv.email.toLowerCase())?.id ?? "bicma";
  const name = inv.legalName ?? BICMA_NAME;
  const org: Organization = {
    id: BICMA_ORG,
    statutory: true,
    name,
    legalName: name,
    description: "Licenses Internet service providers and cable television operators.",
    role: "Owner",
    members: 1,
    createdAt: day(0),
    location: "Thimphu, Bhutan",
    visibility: "public",
    capabilities: [],
    memberIds: [owner],
    roles: { [owner]: "Owner" },
    issuingDid: did,
    agentReady: true,
    /* Granted with the approved designation, so P5 has nothing to wait for. */
    entitlements: [...ISSUER_ENTITLEMENTS],
  };
  const designation: Designation = {
    id: "dsg-bicma",
    orgId: BICMA_ORG,
    orgName: name,
    kind: "N",
    entityTypes: inv.designation?.entityTypes ?? BICMA_PROPOSAL.entityTypes,
    legalBasis: inv.designation?.legalBasis ?? BICMA_PROPOSAL.legalBasis,
    legalRef: inv.designation?.legalRef ?? BICMA_PROPOSAL.legalRef,
    state: "ACCEPTED",
    proposedBy: inv.invitedBy,
    proposedAt: inv.createdAt,
    approvedBy: inv.approvedBy,
    approvedAt: inv.sentAt,
    acceptedBy: owner,
    acceptedAt: day(0),
    declinedBy: null,
    declinedReason: null,
    withdrawnBy: null,
    withdrawnAt: null,
    withdrawnReason: null,
    withdrawnFrom: null,
    expiredReason: null,
    expiresAt: null,
    infoRequests: [],
    activatedAt: null,
    publishingDid: null,
    didMethodAtActivation: null,
    suspendedReason: null,
    checks: null,
    checkedAt: null,
    ndiGrant: null,
    ndiAccess: null,
    ndiAccessChangedBy: null,
    ndiAccessChangedAt: null,
    registryListing: null,
  };
  return {
    ...s,
    activeOrgId: BICMA_ORG,
    organizations: [org, ...s.organizations],
    designations: [designation, ...s.designations],
    orgInvitations: s.orgInvitations.map((i) => (i.id === invitationId ? { ...i, orgId: BICMA_ORG } : i)),
  };
}

const PASSED: ActivationCheck[] = [
  ["P2", "Accepted by the organisation, and NDI's access granted"],
  ["P3", "Organisation set up — agent and wallet"],
  ["P4", "Issuing identity is did:ethr on the national network"],
  ["P5", "Entitlements: credential creation, issuance, verification"],
  ["P6", "No other foundational issuer for these licence types"],
].map(([id, label]) => ({ id, label, pass: true, observed: null, resolver: null, error: null }) as ActivationCheck);

function withDesignated(s: DemoState): DemoState {
  return {
    ...s,
    organizations: s.organizations.map((o) =>
      o.id === BICMA_ORG ? { ...o, publicDid: o.issuingDid, capabilities: ["issuer", "verifier"] } : o,
    ),
    designations: s.designations.map((d) =>
      d.orgId === BICMA_ORG
        ? {
            ...d,
            state: "ACTIVE" as const,
            activatedAt: day(0),
            checks: PASSED,
            checkedAt: day(0),
            publishingDid: BICMA_DID,
            didMethodAtActivation: "did:ethr",
            ndiGrant: { by: "bicma", at: day(0) },
            ndiAccess: "ACTIVE" as const,
            ndiAccessChangedBy: "bicma",
            ndiAccessChangedAt: day(0),
            registryListing: { name: d.orgName, did: BICMA_DID, listedAt: day(0) },
          }
        : d,
    ),
  };
}

function withAdopted(s: DemoState, kind: OrgKind): DemoState {
  const draft = draftFor(kind);
  return {
    ...s,
    adoptions: [
      ...s.adoptions,
      {
        id: `ado-bicma-${kind}`,
        designationId: "dsg-bicma",
        orgId: BICMA_ORG,
        entityType: kind,
        version: 1,
        state: "ACTIVE",
        adoptedBy: "bicma",
        adoptedAt: day(0),
        asked: draft.asked,
        purpose: draft.purpose,
        stoppedBy: null,
        stoppedAt: null,
      },
    ],
    authorisations: [
      ...s.authorisations,
      {
        id: `auth-bicma-${kind}`,
        designationId: "dsg-bicma",
        orgId: BICMA_ORG,
        entityType: kind,
        principal: NDI_SERVICE_PRINCIPAL,
        permittedPurpose: draft.purpose,
        grantedBy: "bicma",
        grantedAt: day(0),
        state: "ACTIVE",
        withdrawnBy: null,
        withdrawnAt: null,
      },
    ],
  };
}

function withVerifier(s: DemoState): DemoState {
  const acc: Accreditation = {
    id: "acc-bank",
    orgId: BANK_ORG,
    orgName: "Partner Bank Ltd.",
    officerEmail: null,
    door: "RECOGNITION",
    capability: "verifier",
    purpose: BICMA_OBSERVED.suggestedPurpose,
    legalBasis: "",
    legalBasisRef: "",
    agreementRef: "NDI/AGR/2026/014",
    ask: BANK_ASK,
    issue: [],
    observed: { since: BICMA_OBSERVED.since, ask: BICMA_OBSERVED.ask, issue: [] },
    state: "ACTIVE",
    replacesId: null,
    requestId: null,
    proposedBy: "tshering",
    proposedAt: day(0),
    requestedBy: null,
    requestedAt: null,
    recommendation: null,
    decidedBy: "tshendu",
    decidedAt: day(0),
    declineReason: null,
    declinedByOrg: false,
    withdrawal: null,
    acceptedName: "Yeshey Choden",
    acceptedAt: day(0),
    listedAt: day(0),
    expiresAt: null,
    publicIdentity: BANK_DID,
    refusals: null,
  };
  const next = {
    ...s,
    organizations: s.organizations.map((o) => (o.id === BANK_ORG ? { ...o, publicDid: BANK_DID } : o)),
    accreditations: [acc, ...s.accreditations],
  };
  return { ...next, gateLog: [gateEntry(next, BANK_ORG, "Identity check for a new customer", ["Full name", "Citizenship ID number"]), ...s.gateLog] };
}

export const licenseeOrgId = (recordId: string) => recordId.replace(/^lic-/, "org-");

/** The licence credential BICMA signs into the licensee's wallet (later stage). */
export function licenceCredential(r: LicenceRecord, orgId: string, issuerDid: string, version = 1): HeldCredential {
  return {
    id: `hc-${r.id}-${version}`,
    orgId,
    type: licenceName(r.kind),
    issuer: BICMA_NAME,
    issuerDid,
    issuerTrusted: true,
    attributes: licenceAttributes(r),
    isFoundational: true,
    receivedAt: day(0),
    expiresAt: r.validTill,
    status: "active",
    licenceId: r.id,
  };
}

/**
 * Later stage — BICMA confirmed the licence holder: the organisation is
 * created, its owner becomes its representative, and the licence credential
 * is signed as BICMA into its wallet.
 */
export function withLicensee(s: DemoState, recordId: string, accepted: boolean): DemoState {
  const r = s.licenceRecords.find((x) => x.id === recordId);
  const bicma = s.organizations.find((o) => o.id === BICMA_ORG);
  if (!r?.holderId) return s;
  const holder = r.holderId;
  const orgId = licenseeOrgId(r.id);
  const now = day(0);
  const did = bicma?.issuingDid ?? BICMA_DID;
  const seedRoot = SEED.relations.find((x) => x.isRootAuthority)!;
  const relation: ControllershipRelation = {
    ...seedRoot,
    id: `rel-${orgId}`,
    orgId,
    personId: holder,
    instrument: null,
    scope: { ...seedRoot.scope, validFrom: now, validUntil: null },
    state: accepted ? "ACTIVE" : "PENDING_ACCEPTANCE",
    isRootAuthority: true,
    createdAt: now,
    acceptedAt: accepted ? now : null,
    activatedAt: accepted ? now : null,
  };
  const org: Organization = {
    id: orgId,
    kind: r.kind,
    name: r.establishment,
    legalName: r.establishment,
    description: r.licenceType,
    role: "Owner",
    members: 1,
    createdAt: now,
    location: r.area,
    visibility: "private",
    capabilities: ["holder"],
    memberIds: [holder],
    roles: { [holder]: "Owner" },
    agentReady: true,
  };
  return {
    ...s,
    activeOrgId: orgId,
    organizations: [org, ...s.organizations.filter((o) => o.id !== orgId)],
    people: s.people.map((p) =>
      p.id === holder ? { ...p, hasAccount: true, cidVerified: true, memberRole: "Owner" as const } : p,
    ),
    relations: [relation, ...s.relations.filter((x) => x.orgId !== orgId)],
    responsibilities: [
      ...s.responsibilities.filter((x) => x.orgId !== orgId),
      { orgId, state: accepted ? ("ACCEPTED" as const) : ("PENDING" as const), at: now },
    ],
    heldCredentials: [licenceCredential(r, orgId, did), ...s.heldCredentials.filter((c) => c.orgId !== orgId)],
    licenceRecords: s.licenceRecords.map((x) =>
      x.id === r.id
        ? { ...x, orgId, history: [...x.history, { at: now, text: "Licence credential issued to its Entity Wallet" }] }
        : x,
    ),
    harness: { ...s.harness, persona: holder },
  };
}

export function bicmaState(stage: BicmaStage): DemoState {
  const upTo = ORDER.indexOf(stage);
  const reached = (x: BicmaStage) => ORDER.indexOf(x) <= upTo;
  let s = readyState();
  if (reached("proposed")) {
    s = { ...s, orgInvitations: [invitationRow("tshering", BICMA_PROPOSAL), ...s.orgInvitations] };
  }
  if (reached("invited")) {
    s = {
      ...s,
      orgInvitations: s.orgInvitations.map((i) =>
        i.id === "inv-bicma"
          ? { ...i, state: "PENDING" as const, approvedBy: "tshendu", decidedAt: day(0), sentAt: day(0), expiresAt: day(30), delivery: "delivered" as const }
          : i,
      ),
    };
  }
  if (reached("accepted")) s = withInvitationAccepted(s, "inv-bicma");
  if (reached("registered")) s = withAuthorityRegistered(s, "inv-bicma", BICMA_DID);
  if (reached("designated")) s = withDesignated(s);
  if (reached("adopted")) s = withAdopted(withAdopted(s, "isp"), "cable_operator");
  if (reached("verifier")) s = withVerifier(s);
  else if (reached("verifierProposed")) {
    /* The same approval, before anyone decided or accepted it. */
    const acc = withVerifier(s).accreditations[0];
    const approved = reached("verifierApproved");
    s = {
      ...s,
      accreditations: [
        {
          ...acc,
          state: approved ? "PENDING_ACCEPTANCE" : "PROPOSED",
          decidedBy: approved ? "tshendu" : null,
          decidedAt: approved ? day(0) : null,
          acceptedName: null,
          acceptedAt: null,
          listedAt: null,
          publicIdentity: null,
          expiresAt: approved ? null : day(30),
        },
        ...s.accreditations,
      ],
    };
  }
  if (reached("licensed")) s = withLicensee(s, "lic-dungkar", true);
  const persona: PersonaId =
    stage === "ready" || stage === "adopted" || stage === "verifier"
      ? "tshering"
      : stage === "proposed" || stage === "invited" || stage === "verifierProposed"
        ? "tshendu"
        : stage === "verifierApproved"
          ? "yeshey"
          : stage === "licensed"
            ? "sonam"
            : "bicma";
  const home = s.organizations.find((o) => o.memberIds.includes(persona))?.id ?? NDI_ORG;
  return { ...s, activeOrgId: home, harness: { ...s.harness, persona, release: "bicma" } };
}

/* ---- The licence after it is issued (later stage) ---- */

export type LicenceAction = "suspend" | "reinstate" | "renew" | "revoke";

/** What BICMA decided about a licence, and what follows on the platform (ADR-004). */
export function withLicenceAction(s: DemoState, recordId: string, action: LicenceAction, reason: string): DemoState {
  const r = s.licenceRecords.find((x) => x.id === recordId);
  if (!r) return s;
  const now = day(0);
  const text = {
    suspend: `Suspended${reason ? `: ${reason}` : ""}`,
    reinstate: "Reinstated",
    renew: "Renewed",
    revoke: `Revoked${reason ? `: ${reason}` : ""}`,
  }[action];
  const updated: LicenceRecord = {
    ...r,
    status: action === "suspend" ? "SUSPENDED" : action === "revoke" ? "REVOKED" : "ACTIVE",
    statusReason: action === "suspend" || action === "revoke" ? reason || null : null,
    /* A renewed licence runs from where the last one ended. */
    ...(action === "renew" ? { issuedOn: now, validTill: yearsAfter(nextDay(r.validTill), r.kind === "isp" ? 5 : 1) } : {}),
    history: [...r.history, { at: now, text }],
  };
  const held = s.heldCredentials.filter((c) => c.licenceId === recordId);
  const current = held.find((c) => c.status !== "revoked" && !c.supersededBy);
  let heldCredentials = s.heldCredentials;
  if (current && r.orgId) {
    if (action === "renew") {
      /* Renewed: a new credential first, then the old one revoked. */
      const fresh = licenceCredential(updated, r.orgId, current.issuerDid, held.length + 1);
      heldCredentials = [
        fresh,
        ...s.heldCredentials.map((c) => (c.id === current.id ? { ...c, status: "revoked" as const, isFoundational: false, supersededBy: fresh.id } : c)),
      ];
    } else {
      const status = action === "suspend" ? ("suspended" as const) : action === "revoke" ? ("revoked" as const) : ("active" as const);
      heldCredentials = s.heldCredentials.map((c) => (c.id === current.id ? { ...c, status } : c));
    }
  }
  return {
    ...s,
    licenceRecords: s.licenceRecords.map((x) => (x.id === recordId ? updated : x)),
    heldCredentials,
  };
}

/** The verifier's four checks on a shared licence, against the registry and the status list as they are now. */
export function licenceChecks(s: Pick<DemoState, "designations" | "heldCredentials">, r: LicenceRequest): { label: string; pass: boolean; detail: string }[] {
  const c = s.heldCredentials.find((x) => x.id === r.credentialId);
  const listed = s.designations.some((d) => d.orgId === BICMA_ORG && d.state === "ACTIVE" && d.publishingDid === c?.issuerDid);
  const today = day(0);
  return [
    { label: "Signed by BICMA", pass: Boolean(c), detail: "The signature matches BICMA's public identity" },
    {
      label: "BICMA is on the NDI Trust Registry",
      pass: listed,
      detail: listed ? "Listed as the issuer of this licence" : "No current listing found",
    },
    {
      label: "Not suspended or revoked",
      pass: c?.status === "active",
      detail: c?.status === "suspended" ? "BICMA has suspended this licence" : c?.status === "revoked" ? "BICMA has revoked this credential" : "BICMA's status list shows it in force",
    },
    {
      label: "Still in date",
      pass: Boolean(c?.expiresAt && c.expiresAt >= today),
      detail: c?.expiresAt ? `Valid till ${formatDate(c.expiresAt)}` : "No end date found",
    },
  ];
}

export const inBicma = (h: { release?: "bicma" }) => h.release === "bicma";
export { isLicenceKind };

/**
 * Whether the demo has got as far as a stage by what was done in it. The
 * guide asks before each step: pressing Next past a step nobody did must
 * open the next one ready, not on an empty screen (components/demo/GuideCard).
 */
export function bicmaReached(
  s: Pick<DemoState, "orgInvitations" | "organizations" | "designations" | "adoptions" | "accreditations">,
  stage: BicmaStage,
): boolean {
  const inv = s.orgInvitations.find((i) => i.id === "inv-bicma");
  const bank = s.accreditations.find((a) => a.orgId === BANK_ORG && a.capability === "verifier" && !["DECLINED", "WITHDRAWN"].includes(a.state));
  switch (stage) {
    case "ready":
      return true;
    case "proposed":
      return Boolean(inv);
    case "invited":
      return inv?.state === "PENDING" || inv?.state === "ACCEPTED";
    case "accepted":
      return inv?.state === "ACCEPTED";
    case "registered":
      return s.organizations.some((o) => o.id === BICMA_ORG);
    case "designated":
      return s.designations.some((d) => d.orgId === BICMA_ORG && d.state === "ACTIVE");
    case "adopted":
      return s.adoptions.some((a) => a.orgId === BICMA_ORG && a.state === "ACTIVE");
    case "verifierProposed":
      return Boolean(bank);
    case "verifierApproved":
      return Boolean(bank) && bank!.state !== "PROPOSED";
    case "verifier":
      return bank?.state === "ACTIVE" || bank?.state === "LISTING";
    case "licensed":
      return s.organizations.some((o) => o.id === "org-dungkar" || o.id === "org-riksum");
  }
}
