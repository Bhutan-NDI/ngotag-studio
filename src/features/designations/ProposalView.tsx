'use client'

import {
  type AuthorityViewer,
  type Designation,
  type DesignationProblem,
  entityTypesText,
  scopeText,
  stageOf,
} from './designationContract'
import {
  DesignationGate,
  ReasonPanel,
  messageFor,
  provenanceItems,
} from './DesignationParts'
import { MockPreview, useMockPreview, usePreviewSuffix } from './MockPreview'
import React, { useState } from 'react'
import {
  useAuthorityDecisions,
  useAuthorityDesignation,
} from './useAuthorityDesignations'

import { AUTHORITY_ROUTE } from './DesignationAuthoritySection'
import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { DetailList } from '@/components/bhutanndi/ui/DetailList'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import Link from 'next/link'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { confirmIdentityHref } from '@/features/identity/identityConfirmation'
import { designationCopy } from '@/config/copy/designations'
import { hardNavigate } from '@/utils/navigation'

const copy = designationCopy.proposal
const { common } = designationCopy

type Mode = 'idle' | 'declining'
type Done = 'accepted' | 'declined' | null

const bodyText = 'text-bhutanndi-body m-0 text-[14px] leading-[1.65]'
const kicker =
  'text-bhutanndi-faint font-bhutanndi-mono m-0 text-[10px] tracking-[0.16em] uppercase'
const note =
  'border-bhutanndi-grid text-bhutanndi-body m-0 rounded-xl border px-4 py-3 text-[13.5px] leading-[1.55]'

function Heading({
  children,
}: {
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <h2 className="font-display text-bhutanndi-strong m-0 text-[18px] font-semibold">
      {children}
    </h2>
  )
}

/**
 * Where "Confirm your identity" brings the official back to: this screen.
 * A sample's address loses identity=unconfirmed, standing in for the platform
 * reporting the account confirmed.
 */
function returnAfterConfirming(): string {
  const params = new URLSearchParams(window.location.search)
  params.delete('identity')
  const query = params.toString()
  return query
    ? `${window.location.pathname}?${query}`
    : window.location.pathname
}

/**
 * SCR-DSG-03 — What is being proposed. The authority's consent, and the most
 * consequential screen in the specification: a government body reads what it
 * is taking on, and what NDI's access does and does not mean.
 */
