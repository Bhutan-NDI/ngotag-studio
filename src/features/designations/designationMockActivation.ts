/**
 * DUMMY — delete with `designationMock.ts`.
 *
 * Samples for SCR-DSG-04's v0.9 states: the P8 check failing because other
 * accounts hold more than member access (E16), and each Trust Registry
 * outcome after the checks pass (E17, E18, E19, E21). Kept apart so the main
 * sample file stays readable; `designationMock.ts` fills in the rest of each.
 */

import type { ActivationCheck, Designation } from './designationContract'

type Sample = Partial<Designation> &
  Pick<Designation, 'id' | 'organisation' | 'scope' | 'status'>

const APPROVER = { id: 'mock-admin-third', name: 'Pema Choden' }

const pass = (id: ActivationCheck['id']): ActivationCheck => ({
  id,
  result: 'PASS',
})

/** Every check a Kind E designation runs, passed. */
const allPassed = (): ActivationCheck[] =>
  (['P2', 'P3', 'P4', 'P5', 'P6', 'P8'] as const).map(pass)

/** A Kind E designation the official has accepted, waiting to switch on. */
function accepted(
  key: string,
  name: string,
  official: string,
  entityType: string,
  credentialType: string,
): Sample {
  return {
    id: `dsg-${key}`,
    organisation: { id: `org-${key}`, name },
    ownerName: official,
    scope: [{ entityType, credentialType }],
    status: 'PENDING',
    approvedBy: APPROVER,
    approvedAt: '2026-12-08T10:00:00.000Z',
    acceptedBy: { id: `owner-${key}`, name: official },
    acceptedAt: '2026-12-10T09:00:00.000Z',
    proposedAt: '2026-12-07T08:00:00.000Z',
  }
}

const UNREAD_KEY = 'courier'

export const ACTIVATION_SAMPLES: Sample[] = [
  // P8 fails: other accounts still hold more than member access (E16).
  // Passes on re-run, as if the official had changed their roles.
  {
    ...accepted(
      'housing',
      'National Housing Development Corporation (sample)',
      'Ugyen Dorji',
      'Housing cooperatives',
      'Cooperative Registration',
    ),
    activation: [
      pass('P2'),
      pass('P3'),
      pass('P4'),
      pass('P5'),
      pass('P6'),
      {
        id: 'P8',
        result: 'FAIL',
        failure: 'E16',
        accounts: [
          { name: 'Tshering Yangzom', role: 'Admin' },
          { name: 'Karma Dorji', role: 'Owner' },
        ],
      },
    ],
  },
  // The checks pass, but the listing hasn't gone through; the platform
  // retries it by itself (E17).
  {
    ...accepted(
      'energy',
      'Electricity Regulatory Authority (sample)',
      'Dechen Wangmo',
      'Electricity suppliers',
      'Supply Licence',
    ),
    activation: allPassed(),
    heldBack: { problem: 'E17' },
  },
  // The issuing identity is already listed under another organisation (E18).
  {
    ...accepted(
      'telecom',
      'Department of Telecommunications (sample)',
      'Phuntsho Wangdi',
      'Telecom resellers',
      'Reseller Licence',
    ),
    activation: allPassed(),
    heldBack: { problem: 'E18' },
  },
  // The list refused to add the authority, with its reason (E19).
  {
    ...accepted(
      'mining',
      'Department of Geology and Mines (sample)',
      'Sangay Dema',
      'Mining companies',
      'Mining Lease',
    ),
    activation: allPassed(),
    heldBack: {
      problem: 'E19',
      reason: 'its issuing identity could not be resolved',
    },
  },
  // Listed, but its issuing identity is no longer trusted (E21).
  {
    ...accepted(
      'aviation',
      'Department of Air Transport (sample)',
      'Namgay Tenzin',
      'Air operators',
      'Air Operator Certificate',
    ),
    activation: allPassed(),
    heldBack: { problem: 'E21' },
  },
  // P5 failed (E4), and a re-run can't read what it checks.
  {
    ...accepted(
      UNREAD_KEY,
      'Courier Licensing Office (sample)',
      'Kinga Tshomo',
      'Courier companies',
      'Courier Licence',
    ),
    activation: [
      pass('P2'),
      pass('P3'),
      pass('P4'),
      { id: 'P5', result: 'FAIL', failure: 'E4', missing: ['verification'] },
      pass('P6'),
      pass('P8'),
    ],
  },
]

/** Its re-run gives no result, as when the sign-in service is out of reach. */
export const UNREAD_ON_RERUN = `dsg-${UNREAD_KEY}`
