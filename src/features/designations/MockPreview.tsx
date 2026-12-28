'use client'

/**
 * DUMMY — delete with `designationMock.ts`.
 *
 * Says the screens are showing sample data, and (on the authority's screens)
 * lets you look at them as any of the sample organisations, as its owner or as
 * a member, with the account's identity confirmed or not, so each state can be
 * seen. The choices live in the address bar. Without a sample organisation
 * in `?org=` those screens are the platform's, for the signed-in account.
 */

import React, { Suspense } from 'react'
import { isSampleOrganisation, mockStore } from './designationMock'
import { useRouter, useSearchParams } from 'next/navigation'

import { Panel } from '@/components/bhutanndi/ui/Panel'
import { Select } from '@/components/bhutanndi/ui/Select'
import { designationCopy } from '@/config/copy/designations'

const copy = designationCopy.mock

export type MockRole = 'OWNER' | 'MEMBER'

/** The organisation the authority screens are looking at, and the role in it. */
export function useMockPreview(): {
  /** The address names a sample organisation, so the screen shows samples. */
  sample: boolean
  organisationId: string
  role: MockRole
  identityConfirmed: boolean
} {
  const params = useSearchParams()
  return {
    sample: isSampleOrganisation(params.get('org')),
    organisationId: params.get('org') ?? '',
    role: params.get('role') === 'member' ? 'MEMBER' : 'OWNER',
    identityConfirmed: params.get('identity') !== 'unconfirmed',
  }
}

/** The choices as a query string, so a link keeps looking as the same person. */
export function usePreviewSuffix(): string {
  const { sample, organisationId, role, identityConfirmed } = useMockPreview()
  if (!sample) {
    return ''
  }
  const identity = identityConfirmed ? '' : '&identity=unconfirmed'
  return `?org=${organisationId}&role=${role === 'OWNER' ? 'owner' : 'member'}${identity}`
}

/**
 * Where "Confirm your identity" brings the official back to: this screen.
 * A sample's address loses identity=unconfirmed, standing in for the platform
 * reporting the account confirmed.
 */
export function returnAfterConfirming(): string {
  const params = new URLSearchParams(window.location.search)
  params.delete('identity')
  const query = params.toString()
  return query
    ? `${window.location.pathname}?${query}`
    : window.location.pathname
}

function Selectors(): React.JSX.Element {
  const router = useRouter()
  const params = useSearchParams()
  const { organisationId, role, identityConfirmed } = useMockPreview()

  const names = new Map<string, string>()
  mockStore.all().forEach((item) => {
    names.set(item.organisation.id, item.organisation.name)
  })
  const organisations = Array.from(names, ([value, label]) => ({
    value,
    label,
  }))

  const go = (key: string, value: string): void => {
    const next = new URLSearchParams(params.toString())
    next.set(key, value)
    router.replace(`?${next.toString()}`)
  }

  return (
    <div className="mt-3 flex flex-wrap items-end gap-3">
      <div className="flex min-w-[16rem] flex-col gap-1.5">
        <span className="text-bhutanndi-muted font-bhutanndi-mono text-[10px] tracking-[0.16em] uppercase">
          {copy.organisation}
        </span>
        <Select
          label={copy.organisation}
          value={organisationId}
          options={organisations}
          onChange={(value) => go('org', value)}
          className="w-full"
        />
      </div>
      <div className="flex min-w-[10rem] flex-col gap-1.5">
        <span className="text-bhutanndi-muted font-bhutanndi-mono text-[10px] tracking-[0.16em] uppercase">
          {copy.role}
        </span>
        <Select
          label={copy.role}
          value={role === 'OWNER' ? 'owner' : 'member'}
          options={[
            { value: 'owner', label: copy.owner },
            { value: 'member', label: copy.member },
          ]}
          onChange={(value) => go('role', value)}
          className="w-full"
        />
      </div>
      <div className="flex min-w-[10rem] flex-col gap-1.5">
        <span className="text-bhutanndi-muted font-bhutanndi-mono text-[10px] tracking-[0.16em] uppercase">
          {copy.identity}
        </span>
        <Select
          label={copy.identity}
          value={identityConfirmed ? 'confirmed' : 'unconfirmed'}
          options={[
            { value: 'confirmed', label: copy.identityConfirmed },
            { value: 'unconfirmed', label: copy.identityNotConfirmed },
          ]}
          onChange={(value) => go('identity', value)}
          className="w-full"
        />
      </div>
      <button
        type="button"
        onClick={() => {
          mockStore.reset()
          router.refresh()
          window.location.reload()
        }}
        className="ndi-plainlink text-bhutanndi-muted cursor-pointer pb-2.5 text-[13px] underline"
      >
        {copy.reset}
      </button>
    </div>
  )
}

export function MockPreview({
  showSelectors = false,
}: {
  showSelectors?: boolean
}): React.JSX.Element {
  return (
    <Panel className="mb-1">
      <div className="relative z-[4]">
        <p className="text-bhutanndi-strong m-0 text-[13.5px] font-semibold">
          {copy.title}
        </p>
        <p className="text-bhutanndi-muted m-0 mt-1 text-[13px] leading-[1.55]">
          {copy.note}
        </p>
        {showSelectors ? (
          <Suspense fallback={null}>
            <Selectors />
          </Suspense>
        ) : null}
      </div>
    </Panel>
  )
}
