'use client'

import {
  type InvitedRegistration,
  invitedRegistrationOf,
} from './invitedRegistration'
import { useEffect, useState } from 'react'

import { readMyInvitation } from '@/features/platformInvitations/invitationApi'
import { useAppSelector } from '@/lib/hooks'

export type InvitedRegistrationState =
  | { status: 'none' | 'loading' | 'failed' }
  | ({ status: 'ready' } & InvitedRegistration)

/** Reads the invitation the create-organisation page was opened with. */
export function useInvitedRegistration(
  invitationId: string | null,
): InvitedRegistrationState {
  const signedIn = useAppSelector((state) => Boolean(state.auth.token))
  const [state, setState] = useState<InvitedRegistrationState>({
    status: invitationId ? 'loading' : 'none',
  })

  useEffect(() => {
    if (!invitationId) {
      setState({ status: 'none' })
      return
    }
    if (!signedIn) {
      return
    }
    void readMyInvitation(invitationId).then((result) => {
      if (!result.ok) {
        setState({ status: 'failed' })
        return
      }
      const invited = invitedRegistrationOf(result.value)
      setState(invited ? { status: 'ready', ...invited } : { status: 'none' })
    })
  }, [invitationId, signedIn])

  return state
}
