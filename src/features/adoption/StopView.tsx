'use client'

import {
  AUTHORITY_ROUTE,
  reviewRoute,
  useAuthorityAccess,
  useAuthorityConsole,
} from './useAuthority'
import {
  type AuthorityConsole,
  type StopChoice,
  choiceAvailability,
  classifyAdoptionFailure,
  liveEntityTypes,
  needsEntityType,
  nextEnabledIndex,
} from './adoptionContract'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  FIELD_BLOCK_CLASS,
  FIELD_CLASS,
  LABEL_CLASS,
} from '@/components/bhutanndi/ui/formStyles'
import {
  NOTHING_UNVERIFIED,
  adoptionCopy,
  stopConfirmation,
  stopDone,
  stopOutcome,
} from '@/config/copy/adoption'
import React, { useId, useRef, useState } from 'react'
import { pauseNdiAccess, stopEntityType } from './adoptionApi'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import Loader from '@/components/Loader'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { useRouter } from 'next/navigation'

const copy = adoptionCopy.stop

/** Option A is first: it is the one most often wanted (UC-12). */
const CHOICES: StopChoice[] = [
  'PAUSE_NDI',
  'STOP_ENTITY_TYPE',
  'CHANGE_REQUEST',
]

function titleOf(choice: StopChoice): string {
  return choice === 'PAUSE_NDI'
    ? copy.pauseTitle
    : choice === 'STOP_ENTITY_TYPE'
      ? copy.stopTitle
      : copy.changeTitle
}

function bodyOf(choice: StopChoice, entityType: string | null): string {
  return choice === 'PAUSE_NDI'
    ? copy.pauseBody
    : choice === 'STOP_ENTITY_TYPE'
      ? copy.stopBody(entityType)
      : copy.changeBody(entityType)
}

interface Done {
  choice: StopChoice
  entityType: string
  entityTypeLabel: string
}

const ARROWS: Record<string, 1 | -1> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
}

/** What stops, what carries on, and how to undo it. */
function OutcomeList({
  outcome,
}: {
  outcome: ReturnType<typeof stopOutcome>
}): React.JSX.Element {
  return (
    <dl className="m-0 grid gap-x-4 gap-y-1 text-[13px] leading-[1.55] min-[641px]:grid-cols-[max-content_1fr]">
      <dt className="text-bhutanndi-faint">{copy.whatStops}</dt>
      <dd className="text-bhutanndi-body m-0">{outcome.stops}</dd>
      <dt className="text-bhutanndi-faint">{copy.whatContinues}</dt>
      <dd className="text-bhutanndi-body m-0">{outcome.continues}</dd>
      <dt className="text-bhutanndi-faint">{copy.howToUndo}</dt>
      <dd className="text-bhutanndi-body m-0">{outcome.undo}</dd>
    </dl>
  )
}

/**
 * One option card: what it stops, what carries on, and how to undo it.
 * The group has one Tab stop (`tabbable`); arrow keys move between the
 * options that can be chosen (`onArrow`). A read-only card can't be chosen
 * by pointer or keyboard.
 */
