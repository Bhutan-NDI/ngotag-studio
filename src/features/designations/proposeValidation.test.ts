import { describe, expect, it } from 'vitest'
import { isEmailAddress, proposeErrors } from './proposeValidation'
import { designationCopy } from '@/config/copy/designations'

const copy = designationCopy.propose

const complete = {
  organisationId: 'org-moice',
  officialName: 'Dorji Tshering',
  officialEmail: 'dorji@moice.gov.bt',
  scopeCount: 1,
  legalBasis: 'Trade licensing',
}

describe('proposeErrors', () => {
  it('has nothing to say about a complete proposal', () => {
    expect(proposeErrors(complete)).toEqual({})
  })

  it('asks for the official’s name and email when they are missing or blank', () => {
    expect(
      proposeErrors({ ...complete, officialName: '  ', officialEmail: '' }),
    ).toEqual({
      officialName: copy.officialNameRequired,
      officialEmail: copy.officialEmailRequired,
    })
  })

  it('refuses an email that is not an address', () => {
    for (const officialEmail of [
      'dorji@moice',
      'dorji@agency.gov.bt1',
      'a b@x.bt',
      'abc',
    ]) {
      expect(proposeErrors({ ...complete, officialEmail })).toEqual({
        officialEmail: copy.officialEmailInvalid,
      })
    }
  })

  it('names every other missing field', () => {
    expect(
      proposeErrors({
        ...complete,
        organisationId: '',
        scopeCount: 0,
        legalBasis: ' ',
      }),
    ).toEqual({
      organisation: copy.organisationRequired,
      scope: copy.scopeRequired,
      legalBasis: copy.legalBasisRequired,
    })
  })
})

describe('isEmailAddress', () => {
  it('accepts an ordinary address, with spaces around it', () => {
    expect(isEmailAddress(' dorji@moice.gov.bt ')).toBe(true)
    expect(isEmailAddress('name@agency.bt')).toBe(true)
  })
})
