/**
 * The NDI administrator's side of a designation, as the platform answers it
 * (`/platform/designations`, ngotag-platform #204), and how it maps onto what
 * the screens read. Free of React and of the network, so it can be unit
 * tested.
 *
 * The platform answers with its own record, which names nobody: people and
 * the organisation are ids. `Names` is what Studio could find for them. The
 * optional `…Name` fields are the ones the authority's answer already has
 * (#200); they are used first, so nothing here changes once this route sends
 * them too.
 */

import {
  type Designation,
  type DesignationStatus,
  type Person,
  type ScopePair,
  passedChecks,
} from './designationContract'

import { designationCopy } from '@/config/copy/designations'

const { people, endedWithInvitation } = designationCopy

export interface PlatformDesignationRow {
  id: string
  kind: 'NEW_ORGANISATION' | 'EXISTING_ORGANISATION'
  status: DesignationStatus
  /** Null for a new organisation until it has registered. */
  orgId: string | null
  /** The legal basis with its reference, in one text. */
  legalBasis: string
  scope: ScopePair[]
  createdBy: string
  createDateTime: string
  approvedBy: string | null
  approvedAt: string | null
  acceptedBy: string | null
  acceptedAt: string | null
  officialEmail: string | null
  officialName: string | null
  infoRequestedBy: string | null
  infoRequestedAt: string | null
  infoRequest: string | null
  infoResponse: string | null
  activatedAt: string | null
  withdrawnBy: string | null
  withdrawnAt: string | null
  withdrawReason: string | null
  /** The person's own words, where the ending needed any. */
  reason: string | null
  /** Only on the answer to an approval. */
  handoverEmailSent?: boolean
  organisationName?: string | null
  proposedByName?: string | null
  approvedByName?: string | null
}

/** What Studio could find out about the ids in the platform's answer. */
export interface Names {
  /** The signed-in administrator's account id. */
  viewerId: string | null
  /** Names of organisations, by id. */
  organisations: ReadonlyMap<string, string>
  /** Names of new organisations, by the designation their invitation carries. */
  invited: ReadonlyMap<string, string>
  /** Names of administrators, by account id. */
  administrators: ReadonlyMap<string, string>
}

/** Enough of the id to tell two organisations apart in a list. */
const shortId = (id: string): string => id.slice(0, 8)

function administrator(id: string, names: Names, sent?: string | null): Person {
  if (names.viewerId && id === names.viewerId) {
    return { id, name: people.you }
  }
  return {
    id,
    name: sent || names.administrators.get(id) || people.anotherAdministrator,
  }
}

export function toAdminDesignation(
  row: PlatformDesignationRow,
  names: Names,
): Designation {
  const existing = row.kind === 'EXISTING_ORGANISATION'
  const organisationName =
    row.organisationName ||
    (row.orgId && names.organisations.get(row.orgId)) ||
    names.invited.get(row.id)
  const organisation =
    organisationName ||
    (row.orgId
      ? people.unnamedOrganisation(shortId(row.orgId))
      : people.newOrganisation)
  // For an existing organisation only the official named here decides (A2).
  // The platform gives no name for a new one's, so the organisation is named.
  const authority = row.officialName || organisation
  const declined = row.withdrawReason === 'DECLINED'
  const handoverDeclined = row.withdrawReason === 'HANDOVER_DECLINED'

  return {
    id: row.id,
    kind: existing ? 'E' : 'N',
    organisation: {
      id: row.orgId ?? '',
      name: organisation,
    },
    organisationUnnamed: !organisationName,
    ownerName: row.officialName ?? '',
    official:
      row.officialName && row.officialEmail
        ? { name: row.officialName, email: row.officialEmail }
        : null,
    // The platform doesn't say when the official took ownership. They must
    // have before they could accept; until then the screens don't claim to
    // know which of the two is outstanding (`ownershipUnknown`).
    ownershipTakenAt: existing ? row.acceptedAt : null,
    ownershipUnknown: existing && !row.acceptedAt,
    ownershipDeclinedAt: handoverDeclined ? row.withdrawnAt : null,
    delistedAt: null,
    scope: row.scope,
    legalBasis: row.legalBasis,
    legalReference: '',
    status: row.status,
    proposedBy: administrator(row.createdBy, names, row.proposedByName),
    proposedAt: row.createDateTime,
    approvedBy: row.approvedBy
      ? administrator(row.approvedBy, names, row.approvedByName)
      : null,
    approvedAt: row.approvedAt,
    acceptedBy: row.acceptedBy ? { id: row.acceptedBy, name: authority } : null,
    acceptedAt: row.acceptedAt,
    withdrawnBy: row.withdrawnBy
      ? declined || handoverDeclined
        ? { id: row.withdrawnBy, name: authority }
        : administrator(row.withdrawnBy, names)
      : null,
    withdrawnAt: row.withdrawnAt,
    withdrawReason:
      row.reason ?? endedWithInvitation[row.withdrawReason ?? ''] ?? null,
    refused: row.withdrawReason === 'REFUSED',
    declinedByAuthority: declined,
    activatedAt: row.activatedAt,
    // The platform sends the results only when the checks are run. One that is
    // on passed them all.
    activation:
      row.status === 'ACTIVE' ? passedChecks(existing ? 'E' : 'N') : null,
    // An existing organisation grants it by accepting. Whether a new one has
    // is one of the activation checks, so it isn't told apart from them here.
    ndiAccess: row.acceptedBy ? 'GRANTED' : 'REMOVED',
    ndiAccessChangedAt: null,
    stop: null,
    adoptedEntityTypes: [],
    approvers: [],
    infoRequest:
      row.infoRequest && row.infoRequestedBy
        ? {
            by: administrator(row.infoRequestedBy, names),
            question: row.infoRequest,
            at: row.infoRequestedAt ?? '',
            answer: row.infoResponse,
          }
        : null,
    ...(row.handoverEmailSent === undefined
      ? {}
      : { handoverEmailSent: row.handoverEmailSent }),
  }
}

/** The legal basis and its reference as the one text the platform keeps. */
export function legalBasisText(basis: string, reference: string): string {
  const text = basis.trim()
  const ref = reference.trim()
  return ref ? `${text} (${people.reference(ref)})` : text
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The platform answers a malformed id with a bare 400: there is no such thing. */
export const isPlatformId = (id: string): boolean => UUID.test(id)

/**
 * The sample designations, which show each state of the activation screen: few
 * of them can be brought about on the platform to look at. Goes with
 * `designationMock.ts`.
 */
export const isSampleId = (id: string): boolean => id.startsWith('dsg-')
