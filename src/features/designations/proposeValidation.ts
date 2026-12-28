import { MAX_LEGAL_BASIS } from '@/features/platformInvitations/invitationContract'
import { designationCopy } from '@/config/copy/designations'
import { legalBasisText } from './platformDesignation'

const copy = designationCopy.propose

/**
 * An email address: something, an @, a domain, and a top-level domain of at
 * least two letters. One check, so "dorji@moice", "x@agency.gov.bt1" and
 * "a b@x.bt" are all refused the same way.
 */
const EMAIL_ADDRESS = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/

export const isEmailAddress = (address: string): boolean =>
  EMAIL_ADDRESS.test(address.trim())

export interface ProposeFields {
  organisationId: string
  officialName: string
  officialEmail: string
  scopeCount: number
  legalBasis: string
  legalReference?: string
}

/** What is wrong with a proposal, by field. Empty when it can be proposed. */
export function proposeErrors(fields: ProposeFields): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!fields.organisationId) {
    errors.organisation = copy.organisationRequired
  }
  if (!fields.officialName.trim()) {
    errors.officialName = copy.officialNameRequired
  }
  const address = fields.officialEmail.trim()
  if (!address) {
    errors.officialEmail = copy.officialEmailRequired
  } else if (!isEmailAddress(address)) {
    errors.officialEmail = copy.officialEmailInvalid
  }
  if (fields.scopeCount === 0) {
    errors.scope = copy.scopeRequired
  }
  if (!fields.legalBasis.trim()) {
    errors.legalBasis = copy.legalBasisRequired
  } else {
    const text = legalBasisText(fields.legalBasis, fields.legalReference ?? '')
    if (text.length > MAX_LEGAL_BASIS) {
      errors.legalBasis = copy.legalBasisTooLong(text.length - MAX_LEGAL_BASIS)
    }
  }
  return errors
}
