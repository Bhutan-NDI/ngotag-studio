/**
 * DUMMY DATA — delete this file when the designation endpoints are wired in.
 *
 * Everything the designation screens show comes from here until the platform
 * has designation endpoints. `designationApi.ts` is the only importer; the
 * screens never reach in. The records cover each state the specification
 * describes, so every screen can be looked at in every state.
 */

import {
  type ActivationCheck,
  type Designation,
  MOCK_SELF_ID,
  type ScopeOption,
  type ScopePair,
} from './designationContract'
import { ACTIVATION_SAMPLES } from './designationMockActivation'

const OTHER_ADMIN = { id: 'mock-admin-other', name: 'Tashi Dorji' }
const THIRD_ADMIN = { id: 'mock-admin-third', name: 'Pema Choden' }

const pass = (id: ActivationCheck['id']): ActivationCheck => ({
  id,
  result: 'PASS',
})
const notRun = (id: ActivationCheck['id']): ActivationCheck => ({
  id,
  result: 'NOT_RUN',
})
const allPass = (): ActivationCheck[] => [
  pass('P2'),
  pass('P3'),
  pass('P4'),
  pass('P5'),
  pass('P6'),
]

const company: ScopePair = {
  entityType: 'Companies',
  credentialType: 'Business Registration',
}

/** DUMMY: the official NDI agreed with, taken to be the organisation's owner. */
const officialOf = (name: string): Designation['official'] => ({
  name,
  email: `${name.toLowerCase().replace(/\s+/g, '.')}@example.bt`,
})

function make(
  partial: Partial<Designation> &
    Pick<Designation, 'id' | 'organisation' | 'scope' | 'status'>,
): Designation {
  const ownerName = partial.ownerName ?? 'Karma Wangchuk'
  return {
    kind: 'E',
    official: officialOf(ownerName),
    ownerName,
    legalBasis: 'Its functions under the establishing order (sample)',
    legalReference: 'Order ref. 2026/14 (sample)',
    proposedBy: OTHER_ADMIN,
    proposedAt: '2026-11-20T09:00:00.000Z',
    approvedBy: null,
    approvedAt: null,
    acceptedBy: null,
    acceptedAt: null,
    withdrawnBy: null,
    withdrawnAt: null,
    withdrawReason: null,
    declinedByAuthority: false,
    // An approved sample has its owner already, unless it says otherwise.
    ownershipTakenAt: partial.approvedBy
      ? (partial.approvedAt ?? '2026-11-21T09:00:00.000Z')
      : null,
    ownershipDeclinedAt: null,
    delistedAt: null,
    activatedAt: null,
    activation: null,
    registry: null,
    ndiAccess: 'GRANTED',
    ndiAccessChangedAt: null,
    stop: null,
    adoptedEntityTypes: [],
    approvers: [THIRD_ADMIN.name],
    infoRequest: null,
    ...partial,
  }
}

