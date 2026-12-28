import { afterEach, describe, expect, it, vi } from 'vitest'

const notFound = vi.fn(() => {
  throw new Error('404')
})
vi.mock('next/navigation', () => ({ notFound }))

/** The setting is read when the module loads, as in a build. */
async function flagWith(
  setting: string | undefined,
): Promise<typeof import('./designationsFlag')> {
  vi.resetModules()
  vi.stubEnv('NEXT_PUBLIC_DESIGNATIONS_ENABLED', setting)
  return import('./designationsFlag')
}

afterEach(() => {
  vi.unstubAllEnvs()
  notFound.mockClear()
})

describe('designationsFlag', () => {
  it.each([undefined, '', 'false', 'TRUE', '1'])(
    'is off, and its pages are 404s, when the setting is %j',
    async (setting) => {
      const flag = await flagWith(setting)
      expect(flag.DESIGNATIONS_ENABLED).toBe(false)
      expect(() => flag.requireDesignations()).toThrow('404')
    },
  )

  it('is on only when the setting is "true"', async () => {
    const flag = await flagWith('true')
    expect(flag.DESIGNATIONS_ENABLED).toBe(true)
    flag.requireDesignations()
    expect(notFound).not.toHaveBeenCalled()
  })
})
