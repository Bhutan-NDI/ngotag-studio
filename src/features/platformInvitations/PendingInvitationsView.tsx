'use client'

import {
  type InvitationProblem,
  type OrganisationInvitation,
} from './invitationContract'
import { InvitationRow, type Notice } from './InvitationRow'
import React, { useState } from 'react'

import { ADMINS_ROUTE } from './InviteFormView'
import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { DataTable } from '@/components/bhutanndi/ui/DataTable'
import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import Loader from '@/components/Loader'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { adminProblemMessage } from './invitationMessages'
import { invitationCopy } from '@/config/copy/invitations'
import { useInvitationList } from './useInvitationList'
import { usePlatformAccount } from './usePlatformAccount'
import { useRouter } from 'next/navigation'

export const INVITE_ROUTE = '/platform/invitations/new'

const copy = invitationCopy.pending

const isOpen = (invitation: OrganisationInvitation): boolean =>
  invitation.status === 'PENDING' || invitation.status === 'PENDING_APPROVAL'

/**
 * The form fields a corrected invitation keeps; the address is re-entered.
 * `replaces` names the invitation to withdraw once the new one exists, so
 * abandoning the form leaves the original in place.
 */
const correctionQuery = (invitation: OrganisationInvitation): string => {
  const params = new URLSearchParams({ replaces: invitation.id })
  if (invitation.orgName) {
    params.set('orgName', invitation.orgName)
  }
  if (invitation.registrationNumber) {
    params.set('registrationNumber', invitation.registrationNumber)
  }
  if (invitation.purpose) {
    params.set('purpose', invitation.purpose)
  }
  if (invitation.purposeNote) {
    params.set('purposeNote', invitation.purposeNote)
  }
  return params.toString()
}

/**
 * SCR-INV-03 — Organisation invitations (FLOW-ONB-02 step 4): what is
 * outstanding, and where each stands, in an Open and a Settled table as the
 * prototype lays them out. The admin list, resend and revoke routes this uses
 * are proposed and not yet in §7.2; until they exist the page says so.
 */
export function PendingInvitationsView(): React.JSX.Element {
  const router = useRouter()
  const { state, reload } = useInvitationList({})
  const myId = usePlatformAccount()?.id ?? null
  const [notice, setNotice] = useState<Notice | null>(null)

  const items =
    state.kind === 'ready' || state.kind === 'error' ? state.items : []
  const stale = state.kind === 'error'

  const done = (text: string): void => {
    setNotice({ tone: 'success', text })
    reload()
  }
  const failed = (problem: InvitationProblem): void =>
    setNotice({ tone: 'danger', text: adminProblemMessage(problem) })

  const section = (
    heading: string,
    rows: OrganisationInvitation[],
    emptyMessage: string,
  ): React.JSX.Element => (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-bhutanndi-strong m-0 text-[17px] font-semibold">
        {heading}
      </h2>
      <Panel padded={false}>
        <DataTable
          columns={[...copy.columns]}
          empty={{
            icon: 'mail',
            title: copy.emptyTitle,
            message: emptyMessage,
          }}
        >
          {rows.length > 0
            ? rows.map((invitation) => (
                <InvitationRow
                  key={invitation.id}
                  invitation={invitation}
                  isMine={myId !== null && invitation.createdBy === myId}
                  actionsOff={stale}
                  onDone={done}
                  onNotice={setNotice}
                  onFailed={failed}
                  onCorrect={() => {
                    const base =
                      invitation.kind === 'PLATFORM_ADMIN'
                        ? ADMINS_ROUTE
                        : INVITE_ROUTE
                    router.push(`${base}?${correctionQuery(invitation)}`)
                  }}
                />
              ))
            : null}
        </DataTable>
      </Panel>
    </section>
  )

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        crumbs={[{ label: invitationCopy.admins.group }, { label: copy.crumb }]}
        title={copy.title}
        actions={
          <GradientButton
            type="button"
            onClick={() => router.push(INVITE_ROUTE)}
          >
            <Icon name="plus" size={16} strokeWidth={2} />
            {copy.invite}
          </GradientButton>
        }
      />
      <p className="text-bhutanndi-muted m-0 max-w-[70ch] text-[14px] leading-[1.6]">
        {copy.lead}
      </p>

      {notice ? (
        <AuthAlert
          variant={notice.tone}
          message={notice.text}
          onDismiss={() => setNotice(null)}
        />
      ) : null}
      {stale ? (
        <AuthAlert variant="danger" message={copy.stale} onDismiss={reload} />
      ) : null}

      {state.kind === 'loading' ? (
        <div className="flex justify-center p-10">
          <Loader />
        </div>
      ) : null}

      {state.kind === 'unavailable' ? (
        <Panel>
          <EmptyState
            icon="info"
            title={copy.listUnavailableTitle}
            message={copy.listUnavailableMessage}
          />
        </Panel>
      ) : null}

      {state.kind === 'ready' || state.kind === 'error' ? (
        <>
          {section(copy.openHeading, items.filter(isOpen), copy.emptyMessage)}
          {section(
            copy.settledHeading,
            items.filter((item) => !isOpen(item)),
            copy.settledEmptyMessage,
          )}
        </>
      ) : null}
    </div>
  )
}