const seed = (): Designation[] => [
  // SCR-DSG-04's v0.9 states: P8 (E16) and the Trust Registry outcomes.
  ...ACTIVATION_SAMPLES.map((sample) => make(sample)),
  // Awaiting approval, proposed by someone else: Approve and Refuse are live.
  make({
    id: 'dsg-moice',
    organisation: {
      id: 'org-moice',
      name: 'Ministry of Industry, Commerce & Employment',
    },
    scope: [
      { entityType: 'Sole proprietorships', credentialType: 'Trade Licence' },
      { entityType: 'Partnerships', credentialType: 'Trade Licence' },
    ],
    status: 'PENDING',
    legalBasis: 'Trade licensing, under the Ministry’s functions (sample)',
    legalReference: 'Act ref. TL-2026 (sample)',
    proposedAt: '2026-12-08T09:30:00.000Z',
  }),
  // Proposed by you: approval is shown disabled, with the reason (E7).
  make({
    id: 'dsg-customs',
    organisation: {
      id: 'org-customs',
      name: 'Department of Revenue and Customs (sample)',
    },
    scope: [
      {
        entityType: 'Importers',
        credentialType: 'Import Registration Certificate',
      },
    ],
    status: 'PENDING',
    proposedBy: { id: MOCK_SELF_ID, name: 'You' },
    approvers: [OTHER_ADMIN.name, THIRD_ADMIN.name],
    proposedAt: '2026-12-09T14:10:00.000Z',
  }),
  // Approved, still waiting for the authority to accept (E6).
  make({
    id: 'dsg-cottage',
    organisation: {
      id: 'org-cottage',
      name: 'Department of Cottage and Small Industry (sample)',
    },
    ownerName: 'Sonam Lhamo',
    scope: [
      {
        entityType: 'Cottage businesses',
        credentialType: 'Cottage Industry Registration',
      },
    ],
    status: 'PENDING',
    approvedBy: THIRD_ADMIN,
    approvedAt: '2026-12-03T10:00:00.000Z',
    proposedAt: '2026-12-02T08:00:00.000Z',
  }),
  // Kind E, approved: waiting for the official to take ownership (E15).
  make({
    id: 'dsg-bicma',
    organisation: {
      id: 'org-bicma',
      name: 'Bhutan InfoComm and Media Authority (sample)',
    },
    ownerName: 'Sonam Choden',
    scope: [
      { entityType: 'Cable TV operators', credentialType: 'Cable TV Licence' },
      {
        entityType: 'Internet service providers',
        credentialType: 'ISP Licence',
      },
    ],
    status: 'PENDING',
    approvedBy: THIRD_ADMIN,
    approvedAt: '2026-12-15T10:00:00.000Z',
    ownershipTakenAt: null,
    proposedAt: '2026-12-12T08:00:00.000Z',
  }),
  // Kind E: the official declined to take ownership, so it ended (E14).
  make({
    id: 'dsg-postal',
    organisation: {
      id: 'org-postal',
      name: 'Bhutan Postal Corporation (sample)',
    },
    ownerName: 'Kinga Wangdi',
    scope: [
      { entityType: 'Courier services', credentialType: 'Courier Licence' },
    ],
    status: 'WITHDRAWN',
    approvedBy: OTHER_ADMIN,
    approvedAt: '2026-12-10T10:00:00.000Z',
    ownershipTakenAt: null,
    ownershipDeclinedAt: '2026-12-11T09:30:00.000Z',
    withdrawnBy: { id: 'official-postal', name: 'Kinga Wangdi' },
    withdrawnAt: '2026-12-11T09:30:00.000Z',
    proposedAt: '2026-12-09T08:00:00.000Z',
  }),
  // Withdrawn after it was listed, so it was taken off the trusted list (E20).
  make({
    id: 'dsg-standards',
    organisation: {
      id: 'org-standards',
      name: 'Bhutan Standards Bureau (sample)',
    },
    ownerName: 'Dawa Penjor',
    scope: [
      {
        entityType: 'Testing laboratories',
        credentialType: 'Laboratory Accreditation',
      },
    ],
    status: 'WITHDRAWN',
    approvedBy: THIRD_ADMIN,
    approvedAt: '2026-11-18T10:00:00.000Z',
    acceptedBy: { id: 'owner-standards', name: 'Dawa Penjor' },
    acceptedAt: '2026-11-20T09:00:00.000Z',
    withdrawnBy: OTHER_ADMIN,
    withdrawnAt: '2026-12-05T11:00:00.000Z',
    withdrawReason:
      'The activation checks could not pass before the scope changed. A new proposal will follow.',
    delistedAt: '2026-12-05T11:00:00.000Z',
    proposedAt: '2026-11-17T08:00:00.000Z',
  }),
  // Active, nothing adopted yet: the authority console's empty state.
  make({
    id: 'dsg-cra',
    organisation: { id: 'org-cra', name: 'Corporate Regulatory Authority' },
    ownerName: 'Dechen Zangmo',
    scope: [company],
    status: 'ACTIVE',
    approvedBy: THIRD_ADMIN,
    approvedAt: '2026-11-12T10:00:00.000Z',
    acceptedBy: { id: 'owner-cra', name: 'Dechen Zangmo' },
    acceptedAt: '2026-11-14T11:30:00.000Z',
    activatedAt: '2026-11-14T11:31:00.000Z',
    activation: allPass(),
    proposedAt: '2026-11-10T08:00:00.000Z',
  }),
  // Active and adopted, with NDI's access removed by the authority (E8).
  make({
    id: 'dsg-labour',
    organisation: {
      id: 'org-labour',
      name: 'Department of Labour (sample)',
    },
    ownerName: 'Ugyen Tshering',
    scope: [
      {
        entityType: 'Employers',
        credentialType: 'Employer Registration Certificate',
      },
    ],
    status: 'ACTIVE',
    approvedBy: THIRD_ADMIN,
    approvedAt: '2026-10-20T10:00:00.000Z',
    acceptedBy: { id: 'owner-labour', name: 'Ugyen Tshering' },
    acceptedAt: '2026-10-22T09:00:00.000Z',
    activatedAt: '2026-10-22T09:01:00.000Z',
    activation: allPass(),
    adoptedEntityTypes: ['Employers'],
    ndiAccess: 'REMOVED',
    ndiAccessChangedAt: '2026-12-01T13:00:00.000Z',
    proposedAt: '2026-10-18T08:00:00.000Z',
  }),
  // Active, but stopped: the issuing identity changed since activation (E10).
  make({
    id: 'dsg-tourism',
    organisation: {
      id: 'org-tourism',
      name: 'Tourism Council (sample)',
    },
    ownerName: 'Jigme Dorji',
    scope: [
      {
        entityType: 'Tour operators',
        credentialType: 'Tour Operator Licence',
      },
    ],
    status: 'ACTIVE',
    approvedBy: OTHER_ADMIN,
    approvedAt: '2026-10-02T10:00:00.000Z',
    acceptedBy: { id: 'owner-tourism', name: 'Jigme Dorji' },
    acceptedAt: '2026-10-03T09:00:00.000Z',
    activatedAt: '2026-10-03T09:01:00.000Z',
    activation: allPass(),
    adoptedEntityTypes: ['Tour operators'],
    stop: 'IDENTITY_CHANGED',
    proposedAt: '2026-09-30T08:00:00.000Z',
  }),
  // Withdrawn: the authority's officer declined, with a reason.
  make({
    id: 'dsg-forestry',
    organisation: {
      id: 'org-forestry',
      name: 'Forest Services (sample)',
    },
    scope: [
      {
        entityType: 'Timber traders',
        credentialType: 'Timber Trading Permit',
      },
    ],
    status: 'WITHDRAWN',
    approvedBy: THIRD_ADMIN,
    approvedAt: '2026-11-25T10:00:00.000Z',
    withdrawnBy: { id: 'owner-forestry', name: 'Rinchen Dema' },
    withdrawnAt: '2026-11-28T15:00:00.000Z',
    withdrawReason:
      'The permit is issued by a different office. We will talk to NDI first.',
    declinedByAuthority: true,
    proposedAt: '2026-11-24T08:00:00.000Z',
  }),
  // Accepted, activation failed: the issuing identity is the wrong method (E3).
  make({
    id: 'dsg-agri',
    organisation: {
      id: 'org-agri',
      name: 'Department of Agriculture (sample)',
    },
    ownerName: 'Tenzin Wangmo',
    scope: [
      {
        entityType: 'Farm businesses',
        credentialType: 'Farm Business Registration',
      },
    ],
    status: 'PENDING',
    approvedBy: THIRD_ADMIN,
    approvedAt: '2026-12-04T10:00:00.000Z',
    acceptedBy: { id: 'owner-agri', name: 'Tenzin Wangmo' },
    acceptedAt: '2026-12-06T09:00:00.000Z',
    activation: [
      pass('P2'),
      pass('P3'),
      { id: 'P4', result: 'FAIL', failure: 'E3', observed: 'did:key' },
      notRun('P5'),
      notRun('P6'),
    ],
    proposedAt: '2026-12-03T08:00:00.000Z',
  }),
  // Accepted, activation failed: entitlements missing (E4). Passes on re-run.
  make({
    id: 'dsg-health',
    organisation: {
      id: 'org-health',
      name: 'Health Licensing Board (sample)',
    },
    ownerName: 'Choki Penjor',
    scope: [
      {
        entityType: 'Clinics',
        credentialType: 'Clinic Registration Certificate',
      },
    ],
    status: 'PENDING',
    approvedBy: OTHER_ADMIN,
    approvedAt: '2026-12-05T10:00:00.000Z',
    acceptedBy: { id: 'owner-health', name: 'Choki Penjor' },
    acceptedAt: '2026-12-07T09:00:00.000Z',
    activation: [
      pass('P2'),
      pass('P3'),
      pass('P4'),
      {
        id: 'P5',
        result: 'FAIL',
        failure: 'E4',
        missing: ['schemaCreate', 'verification'],
      },
      notRun('P6'),
    ],
    proposedAt: '2026-12-04T08:00:00.000Z',
  }),
  // Accepted, activation failed: another authority already holds the type (E5).
  make({
    id: 'dsg-second-company',
    organisation: {
      id: 'org-second',
      name: 'Registry of Associations (sample)',
    },
    ownerName: 'Nima Tshering',
    scope: [company],
    status: 'PENDING',
    approvedBy: THIRD_ADMIN,
    approvedAt: '2026-12-05T11:00:00.000Z',
    acceptedBy: { id: 'owner-second', name: 'Nima Tshering' },
    acceptedAt: '2026-12-08T09:00:00.000Z',
    activation: [
      pass('P2'),
      pass('P3'),
      pass('P4'),
      pass('P5'),
      {
        id: 'P6',
        result: 'FAIL',
        failure: 'E5',
        incumbent: 'Corporate Regulatory Authority',
        incumbentEntityType: 'Companies',
      },
    ],
    proposedAt: '2026-12-04T09:00:00.000Z',
  }),
]

