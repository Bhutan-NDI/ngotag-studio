import { axiosGet, axiosPost } from '@/services/apiRequests'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  listMyOrganisations,
  listPlatformDesignations,
  platformDecisions,
  proposePlatformDesignation,
  readPlatformDesignation,
  resendHandoverEmail,
} from './platformDesignationApi'

import type { Designation } from './designationContract'

vi.mock('@/services/apiRequests', () => ({
  axiosGet: vi.fn(),
  axiosPost: vi.fn(),
}))
vi.mock('@/config/GetHeaderConfigs', () => ({ getHeaderConfigs: vi.fn() }))

const get = vi.mocked(axiosGet)
const post = vi.mocked(axiosPost)
const ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7'
const ORG = '3fa85f64-5717-4562-b3fc-2c963f66afa6'

const row = (id: string, more: object = {}): object => ({
  id,
  kind: 'EXISTING_ORGANISATION',
  status: 'PENDING',
  orgId: ORG,
  legalBasis: 'The Act',
  scope: [],
  createdBy: 'me',
  createDateTime: '2026-12-25T06:00:00.000Z',
  approvedBy: null,
  infoRequestedBy: null,
  withdrawnBy: null,
  acceptedAt: null,
  infoRequest: null,
  withdrawReason: null,
  reason: null,
  ...more,
})
const answer = (data: unknown): never => ({ data: { data } }) as never
const refusal = (statusCode: number, errorCode = ''): Error =>
  Object.assign(new Error('no'), { statusCode, errorCode })

const organisations = {
  organizations: [{ id: ORG, name: 'Sample Authority', description: 'x' }],
  totalPages: 1,
}

/** Answers each read by its route. */
const serve = (routes: Record<string, unknown>): void => {
  get.mockImplementation(async ({ url }) => {
    const key = Object.keys(routes).find((prefix) => url.startsWith(prefix))
    const found = key ? routes[key] : undefined
    if (found instanceof Error || found === undefined) {
      throw found ?? refusal(500)
    }
    return answer(typeof found === 'function' ? found(url) : found)
  })
}

beforeEach(() => vi.resetAllMocks())

describe('reading', () => {
  it('reads every page, each designation once', async () => {
    const all = Array.from({ length: 150 }, (_, i) => row(`d${i}`))
    serve({
      '/platform/designations?pageNumber=1': {
        items: all.slice(0, 100),
        total: 150,
      },
      // Overlaps, as when one was added between the two reads.
      '/platform/designations?pageNumber=2': {
        items: all.slice(99),
        total: 150,
      },
      '/orgs': organisations,
    })
    const result = await listPlatformDesignations('me')
    expect(result.ok && result.value).toHaveLength(150)
    expect(result.ok && result.value[0].organisation.name).toBe(
      'Sample Authority',
    )
  })

  it('still answers when no name can be found', async () => {
    serve({
      '/platform/designations': { items: [row(ID)], total: 1 },
      '/orgs': refusal(500),
      '/platform/organisation-invitations': refusal(500),
    })
    const result = await listPlatformDesignations('someone-else')
    expect(result.ok && result.value[0].organisationUnnamed).toBe(true)
    expect(result.ok && result.value[0].proposedBy.name).toBe(
      'Another administrator',
    )
  })

  it('names a new organisation and its proposer from the invitation', async () => {
    serve({
      '/platform/designations': row(ID, {
        kind: 'NEW_ORGANISATION',
        orgId: null,
        createdBy: 'other',
      }),
      '/platform/organisation-invitations': {
        items: [
          {
            id: 'i1',
            designationId: ID,
            orgName: 'New Authority',
            createdBy: 'other',
            createdByName: 'Other Admin',
          },
        ],
        totalItems: 1,
      },
    })
    const result = await readPlatformDesignation(ID, 'me')
    expect(result.ok && result.value.organisation.name).toBe('New Authority')
    expect(result.ok && result.value.proposedBy.name).toBe('Other Admin')
  })

  it('names whoever refused it, on a proposal of one’s own', async () => {
    serve({
      '/platform/designations': row(ID, {
        status: 'WITHDRAWN',
        withdrawReason: 'REFUSED',
        withdrawnBy: 'other',
      }),
      '/orgs': organisations,
      '/platform/organisation-invitations': {
        items: [{ id: 'i1', createdBy: 'other', createdByName: 'Other Admin' }],
        totalItems: 1,
      },
    })
    const result = await readPlatformDesignation(ID, 'me')
    expect(result.ok && result.value.withdrawnBy?.name).toBe('Other Admin')
  })

  it('doesn’t ask the platform for an address that can’t be one', async () => {
    const result = await readPlatformDesignation('nonsense', 'me')
    expect(result).toEqual({ ok: false, problem: 'NOT_FOUND' })
    expect(get).not.toHaveBeenCalled()
  })

  it('reads "no organisations" from the platform’s 404', async () => {
    serve({ '/orgs': refusal(404) })
    expect(await listMyOrganisations()).toEqual({ ok: true, value: [] })
    serve({ '/orgs': refusal(500) })
    expect((await listMyOrganisations()).ok).toBe(false)
  })
})