function ProposalBody({
  designation,
  onChange,
}: {
  designation: Designation
  onChange: (next: Designation) => void
}): React.JSX.Element {
  const preview = useMockPreview()
  const suffix = usePreviewSuffix()
  const decisions = useAuthorityDecisions()
  const [mode, setMode] = useState<Mode>('idle')
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null)
  const [done, setDone] = useState<Done>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const stage = stageOf(designation)
  const organisation = designation.organisation.name
  const viewer: AuthorityViewer = preview.sample
    ? {
        isOwner: preview.role === 'OWNER',
        identityConfirmed: preview.identityConfirmed,
      }
    : (designation.viewer ?? { isOwner: false, identityConfirmed: false })

  const refused = (reason: DesignationProblem): void => {
    // Said in place of the decision, with the way to put it right (A2).
    if (reason === 'IDENTITY_NOT_CONFIRMED') {
      setMode('idle')
      onChange({
        ...designation,
        viewer: { ...viewer, identityConfirmed: false },
      })
      return
    }
    setProblem(
      messageFor(reason, designation.kind === 'E' ? 'official' : 'authority'),
    )
  }

  const accept = async (): Promise<void> => {
    setBusy('accept')
    setProblem(null)
    const result = await decisions.accept(designation.id)
    setBusy(null)
    if (!result.ok) {
      refused(result.problem)
      return
    }
    setDone('accepted')
    onChange(result.value)
  }

  const decline = async (reason: string): Promise<void> => {
    setBusy('decline')
    setProblem(null)
    const result = await decisions.decline(designation.id, reason)
    setBusy(null)
    if (!result.ok) {
      refused(result.problem)
      return
    }
    setDone('declined')
    onChange(result.value)
  }

  const frame = (children: React.ReactNode): React.JSX.Element => (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        crumbs={[
          { label: organisation, href: `${AUTHORITY_ROUTE}${suffix}` },
          { label: copy.title },
        ]}
        title={copy.title}
      />
      {preview.sample ? <MockPreview showSelectors /> : null}
      {children}
    </div>
  )

  if (done === 'accepted') {
    return frame(
      <Panel>
        <div className="relative z-[4] flex flex-col gap-3">
          <Heading>{copy.acceptedMessage(organisation)}</Heading>
          <p className={bodyText}>{copy.acceptedNext}</p>
          <div>
            <Link href={`${AUTHORITY_ROUTE}${suffix}`}>
              <GradientButton type="button">{copy.continue}</GradientButton>
            </Link>
          </div>
        </div>
      </Panel>,
    )
  }

  // The organisation's own decline, now or when it is opened again.
  if (done === 'declined' || designation.declinedByAuthority) {
    return frame(
      <Panel>
        <div className="relative z-[4] flex flex-col gap-2">
          <Heading>{copy.declinedTitle}</Heading>
          <p className={bodyText}>{copy.declinedMessage}</p>
        </div>
      </Panel>,
    )
  }

  if (stage === 'AWAITING_APPROVAL' || stage === 'AWAITING_OWNERSHIP') {
    return frame(
      <Panel>
        <div className="relative z-[4] flex flex-col gap-2">
          <Heading>{copy.notReadyTitle}</Heading>
          <p className={bodyText}>
            {stage === 'AWAITING_OWNERSHIP'
              ? copy.notReadyOwnership(
                  designation.official?.name ?? designation.ownerName,
                  organisation,
                )
              : copy.notReadyMessage}
          </p>
        </div>
      </Panel>,
    )
  }

  if (stage === 'WITHDRAWN') {
    return frame(
      <Panel>
        <div className="relative z-[4] flex flex-col gap-2">
          <Heading>{copy.withdrawnTitle}</Heading>
          <p className={bodyText}>
            {copy.withdrawnMessage(designation.withdrawReason ?? '')}
          </p>
          <p className="text-bhutanndi-muted m-0 text-[13.5px]">
            {copy.contactNdi}
          </p>
        </div>
      </Panel>,
    )
  }

  const decided = stage !== 'AWAITING_AUTHORITY'
  // Kind N accepted by its invitation, so what is left is the grant.
  const acceptLabel = designation.acceptedBy ? copy.grant : copy.accept
  const provenance = provenanceItems(designation, 'authority').filter(
    (item) => item.label !== common.accepted,
  )

  return frame(
    <Panel>
      <div className="relative z-[4] flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className={kicker}>{copy.kicker}</p>
          <p className="text-bhutanndi-strong m-0 max-w-[70ch] text-[15px] leading-[1.65] font-medium">
            {copy.means(organisation, entityTypesText(designation.scope))}
          </p>
        </div>

        <DetailList
          items={[
            {
              label: common.youWouldConfirm,
              value: scopeText(designation.scope),
            },
            { label: common.legalBasis, value: designation.legalBasis },
            ...provenance,
          ]}
        />

        <div className="border-bhutanndi-grid flex flex-col gap-2 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-4 py-4">
          <p className={kicker}>{copy.accessKicker}</p>
          {/* Must survive review unchanged (UX-EW-02 §2.4). */}
          <p className={bodyText}>{copy.ndiAccess}</p>
        </div>

        {designation.kind === 'E' ? (
          <div className="border-bhutanndi-grid flex flex-col gap-2 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-4 py-4">
            <p className={kicker}>{copy.apiSecretKicker}</p>
            <p className={bodyText}>{copy.apiSecret}</p>
          </div>
        ) : null}

        <p className={bodyText}>{copy.notLive}</p>

        {problem ? (
          <AuthAlert
            variant="danger"
            message={problem}
            onDismiss={() => setProblem(null)}
          />
        ) : null}

        {decided ? (
          <p className={note}>
            {copy.alreadyDecided}{' '}
            <Link
              href={`${AUTHORITY_ROUTE}${suffix}`}
              className="ndi-plainlink underline"
            >
              {copy.continue}
            </Link>
          </p>
        ) : preview.sample &&
          designation.organisation.id !== preview.organisationId ? (
          // Sample data only: the platform doesn't find another
          // organisation's designation at all.
          <p className={note}>{copy.notYours}</p>
        ) : !viewer.isOwner ? (
          // Disabled with the reason, in place of the controls.
          <p className={note}>
            {designation.kind === 'E'
              ? copy.notOfficial
              : copy.notOwner(designation.ownerName)}
          </p>
        ) : !viewer.identityConfirmed ? (
          // A2: readable, with the decision replaced by the reason.
          <div role="status" className={`${note} flex flex-col gap-3`}>
            <p className="text-bhutanndi-strong m-0 font-medium">
              {copy.identityNeeded}
            </p>
            <p className="text-bhutanndi-muted m-0">{copy.identitySafety}</p>
            <GradientButton
              type="button"
              className="self-start"
              onClick={() =>
                hardNavigate(
                  confirmIdentityHref(
                    returnAfterConfirming(),
                    'decide-designation',
                  ),
                )
              }
            >
              {copy.confirmIdentity}
            </GradientButton>
          </div>
        ) : mode === 'declining' ? (
          <ReasonPanel
            title={copy.declineTitle}
            help={copy.declineHelp}
            submitLabel={copy.declineSubmit}
            cancelLabel={copy.cancel}
            busy={busy === 'decline'}
            onCancel={() => setMode('idle')}
            onSubmit={(reason) => void decline(reason)}
          />
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-bhutanndi-muted m-0 text-[13.5px]">
              {copy.decline}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Declining sits beside accepting, on equal footing. */}
              <GradientButton
                type="button"
                disabled={busy !== null}
                onClick={() => void accept()}
              >
                {busy === 'accept' ? copy.accepting : acceptLabel}
              </GradientButton>
              <HairlineButton
                type="button"
                disabled={busy !== null}
                onClick={() => setMode('declining')}
              >
                {copy.declineButton}
              </HairlineButton>
            </div>
          </div>
        )}

        <div>
          <HairlineButton
            type="button"
            onClick={() => window.print()}
            className="!h-10 !text-[13px]"
          >
            {copy.print}
          </HairlineButton>
        </div>
      </div>
    </Panel>,
  )
}

export function ProposalView({ id }: { id: string }): React.JSX.Element {
  const state = useAuthorityDesignation(id)
  const suffix = usePreviewSuffix()
  return (
    <DesignationGate state={state} backHref={`${AUTHORITY_ROUTE}${suffix}`}>
      {(designation) => (
        <ProposalBody designation={designation} onChange={state.set} />
      )}
    </DesignationGate>
  )
}