// Bumped when samples are added, so an open tab picks them up: v2 for the
// ownership handover (E14, E15) and E20, v3 for P8 (E16) and E17–E21.
const STORAGE_KEY = 'designation-mock-store-v3'

/**
 * The store lives for the browser tab, not just the page: the sidebar loads
 * whole pages, which would otherwise put every sample back as it was. Closing
 * the tab, or "Reset the samples", starts it again.
 */
let store: Designation[] | null = null

function current(): Designation[] {
  if (store) {
    return store
  }
  if (typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY)
      if (raw) {
        store = JSON.parse(raw) as Designation[]
        return store
      }
    } catch {
      // Unreadable storage is the same as none.
    }
  }
  store = seed()
  return store
}

function save(next: Designation[]): void {
  store = next
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // The samples still work for this page without it.
    }
  }
}

export const mockStore = {
  all: (): Designation[] => current(),
  find: (id: string): Designation | undefined =>
    current().find((item) => item.id === id),
  replace: (next: Designation): Designation => {
    save(current().map((item) => (item.id === next.id ? next : item)))
    return next
  },
  add: (next: Designation): Designation => {
    save([next, ...current()])
    return next
  },
  reset: (): void => {
    store = null
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(STORAGE_KEY)
      } catch {
        // Storage is blocked: there is nothing stored to clear.
      }
    }
  },
}

