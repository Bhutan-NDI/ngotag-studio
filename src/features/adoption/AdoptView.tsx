'use client'

import {
  AUTHORITY_ROUTE,
  formatAdoptionDate,
  reviewRoute,
  useAuthorityAccess,
} from './useAuthority'
import {
  type AdoptionProblem,
  type AdoptionVersion,
  classifyAdoptionFailure,
  readableEntityType,
  reloadsAfterAdoptFailure,
} from './adoptionContract'
import React, { useState } from 'react'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { LABEL_CLASS } from '@/components/bhutanndi/ui/formStyles'
import Loader from '@/components/Loader'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { adoptEntityType } from './adoptionApi'
import { adoptionCopy } from '@/config/copy/adoption'
import { useAdoptionDraft } from './ReviewRequestView'
import { useRouter } from 'next/navigation'

const copy = adoptionCopy.adopt

/** One of the three things adopted together, numbered as the prototype shows them. */
function Part({
  heading,
  children,
}: {
  heading: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <section className="border-bhutanndi-grid bg-bhutanndi-raised flex flex-col gap-1.5 rounded-[12px] border px-4 py-3">
      <h2 className={`${LABEL_CLASS} m-0`}>{heading}</h2>
      {children}
    </section>
  )
}

function AdoptScreen({
  entityType,
}: {
  entityType: string
}): React.JSX.Element {
  const { state, reload } = useAdoptionDraft(entityType)
  const { orgId, role } = useAuthorityAccess()
  const router = useRouter()
  const [adopting, setAdopting] = useState(false)
  const [problem, setProblem] = useState<AdoptionProblem | null>(null)
  const [adopted, setAdopted] = useState<AdoptionVersion | null>(null)

  if (role === 'ndi-admin') {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          crumbs={[{ label: adoptionCopy.console.crumb }]}
          title={copy.ndiAdminTitle}
        />
        <Panel>
          <EmptyState
            icon="shieldAlert"
            title={copy.ndiAdminTitle}
            message={copy.ndiAdmin}
          />
        </Panel>
      </div>
    )
  }

  const label =
    state.kind === 'ready'
      ? state.draft.entityTypeLabel
      : readableEntityType(entityType)

  const adopt = async (): Promise<void> => {
    if (state.kind !== 'ready') {
      return
    }
    setAdopting(true)
    setProblem(null)
    const result = await adoptEntityType(
      orgId,
      state.draft.entityType,
      state.draft.version,
    )
    setAdopting(false)
    if (result.ok) {
      setAdopted(result.value)
      return
    }
    const failure = classifyAdoptionFailure(result.failure, 'adopt')
    setProblem(failure)
    if (reloadsAfterAdoptFailure(failure)) {
      // Someone adopted it, or an objection now holds it: show what's there now.
      reload()
    }
  }

  const crumbs = [
    { label: adoptionCopy.console.crumb, href: AUTHORITY_ROUTE },
    { label: copy.title(label) },
  ]

  if (adopted) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader crumbs={crumbs} title={copy.successTitle(label)} />
        <Panel>
          <EmptyState
            icon="check"
            title={copy.successTitle(label)}
            message={copy.success(label, adopted.version)}
            action={
              <GradientButton onClick={() => router.push(AUTHORITY_ROUTE)}>
                {copy.goToConsole}
              </GradientButton>
            }
          />
        </Panel>
      </div>
    )
  }

  const who = problem ? adoptionCopy.whoResolves(problem) : null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader crumbs={crumbs} title={copy.title(label)} />

      {problem ? (
        <AuthAlert
          variant="danger"
          message={
            <>
              {problem === 'OFFLINE'
                ? copy.offline
                : adoptionCopy.problem(problem, label)}
              {who ? <> {who}</> : null}
            </>
          }
          onDismiss={() => setProblem(null)}
        />
      ) : null}

      {state.kind === 'loading' ? <Loader /> : null}

      {/* After E7 the draft is gone: the alert above says why, not "nothing to review". */}
      {state.kind === 'none' && !problem ? (
        <Panel>
          <EmptyState
            icon="fileText"
            title={adoptionCopy.review.emptyTitle}
            message={adoptionCopy.review.emptyMessage}
          />
        </Panel>
      ) : null}

      {state.kind === 'error' ? (
        <AuthAlert
          variant="danger"
          message={adoptionCopy.problem(state.problem, label)}
          onDismiss={() => router.push(AUTHORITY_ROUTE)}
        />
      ) : null}

      {state.kind === 'ready' ? (
        <Panel>
          <div className="flex flex-col gap-4">
            <p className="text-bhutanndi-body m-0 max-w-[68ch] text-[15px] leading-[1.6]">
              {copy.lead}
            </p>

            <Part heading={copy.credentialHeading}>
              <p className="text-bhutanndi-body m-0 text-[14px] leading-[1.6]">
                {state.draft.credentialContains.join(', ')}
              </p>
              {state.draft.schema ? (
                <p className="text-bhutanndi-muted m-0 text-[12.5px] leading-[1.55]">
                  <span className="font-bhutanndi-mono break-all">
                    {state.draft.schema.url}
                  </span>
                  {' · '}
                  {copy.publishedBy(
                    state.draft.schema.publishedByName,
                    formatAdoptionDate(state.draft.schema.publishedAt),
                  )}
                </p>
              ) : (
                <p className="text-bhutanndi-muted m-0 text-[13px]">
                  {adoptionCopy.problem('E2', label)}{' '}
                  {adoptionCopy.whoResolves('E2')}
                </p>
              )}
            </Part>

            <Part heading={copy.requestHeading}>
              <p className="text-bhutanndi-body m-0 text-[14px] leading-[1.6]">
                {state.draft.items.map((item) => item.label).join(', ')}
              </p>
              <p className="text-bhutanndi-muted m-0 text-[13px] leading-[1.55]">
                “{state.draft.purpose}”
              </p>
              <p className="text-bhutanndi-faint m-0 text-[12px]">
                {copy.requestVersion(state.draft.version)}
              </p>
            </Part>

            <Part heading={copy.accessHeading}>
              <p className="text-bhutanndi-body m-0 text-[14px] leading-[1.6]">
                {copy.access}
              </p>
            </Part>

            <div className="flex max-w-[68ch] flex-col gap-2">
              <p className="text-bhutanndi-strong m-0 text-[14.5px] leading-[1.6]">
                {copy.atomicity}
              </p>
              <p className="text-bhutanndi-body m-0 text-[13.5px] leading-[1.6]">
                {copy.consequence(label)}
              </p>
              <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.6]">
                {copy.changingLater}
              </p>
            </div>

            <div className="border-bhutanndi-grid flex flex-col gap-3 border-t pt-5">
              {role === 'owner' && !state.objection ? null : (
                <p className="text-bhutanndi-muted m-0 text-[13.5px]">
                  {state.objection
                    ? adoptionCopy.problem('OBJECTION_OPEN', label)
                    : copy.notOwner(adoptionCopy.console.ownerFallback)}
                </p>
              )}
              <div className="flex flex-wrap gap-3">
                {role === 'owner' && !state.objection ? (
                  <GradientButton
                    onClick={() => void adopt()}
                    disabled={adopting || !state.draft.schema}
                  >
                    {copy.adopt}
                  </GradientButton>
                ) : null}
                <HairlineButton
                  onClick={() => router.push(reviewRoute(entityType))}
                  disabled={adopting}
                >
                  {copy.back}
                </HairlineButton>
              </div>
            </div>
          </div>
        </Panel>
      ) : null}
    </div>
  )
}

/**
 * SCR-ADO-02 — the three records adopted together (FLOW-ORG-03 step 4):
 * what the credential contains, what people are asked, and NDI's permission
 * to ask in the authority's name. Only the authority's OWNER reaches the
 * button; an NDI admin sees why they can't (EW-FLOW5-SD/D7).
 */
export function AdoptView({
  entityType,
}: {
  entityType: string
}): React.JSX.Element {
  const { orgId } = useAuthorityAccess()
  // A new organisation starts the screen afresh: no result or error from the last one.
  return <AdoptScreen key={orgId} entityType={entityType} />
}
