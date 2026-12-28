import { beforeEach, describe, expect, it, vi } from 'vitest'
import { removeNdiAccess, restoreNdiAccess } from './authorityDesignationApi'

import { axiosPost } from '@/services/apiRequests'

vi.mock('@/services/apiRequests', () => ({
  axiosGet: vi.fn(),
  axiosPost: vi.fn(),
}))
vi.mock('@/config/GetHeaderConfigs', () => ({ getHeaderConfigs: vi.fn() }))

const post = vi.mocked(axiosPost)

const view = (ndiAccessGranted: boolean): object => ({
  id: 'd1',
  kind: 'NEW_ORGANISATION',
  status: 'ACTIVE',
  orgId: 'o1',
  scope: [],
  ndiAccessGranted,
})
const answer = (data: unknown): never => ({ data: { data } }) as never
const refusal = (statusCode: number, errorCode: string): Error =>
  Object.assign(new Error('no'), { statusCode, errorCode })

beforeEach(() => post.mockReset())

describe('NDI’s access', () => {
  it('is removed and restored on its own routes, and answers where it stands', async () => {
    post.mockResolvedValueOnce(answer(view(false)))
    const removed = await removeNdiAccess('o1', 'd1')
    expect(post.mock.calls[0][0].url).toBe(
      '/orgs/o1/designations/d1/remove-ndi-access',
    )
    expect(removed).toMatchObject({ ok: true, value: { ndiAccess: 'REMOVED' } })

    post.mockResolvedValueOnce(answer(view(true)))
    const restored = await restoreNdiAccess('o1', 'd1')
    expect(post.mock.calls[1][0].url).toBe(
      '/orgs/o1/designations/d1/restore-ndi-access',
    )
    expect(restored).toMatchObject({
      ok: true,
      value: { ndiAccess: 'GRANTED' },
    })
  })

  it('says when NDI has not taken its access up yet', async () => {
    post.mockRejectedValueOnce(refusal(503, 'NDI_ACCESS_NOT_ACCEPTED'))
    expect(await restoreNdiAccess('o1', 'd1')).toEqual({
      ok: false,
      problem: 'NDI_NOT_ACCEPTED',
    })
  })
})