/** Organisations that already exist, for proposing against (Kind E). */
export const MOCK_ORGANISATIONS: { id: string; name: string }[] = [
  { id: 'org-moice', name: 'Ministry of Industry, Commerce & Employment' },
  { id: 'org-customs', name: 'Department of Revenue and Customs (sample)' },
  {
    id: 'org-cottage',
    name: 'Department of Cottage and Small Industry (sample)',
  },
  { id: 'org-cra', name: 'Corporate Regulatory Authority' },
  { id: 'org-labour', name: 'Department of Labour (sample)' },
  { id: 'org-tourism', name: 'Tourism Council (sample)' },
  { id: 'org-forestry', name: 'Forest Services (sample)' },
  { id: 'org-agri', name: 'Department of Agriculture (sample)' },
  { id: 'org-health', name: 'Health Licensing Board (sample)' },
  { id: 'org-second', name: 'Registry of Associations (sample)' },
  { id: 'org-bicma', name: 'Bhutan InfoComm and Media Authority (sample)' },
  { id: 'org-postal', name: 'Bhutan Postal Corporation (sample)' },
  { id: 'org-standards', name: 'Bhutan Standards Bureau (sample)' },
]

/** What an authority may be designated for: entity type, its credential, and who holds it. */
export const MOCK_SCOPE_OPTIONS: ScopeOption[] = [
  { ...company, heldBy: 'Corporate Regulatory Authority' },
  { entityType: 'Sole proprietorships', credentialType: 'Trade Licence' },
  { entityType: 'Partnerships', credentialType: 'Trade Licence' },
  { entityType: 'Cable TV operators', credentialType: 'Cable TV Licence' },
  { entityType: 'Internet service providers', credentialType: 'ISP Licence' },
  { entityType: 'Courier services', credentialType: 'Courier Licence' },
  {
    entityType: 'Cottage businesses',
    credentialType: 'Cottage Industry Registration',
  },
  {
    entityType: 'Importers',
    credentialType: 'Import Registration Certificate',
  },
  { entityType: 'Tour operators', credentialType: 'Tour Operator Licence' },
  {
    entityType: 'Clinics',
    credentialType: 'Clinic Registration Certificate',
  },
]

/**
 * What happens when the organisation accepts: the checks run, and one fails
 * until NDI grants the entitlement the prototype shows. The ones listed here
 * pass straight away instead, so both paths can be looked at. Dummy behaviour.
 */
export const MOCK_PASSES_ON_ACCEPT = new Set(['dsg-cottage'])

/** A re-run passes once NDI has granted what was missing: dummy behaviour. */
export const MOCK_PASSES_ON_RERUN = new Set(['dsg-health', 'dsg-housing'])

export { make as makeDesignation }
