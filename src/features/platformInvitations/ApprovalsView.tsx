'use client'

import React, { useState } from 'react'

import { ApprovalCard } from './ApprovalCard'
import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { IdentityRequired } from './IdentityRequired'
import Loader from '@/components/Loader'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { invitationCopy } from '@/config/copy/invitations'
import { useInvitationList } from './useInvitationList'
import { usePlatformAccount } from './usePlatformAccount'

const copy = invitationCopy.approvals

function ApprovalsQueue({
  myId,
  accountUnknown,
  needsIdentity,
}: {
  myId: string | null
  accountUnknown: boolean
  needsIdentity: boolean
}): React.JSX.Element {
  const { state, reload } = useInvitationList({ status: 'PENDING_APPROVAL' })
  const [notice, setNotice] = useState<string | null>(null)

  const items =
    state.kind === 'ready' || state.kind === 'error' ? state.items : []
  // Offline, P9 not met yet, or who is signed in unknown: show everything,
  // decide nothing.
  const readOnly = state.kind === 'error' || needsIdentity || accountUnknown

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        crumbs={[{ label: invitationCopy.admins.group }, { label: copy.crumb }]}
        title={copy.title}
      />
      <p className="text-bhutanndi-muted m-0 max-w-[70ch] text-[14px] leading-[1.6]">
        {copy.lead}
      </p>

      {notice ? (
        <AuthAlert
          variant="success"
          message={notice}
          onDismiss={() => setNotice(null)}
        />
      ) : null}
      {state.kind === 'error' ? (
        <AuthAlert
          variant="danger"
          message={copy.readOnly}
          onDismiss={reload}
        />
      ) : null}
      {needsIdentity ? <IdentityRequired action="approve" /> : null}

      {state.kind === 'loading' ? (
        <div className="flex justify-center p-10">
          <Loader />
        </div>
      ) : null}

      {state.kind === 'unavailable' ? (
        <Panel>
          <EmptyState
            icon="info"
            title={invitationCopy.pending.listUnavailableTitle}
            message={invitationCopy.pending.listUnavailableMessage}
          />
        </Panel>
      ) : null}

      {state.kind === 'ready' && items.length === 0 ? (
        <Panel>
          <EmptyState
            icon="check"
            title={copy.emptyTitle}
            message={copy.emptyMessage}
          />
        </Panel>
      ) : null}

      {items.map((invitation) => (
        <ApprovalCard
          key={invitation.id}
          invitation={invitation}
          isMine={myId !== null && invitation.createdBy === myId}
          readOnly={readOnly}
          onStale={reload}
          onDone={(message) => {
            setNotice(message)
            reload()
          }}
        />
      ))}
    </div>
  )
}

/**
 * SCR-INV-02 — Approvals: dual control for agency and administrator
 * invitations (FLOW-ONB-02 step 2, S2). Each pending item shows what is
 * being granted and who proposed it; the proposer sees the item with the
 * controls replaced by the reason they can't approve it (E11). The platform
 * enforces all of this — the screen only reflects it.
 *
 * Never shown to the root account (E13); the list route this reads is
 * proposed and not yet in §7.2.
 */
export function ApprovalsView(): React.JSX.Element {
  const account = usePlatformAccount()
  const isRoot = account?.isRootAccount === true

  // Who is signed in decides what each card offers (E11) and whether root
  // sees the queue at all (E13), so nothing is drawn before it is known.
  if (account === undefined) {
    return (
      <div className="flex justify-center p-10">
        <Loader />
      </div>
    )
  }

  // E13: never offered to the root account; this covers a direct visit.
  if (isRoot) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <PageHeader
          crumbs={[
            { label: invitationCopy.admins.group },
            { label: copy.crumb },
          ]}
          title={copy.title}
        />
        <Panel>
          <EmptyState
            icon="lock"
            title={copy.title}
            message={copy.notForRoot}
          />
        </Panel>
      </div>
    )
  }
  return (
    <ApprovalsQueue
      myId={account?.id ?? null}
      // The profile couldn't be read: show the queue, decide nothing.
      accountUnknown={account === null}
      needsIdentity={account?.isIdentityConfirmed === false}
    />
  )
}
