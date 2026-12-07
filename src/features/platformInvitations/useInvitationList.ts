'use client'

import { type InvitationListFilter, listInvitations } from './invitationApi'
import {
  type InvitationProblem,
  type OrganisationInvitation,
  classifyInvitationFailure,
} from './invitationContract'
import { useCallback, useEffect, useState } from 'react'

import { useAppSelector } from '@/lib/hooks'

export type ListState =
  | { kind: 'loading' }
  | { kind: 'ready'; items: OrganisationInvitation[] }
  /** The admin list route isn't on the platform yet (proposed, not in §7.2). */
  | { kind: 'unavailable' }
  /** Couldn't reach it: keep the last list, marked stale (UX-EW-01 offline state). */
  | {
      kind: 'error'
      problem: InvitationProblem
      items: OrganisationInvitation[]
    }

/** The Kind O and Kind A invitations an admin can see, with a reload. */
export function useInvitationList(filter: InvitationListFilter): {
  state: ListState
  reload: () => void
} {
  const token = useAppSelector((s) => s.auth.token)
  const [state, setState] = useState<ListState>({ kind: 'loading' })
  const { status, kind } = filter

  const load = useCallback(async (): Promise<void> => {
    const result = await listInvitations({ status, kind })
    if (result.ok) {
      setState({ kind: 'ready', items: result.value ?? [] })
      return
    }
    const problem = classifyInvitationFailure(result.failure)
    if (problem === 'NOT_FOUND') {
      setState({ kind: 'unavailable' })
      return
    }
    setState((previous) => ({
      kind: 'error',
      problem,
      items:
        previous.kind === 'ready' || previous.kind === 'error'
          ? previous.items
          : [],
    }))
  }, [status, kind])

  useEffect(() => {
    if (token) {
      void load()
    }
  }, [token, load])

  return { state, reload: () => void load() }
}
