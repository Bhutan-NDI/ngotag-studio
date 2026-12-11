'use client'

import {
  AUTHORITY_ROUTE,
  adoptRoute,
  formatAdoptionDate,
  useAuthorityAccess,
} from './useAuthority'
import {
  type AdoptionDraft,
  type AdoptionProblem,
  type Objection,
  classifyAdoptionFailure,
  createLatestRequest,
  readableEntityType,
} from './adoptionContract'
import {
  FIELD_BLOCK_CLASS,
  FIELD_CLASS,
  LABEL_CLASS,
} from '@/components/bhutanndi/ui/formStyles'
import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import {
  raiseObjection,
  readAdoptionDraft,
  withdrawObjection,
} from './adoptionApi'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import Loader from '@/components/Loader'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { adoptionCopy } from '@/config/copy/adoption'
import { useAppSelector } from '@/lib/hooks'
import { useRouter } from 'next/navigation'

const copy = adoptionCopy.review

type DraftState =
  | { kind: 'loading' }
  | { kind: 'ready'; draft: AdoptionDraft; objection: Objection | null }
  | { kind: 'none' }
  | { kind: 'error'; problem: AdoptionProblem }

/**
 * Read one entity type's draft, and any objection on it. Switching
 * organisation (or entity type) goes back to loading at once, and an answer
 * for an earlier read is dropped.
 */
export function useAdoptionDraft(entityType: string): {
  state: DraftState
  setObjection: (objection: Objection | null) => void
  reload: () => void
} {
  const token = useAppSelector((s) => s.auth.token)
  const { orgId } = useAuthorityAccess()
  const [state, setState] = useState<DraftState>({ kind: 'loading' })
  const latest = useRef(createLatestRequest()).current

  useEffect(() => {
    latest.invalidate()
    setState({ kind: 'loading' })
  }, [orgId, entityType, latest])

  const load = useCallback(async (): Promise<void> => {
    const request = latest.begin()
    const result = await readAdoptionDraft(orgId, entityType)
    if (!latest.isCurrent(request)) {
      return
    }
    if (result.ok) {
      setState({ kind: 'ready', ...result.value })
      return
    }
    const problem = classifyAdoptionFailure(result.failure)
    setState(
      problem === 'NOT_FOUND' ? { kind: 'none' } : { kind: 'error', problem },
    )
  }, [orgId, entityType, latest])

  useEffect(() => {
    if (token && orgId) {
      void load()
    }
  }, [token, orgId, load])

  const setObjection = (objection: Objection | null): void =>
    setState((s) => (s.kind === 'ready' ? { ...s, objection } : s))

  return { state, setObjection, reload: () => void load() }
}