describe('changing', () => {
  it('proposes with the platform’s own fields, the reference in the basis', async () => {
    post.mockResolvedValue(answer(row(ID)))
    const scope = [{ entityType: 'Importers', credentialType: 'Licence' }]
    const result = await proposePlatformDesignation({
      organisationId: ORG,
      official: { name: 'A Person', email: 'a@agency.example' },
      scope,
      legalBasis: 'The Act',
      legalReference: '12/3',
    })
    expect(result.ok).toBe(true)
    expect(post.mock.calls[0][0]).toMatchObject({
      url: '/platform/designations',
      payload: {
        orgId: ORG,
        officialName: 'A Person',
        officialEmail: 'a@agency.example',
        legalBasis: 'The Act (Reference: 12/3)',
        scope,
      },
    })
  })

  it('sends each decision to its route with its own field', async () => {
    serve({ '/orgs': organisations })
    post.mockResolvedValue(answer(row(ID)))
    const decisions = platformDecisions('me')
    await decisions.approve(ID)
    await decisions.refuse(ID, 'r')
    await decisions.ask(ID, 'q')
    await decisions.reply(ID, 'a')
    await decisions.withdraw(ID, 'w')
    const sent = post.mock.calls.map(([call]) => [
      call.url.replace(`/platform/designations/${ID}/`, ''),
      call.payload,
    ])
    expect(sent).toEqual([
      ['approve', {}],
      ['refuse', { reason: 'r' }],
      ['information-request', { question: 'q' }],
      ['information-response', { answer: 'a' }],
      ['withdraw', { reason: 'w' }],
    ])
  })

  it('says when an approval’s email didn’t go, and can send it again', async () => {
    serve({ '/orgs': organisations })
    post.mockResolvedValueOnce(answer(row(ID, { handoverEmailSent: false })))
    const approved = await platformDecisions('me').approve(ID)
    expect(approved.ok && approved.value.handoverEmailSent).toBe(false)

    post.mockResolvedValueOnce(answer({ emailSent: true }))
    const again = await resendHandoverEmail(ID)
    expect(again).toEqual({ ok: true, value: { emailSent: true } })
    expect(post.mock.calls[1][0].url).toBe(
      `/platform/designations/${ID}/handover-invitation/resend`,
    )
  })

  it('keeps the platform’s reason for a refusal', async () => {
    post.mockRejectedValue(refusal(403, 'SELF_APPROVAL'))
    expect(await platformDecisions('me').approve(ID)).toEqual({
      ok: false,
      problem: 'SELF_APPROVAL',
    })
  })
})

describe('running the activation checks', () => {
  const pending = async (): Promise<Designation> => {
    serve({ '/platform/designations/': row(ID), '/orgs': organisations })
    const read = await readPlatformDesignation(ID, 'me')
    if (!read.ok) {
      throw new Error(read.problem)
    }
    return read.value
  }

  it('submits it, and keeps the names already found', async () => {
    const designation = await pending()
    post.mockResolvedValue(
      answer({ outcome: 'RETRY', step: 'LISTING', reason: 'not connected' }),
    )
    const result = await platformDecisions('me').activate(designation)
    expect(post.mock.calls[0][0].url).toBe(
      `/platform/designations/${ID}/activate`,
    )
    expect(result.ok && result.value.organisation.name).toBe('Sample Authority')
    expect(result.ok && result.value.heldBack?.problem).toBe('E17')
  })

  it.each([
    [refusal(403, 'IDENTITY_NOT_CONFIRMED'), 'IDENTITY_NOT_CONFIRMED'],
    [refusal(409, 'WRONG_STATE'), 'WRONG_STATE'],
    // It may have switched on before the answer was lost.
    [refusal(504), 'UNKNOWN_OUTCOME'],
    [new Error('Network Error'), 'UNKNOWN_OUTCOME'],
  ])('%s is %s', async (error, problem) => {
    const designation = await pending()
    post.mockRejectedValue(error)
    expect(await platformDecisions('me').activate(designation)).toEqual({
      ok: false,
      problem,
    })
  })
})