function OptionCard({
  choice,
  console: data,
  entityTypeLabel,
  checked,
  readOnly,
  tabbable,
  cardRef,
  onSelect,
  onArrow,
}: {
  choice: StopChoice
  console: AuthorityConsole
  entityTypeLabel: string | null
  checked: boolean
  readOnly: boolean
  tabbable: boolean
  cardRef: (element: HTMLDivElement | null) => void
  onSelect: () => void
  onArrow: (direction: 1 | -1) => void
}): React.JSX.Element {
  const availability = choiceAvailability(choice, data)
  const unavailable = availability !== 'available'
  const disabled = unavailable || readOnly
  const outcome = stopOutcome(choice, entityTypeLabel)
  const titleId = useId()
  const bodyId = useId()

  return (
    <div
      ref={cardRef}
      role="radio"
      aria-checked={checked}
      aria-disabled={disabled}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      tabIndex={tabbable ? 0 : -1}
      onClick={() => (disabled ? undefined : onSelect())}
      onKeyDown={(e) => {
        if (disabled) {
          return
        }
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          onSelect()
          return
        }
        const direction = ARROWS[e.key]
        if (direction) {
          e.preventDefault()
          onArrow(direction)
        }
      }}
      data-bhutanndi-panel="1"
      className={`border-bhutanndi-grid relative flex flex-col gap-3 rounded-[12px] border p-4 outline-offset-2 min-[641px]:px-5 ${
        unavailable
          ? 'cursor-not-allowed opacity-60'
          : readOnly
            ? ''
            : 'ndi-lift cursor-pointer'
      }`}
      style={
        checked
          ? {
              borderColor: 'var(--bhutanndi-accent)',
              background: 'var(--bhutanndi-mint-08)',
            }
          : undefined
      }
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="border-bhutanndi-grid mt-1 inline-flex h-4 w-4 flex-none items-center justify-center rounded-full border"
        >
          {checked ? (
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: 'var(--bhutanndi-accent)' }}
            />
          ) : null}
        </span>
        <div className="flex min-w-0 flex-col gap-2">
          <h2
            id={titleId}
            className="font-display text-bhutanndi-strong m-0 text-[15px] font-semibold"
          >
            {titleOf(choice)}
          </h2>
          <div id={bodyId} className="flex flex-col gap-2">
            <p className="text-bhutanndi-body m-0 text-[13.5px] leading-[1.6]">
              {bodyOf(choice, entityTypeLabel)}
            </p>
            {unavailable ? (
              <p className="text-bhutanndi-muted m-0 text-[13px] leading-[1.55]">
                {availability === 'ndi-already-paused'
                  ? copy.ndiAlreadyPaused
                  : copy.noneLive}
              </p>
            ) : checked ? (
              <OutcomeList outcome={outcome} />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

function StopScreen({
  initialChoice,
}: {
  initialChoice: StopChoice | null
}): React.JSX.Element {
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const { state, reload } = useAuthorityConsole()
  const { orgId, role } = useAuthorityAccess()
  const router = useRouter()
  const [picked, setPicked] = useState<StopChoice | null>(initialChoice)
  const [entityType, setEntityType] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [working, setWorking] = useState(false)
  const [done, setDone] = useState<Done | null>(null)
  const selectId = useId()

  const crumbs = [
    { label: adoptionCopy.console.crumb, href: AUTHORITY_ROUTE },
    { label: copy.title },
  ]

  if (done) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader crumbs={crumbs} title={copy.successTitle} />
        <Panel>
          <EmptyState
            icon="check"
            title={copy.successTitle}
            message={stopDone(done.choice, done.entityTypeLabel)}
            action={
              done.choice === 'CHANGE_REQUEST' ? (
                <GradientButton
                  onClick={() => router.push(reviewRoute(done.entityType))}
                >
                  {copy.adoptNewVersion}
                </GradientButton>
              ) : (
                <GradientButton onClick={() => router.push(AUTHORITY_ROUTE)}>
                  {copy.goToConsole}
                </GradientButton>
              )
            }
          />
        </Panel>
        <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.6]">
          {NOTHING_UNVERIFIED}
        </p>
      </div>
    )
  }

  const data =
    state.kind === 'ready'
      ? state.console
      : state.kind === 'error'
        ? state.console
        : null
  const live = data ? liveEntityTypes(data) : []
  const selected = live.find((t) => t.entityType === entityType) ?? null
  const chosenLabel = selected?.entityTypeLabel ?? null
  const label = chosenLabel ?? copy.anEntityType
  const owner = role === 'owner'

  // One Tab stop for the options: the chosen one, else the first that can be chosen.
  const enabled = CHOICES.map(
    (c) =>
      owner && data !== null && choiceAvailability(c, data) === 'available',
  )
  // A choice that can't be made now (NDI already paused, not the owner) isn't shown as chosen.
  const choice = picked && enabled[CHOICES.indexOf(picked)] ? picked : null
  const chosen = choice ? CHOICES.indexOf(choice) : -1
  const tabStop =
    chosen >= 0 && enabled[chosen] ? chosen : enabled.indexOf(true)
  const select = (index: number): void => {
    if (!enabled[index]) {
      return
    }
    setPicked(CHOICES[index])
    setError(null)
  }

  const proceed = (): void => {
    if (!choice) {
      setError(copy.chooseFirst)
      return
    }
    if (needsEntityType(choice) && !selected) {
      setError(copy.chooseEntityType)
      return
    }
    setError(null)
    setConfirming(true)
  }

  const confirm = async (): Promise<void> => {
    if (!choice) {
      return
    }
    setWorking(true)
    const result =
      choice === 'PAUSE_NDI'
        ? await pauseNdiAccess(orgId)
        : await stopEntityType(orgId, entityType, choice === 'CHANGE_REQUEST')
    setWorking(false)
    setConfirming(false)
    if (result.ok) {
      setDone({ choice, entityType, entityTypeLabel: label })
      return
    }
    const problem = classifyAdoptionFailure(result.failure)
    setError(
      problem === 'OFFLINE' || problem === 'UNKNOWN'
        ? copy.failed
        : adoptionCopy.problem(problem, label),
    )
    reload()
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader crumbs={crumbs} title={copy.heading} />

      {state.kind === 'loading' ? <Loader /> : null}

      {state.kind === 'unavailable' ? (
        <Panel>
          <EmptyState
            icon="building"
            title={adoptionCopy.console.unavailableTitle}
            message={adoptionCopy.console.unavailableMessage}
          />
        </Panel>
      ) : null}

      {state.kind === 'error' && !data ? (
        <AuthAlert
          variant="danger"
          message={adoptionCopy.problem(state.problem, copy.anEntityType)}
          onDismiss={reload}
        />
      ) : null}

      {data ? (
        <>
          <p className="border-bhutanndi-grid bg-bhutanndi-raised text-bhutanndi-body m-0 flex items-start gap-2.5 rounded-[12px] border px-4 py-3 text-[14px] leading-[1.6]">
            <Icon
              name="info"
              size={15}
              strokeWidth={2}
              className="text-bhutanndi-muted mt-1 flex-none"
            />
            {NOTHING_UNVERIFIED}
          </p>

          {!owner ? (
            <p className="text-bhutanndi-muted m-0 text-[13.5px]">
              {copy.notOwner(adoptionCopy.console.ownerFallback)}
            </p>
          ) : null}

          {error ? (
            <AuthAlert
              variant="danger"
              message={error}
              onDismiss={() => setError(null)}
            />
          ) : null}

          <Panel>
            <div className="flex flex-col gap-4">
              <div
                role="radiogroup"
                aria-label={copy.heading}
                aria-disabled={!owner}
                className={`grid gap-3 ${owner ? '' : 'pointer-events-none'}`}
              >
                {CHOICES.map((c, index) => (
                  <OptionCard
                    key={c}
                    choice={c}
                    console={data}
                    entityTypeLabel={needsEntityType(c) ? chosenLabel : null}
                    checked={choice === c}
                    readOnly={!owner}
                    tabbable={index === tabStop}
                    cardRef={(element) => {
                      cardRefs.current[index] = element
                    }}
                    onSelect={() => select(index)}
                    onArrow={(direction) => {
                      const next = nextEnabledIndex(index, direction, enabled)
                      select(next)
                      cardRefs.current[next]?.focus()
                    }}
                  />
                ))}
              </div>

              {owner && choice && needsEntityType(choice) ? (
                <div className={`${FIELD_BLOCK_CLASS} max-w-[420px]`}>
                  <label htmlFor={selectId} className={LABEL_CLASS}>
                    {copy.whichEntityType}
                  </label>
                  <select
                    id={selectId}
                    className={`${FIELD_CLASS} h-12 capitalize`}
                    value={entityType}
                    onChange={(e) => {
                      setEntityType(e.target.value)
                      setError(null)
                    }}
                  >
                    <option value="">—</option>
                    {live.map((t) => (
                      <option key={t.entityType} value={t.entityType}>
                        {t.entityTypeLabel}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {owner ? (
                <div className="border-bhutanndi-grid flex flex-wrap gap-3 border-t pt-5">
                  <GradientButton onClick={proceed}>
                    {copy.continue}
                  </GradientButton>
                  <HairlineButton onClick={() => router.push(AUTHORITY_ROUTE)}>
                    {copy.cancel}
                  </HairlineButton>
                </div>
              ) : null}
            </div>
          </Panel>
        </>
      ) : null}

      <Dialog
        open={confirming}
        onOpenChange={(open) => (working ? undefined : setConfirming(open))}
      >
        {/* Above the Studio top bar (z-60) and sidebar (z-55), as InvitationSentDialog. */}
        <DialogContent className="z-[70] max-w-lg" overlayClassName="z-[70]">
          <DialogHeader>
            <DialogTitle>
              {choice ? copy.confirmTitle(choice, label) : null}
            </DialogTitle>
            <DialogDescription>
              {choice ? stopConfirmation(choice, label) : null}
            </DialogDescription>
          </DialogHeader>
          {choice ? (
            <div className="border-bhutanndi-grid rounded-[12px] border px-4 py-3">
              <OutcomeList outcome={stopOutcome(choice, chosenLabel)} />
            </div>
          ) : null}
          <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.6]">
            {NOTHING_UNVERIFIED}
          </p>
          <DialogFooter className="flex flex-wrap gap-3">
            <HairlineButton
              onClick={() => setConfirming(false)}
              disabled={working}
            >
              {copy.confirmBack}
            </HairlineButton>
            <GradientButton onClick={() => void confirm()} disabled={working}>
              {copy.confirmAction}
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/**
 * SCR-ADO-04 — "Stop something". Opens with nothing selected (UC-12): the
 * officer picks what to stop, sees what stops and what carries on, and
 * confirms with the consequence restated. Option C stops the entity type
 * and sends the officer to review the next version (EW-FLOW5-SD/D19).
 */
export function StopView({
  initialChoice = null,
}: {
  initialChoice?: StopChoice | null
}): React.JSX.Element {
  const { orgId } = useAuthorityAccess()
  // A new organisation starts the screen afresh: no choice carried over from the last one.
  return <StopScreen key={orgId} initialChoice={initialChoice} />
}