/** What the citizen is asked, as their wallet will show it. */
export function RequestSummary({
  draft,
}: {
  draft: AdoptionDraft
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <span className={LABEL_CLASS}>{copy.purposeLabel}</span>
        <p className="text-bhutanndi-strong m-0 text-[15px] leading-[1.6]">
          {draft.purpose}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="font-display text-bhutanndi-strong m-0 text-[16px] font-semibold">
          {copy.itemsHeading}
        </h2>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {draft.items.map((item) => (
            <li
              key={item.label}
              className="border-bhutanndi-subtle flex flex-col gap-1 border-t pt-3 first:border-t-0 first:pt-0"
            >
              <span className="text-bhutanndi-body text-[14px] font-medium">
                {item.label}
              </span>
              <span className="text-bhutanndi-muted text-[13px] leading-[1.55]">
                <span className="sr-only">{copy.whyLabel}: </span>
                {item.why}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="font-display text-bhutanndi-strong m-0 text-[16px] font-semibold">
          {copy.containsHeading}
        </h2>
        <ul className="text-bhutanndi-body m-0 flex list-disc flex-col gap-1 pl-5 text-[14px] leading-[1.6]">
          {draft.credentialContains.map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** A5 — the officer's objection, sent to NDI with a note. */
function ObjectionForm({
  entityType,
  entityTypeLabel,
  onSent,
  onCancel,
}: {
  entityType: string
  entityTypeLabel: string
  onSent: (objection: Objection) => void
  onCancel: () => void
}): React.JSX.Element {
  const { orgId } = useAuthorityAccess()
  const [scope, setScope] = useState<'type' | 'general'>('type')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const noteId = useId()
  const errorId = useId()

  const submit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault()
    if (!note.trim()) {
      setError(copy.objectionNoteRequired)
      return
    }
    setSending(true)
    setError(null)
    const result = await raiseObjection(
      orgId,
      scope === 'type' ? entityType : null,
      note.trim(),
    )
    setSending(false)
    if (result.ok) {
      onSent(result.value)
      return
    }
    setError(
      adoptionCopy.problem(
        classifyAdoptionFailure(result.failure),
        entityTypeLabel,
      ),
    )
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className={`${LABEL_CLASS} mb-2`}>
          {copy.objectionScopeLabel}
        </legend>
        {(
          [
            ['type', copy.objectionThisType(entityTypeLabel)],
            ['general', copy.objectionGeneral],
          ] as const
        ).map(([value, label]) => (
          <label
            key={value}
            className="text-bhutanndi-body flex items-center gap-2.5 text-[14px]"
          >
            <input
              type="radio"
              name="objection-scope"
              value={value}
              checked={scope === value}
              onChange={() => setScope(value)}
            />
            {label}
          </label>
        ))}
      </fieldset>

      <div className={FIELD_BLOCK_CLASS}>
        <label htmlFor={noteId} className={LABEL_CLASS}>
          {copy.objectionNoteLabel}
        </label>
        <textarea
          id={noteId}
          className={`${FIELD_CLASS} min-h-[112px] py-3`}
          placeholder={copy.objectionNotePlaceholder}
          value={note}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={(e) => setNote(e.target.value)}
        />
        {error ? (
          <p
            id={errorId}
            role="alert"
            className="m-0 text-[13px]"
            style={{ color: 'var(--bhutanndi-text-danger)' }}
          >
            {error}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-3">
        <GradientButton type="submit" disabled={sending}>
          {copy.sendObjection}
        </GradientButton>
        <HairlineButton onClick={onCancel} disabled={sending}>
          {copy.cancel}
        </HairlineButton>
      </div>
    </form>
  )
}

function ReviewScreen({
  entityType,
}: {
  entityType: string
}): React.JSX.Element {
  const { state, setObjection } = useAdoptionDraft(entityType)
  const { orgId, role } = useAuthorityAccess()
  const router = useRouter()
  const [objecting, setObjecting] = useState(false)
  const [notice, setNotice] = useState<{
    tone: 'success' | 'danger'
    text: string
  } | null>(null)
  const [busy, setBusy] = useState(false)
  const owner = role === 'owner'

  const label =
    state.kind === 'ready'
      ? state.draft.entityTypeLabel
      : readableEntityType(entityType)

  const withdraw = async (objection: Objection): Promise<void> => {
    setBusy(true)
    const result = await withdrawObjection(orgId, objection.id)
    setBusy(false)
    if (result.ok) {
      setObjection(null)
      setNotice({ tone: 'success', text: copy.objectionWithdrawn })
      return
    }
    setNotice({
      tone: 'danger',
      text: adoptionCopy.problem(
        classifyAdoptionFailure(result.failure),
        label,
      ),
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={[
          { label: adoptionCopy.console.title, href: AUTHORITY_ROUTE },
          { label: copy.title },
        ]}
        title={copy.title}
        actions={
          state.kind === 'ready' ? (
            <HairlineButton onClick={() => window.print()}>
              {copy.print}
            </HairlineButton>
          ) : null
        }
      />

      {notice ? (
        <AuthAlert
          variant={notice.tone}
          message={notice.text}
          onDismiss={() => setNotice(null)}
        />
      ) : null}

      {state.kind === 'loading' ? <Loader /> : null}

      {state.kind === 'none' ? (
        <Panel>
          <EmptyState
            icon="fileText"
            title={copy.emptyTitle}
            message={copy.emptyMessage}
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
        <>
          <p className="text-bhutanndi-body m-0 max-w-[68ch] text-[15px] leading-[1.6]">
            {copy.framing(state.draft.entityTypeLabel)}
          </p>

          <Panel>
            <RequestSummary draft={state.draft} />
          </Panel>

          <div className="text-bhutanndi-muted flex max-w-[68ch] flex-col gap-2 text-[13.5px] leading-[1.6]">
            <p className="m-0">{copy.minimality}</p>
            <p className="m-0">{copy.authorship}</p>
            <p className="m-0">
              {copy.provenance(
                state.draft.agreementReference,
                state.draft.draftedBy,
              )}
            </p>
          </div>

          {state.objection ? (
            <Panel>
              <div className="flex flex-col gap-3">
                <p className="text-bhutanndi-strong m-0 text-[14.5px] leading-[1.6]">
                  {copy.objectionOpen(state.draft.entityTypeLabel)}
                </p>
                <p className="text-bhutanndi-muted m-0 text-[13px]">
                  {copy.objectionDetail(
                    state.objection.raisedByName,
                    formatAdoptionDate(state.objection.raisedAt),
                  )}
                </p>
                <blockquote className="text-bhutanndi-body border-bhutanndi-grid m-0 border-l-2 pl-3 text-[14px] leading-[1.6]">
                  {state.objection.note}
                </blockquote>
                {owner ? (
                  <HairlineButton
                    className="self-start"
                    disabled={busy}
                    onClick={() => {
                      if (state.objection) {
                        void withdraw(state.objection)
                      }
                    }}
                  >
                    {copy.withdrawObjection}
                  </HairlineButton>
                ) : null}
              </div>
            </Panel>
          ) : null}

          {!owner ? (
            <p className="text-bhutanndi-muted m-0 text-[13.5px]">
              {copy.readOnly}
            </p>
          ) : null}

          {owner && !state.objection && objecting ? (
            <Panel>
              <ObjectionForm
                entityType={state.draft.entityType}
                entityTypeLabel={state.draft.entityTypeLabel}
                onCancel={() => setObjecting(false)}
                onSent={(objection) => {
                  setObjecting(false)
                  setObjection(objection)
                }}
              />
            </Panel>
          ) : null}

          {owner && !state.objection && !objecting ? (
            <div className="flex flex-wrap gap-3">
              <GradientButton
                onClick={() => router.push(adoptRoute(state.draft.entityType))}
              >
                {copy.continue}
              </GradientButton>
              <HairlineButton onClick={() => setObjecting(true)}>
                {copy.object}
              </HairlineButton>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  )
}

/**
 * SCR-ADO-01 — what a person will be asked, before the officer adopts it.
 * Continuing goes to SCR-ADO-02; objecting sends the draft back to NDI and
 * holds adoption (A5) until NDI revises it or the officer withdraws.
 */
export function ReviewRequestView({
  entityType,
}: {
  entityType: string
}): React.JSX.Element {
  const { orgId } = useAuthorityAccess()
  // A new organisation starts the screen afresh: no open form or notice from the last one.
  return <ReviewScreen key={orgId} entityType={entityType} />
}
