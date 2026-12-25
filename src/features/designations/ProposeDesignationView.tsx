'use client'

import {
  type DesignationProblem,
  type ScopeOption,
  type ScopePair,
  entityTypeLabel,
  scopeLine,
  singularChoice,
} from './designationContract'
import {
  FIELD_BLOCK_CLASS,
  FIELD_CLASS,
  LABEL_CLASS,
} from '@/components/bhutanndi/ui/formStyles'
import React, { useCallback, useEffect, useState } from 'react'
import { Select, type SelectOption } from '@/components/bhutanndi/ui/Select'
import {
  listMyOrganisations,
  listPlatformDesignations,
  proposePlatformDesignation,
  readPlatformDesignation,
} from './platformDesignationApi'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { DESIGNATIONS_ROUTE } from './DesignationsListView'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { IdentityRequired } from '@/features/platformInvitations/IdentityRequired'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { designationCopy } from '@/config/copy/designations'
import { messageFor } from './DesignationParts'
import { proposeErrors } from './proposeValidation'
import { scopeOptionsFrom } from './scopeOptions'
import { usePlatformAccount } from '@/features/platformInvitations/usePlatformAccount'
import { useRouter } from 'next/navigation'

const copy = designationCopy.propose
const DRAFT_KEY = 'designation-draft'
/** The platform refuses a longer name or email. */
const MAX_OFFICIAL = 500

interface Draft {
  organisationId: string
  officialName: string
  officialEmail: string
  chosen: string[]
  legalBasis: string
  legalReference: string
}

const keyOf = (pair: ScopePair): string =>
  `${pair.entityType}|${pair.credentialType}`

/**
 * Without an answer the proposal may have been recorded, and proposing again
 * would make a second one. Any other refusal means nothing was.
 */
function failureText(problem: DesignationProblem): string {
  switch (problem) {
    case 'UNREACHABLE':
      return copy.uncertain
    case 'INVALID':
    case 'NOT_FOUND':
    case 'WRONG_STATE':
      return copy.failed
    default:
      return messageFor(problem, 'admin')
  }
}

const errorStyle = { color: 'var(--bhutanndi-text-danger)' }

/**
 * SCR-DSG-01 — Propose a designation against an organisation that already
 * exists (Kind E). Says up front that the scope can't be edited afterwards and
 * that a second administrator has to approve; an entity type another authority
 * already holds can't be chosen, and says why.
 */
export function ProposeDesignationView(): React.JSX.Element {
  const router = useRouter()
  const account = usePlatformAccount()
  // null until the platform has answered; it may also not answer.
  const [organisations, setOrganisations] = useState<SelectOption[] | null>(
    null,
  )
  const [organisationsFailed, setOrganisationsFailed] = useState(false)
  const [options, setOptions] = useState<ScopeOption[]>(() =>
    scopeOptionsFrom([]),
  )
  const [organisationId, setOrganisationId] = useState('')
  const [officialName, setOfficialName] = useState('')
  const [officialEmail, setOfficialEmail] = useState('')
  const [chosen, setChosen] = useState<string[]>([])
  const [legalBasis, setLegalBasis] = useState('')
  const [legalReference, setLegalReference] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [sent, setSent] = useState<string | null>(null)

  const loadOrganisations = useCallback((): void => {
    setOrganisationsFailed(false)
    void listMyOrganisations().then((result) => {
      if (result.ok) {
        setOrganisations(
          result.value.map((org) => ({ value: org.id, label: org.name })),
        )
      } else {
        setOrganisationsFailed(true)
      }
    })
  }, [])

  useEffect(() => {
    loadOrganisations()
    // Who already holds an entity type. Without an answer every one can be
    // chosen; the activation checks still stop a second authority (P6).
    void listPlatformDesignations(null, 'ACTIVE').then((result) => {
      if (result.ok) {
        setOptions(scopeOptionsFrom(result.value))
      }
    })
    // Pick up where a saved draft left off.
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY)
      if (raw) {
        const draft = JSON.parse(raw) as Draft
        setOrganisationId(draft.organisationId ?? '')
        setOfficialName(draft.officialName ?? '')
        setOfficialEmail(draft.officialEmail ?? '')
        setChosen(draft.chosen ?? [])
        setLegalBasis(draft.legalBasis ?? '')
        setLegalReference(draft.legalReference ?? '')
      }
    } catch {
      // A draft that can't be read is the same as none.
    }
    // "Propose again" after a declined handover (E14): start from the one
    // that ended. The official declined, so a new one has to be named.
    const from = new URLSearchParams(window.location.search).get('from')
    if (from) {
      void readPlatformDesignation(from, null).then((result) => {
        if (!result.ok) {
          return
        }
        const previous = result.value
        setOrganisationId(previous.organisation.id)
        setOfficialName('')
        setOfficialEmail('')
        setChosen(previous.scope.map(keyOf))
        setLegalBasis(previous.legalBasis)
        setLegalReference(previous.legalReference)
      })
    }
  }, [loadOrganisations])

  // A saved draft can name an organisation this account isn't offered.
  const organisation = organisations?.find(
    (org) => org.value === organisationId,
  )
  const organisationName = organisation?.label ?? ''
  const scope = options.filter(
    (option) => !option.heldBy && chosen.includes(keyOf(option)),
  )
  const needsIdentity =
    account?.isRootAccount !== true && account?.isIdentityConfirmed === false

  const toggle = (option: ScopeOption): void => {
    const key = keyOf(option)
    setChosen((list) => {
      if (list.includes(key)) {
        return list.filter((k) => k !== key)
      }
      return [...list, key]
    })
    setErrors((e) => ({ ...e, scope: '' }))
  }

  const validate = (): boolean => {
    const next = proposeErrors({
      organisationId: organisation?.value ?? '',
      officialName,
      officialEmail,
      scopeCount: scope.length,
      legalBasis,
      legalReference,
    })
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const saveDraft = (): void => {
    const draft: Draft = {
      organisationId,
      officialName,
      officialEmail,
      chosen,
      legalBasis,
      legalReference,
    }
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
      setSaved(true)
    } catch {
      // Storage is blocked: the draft can't be kept, so don't say it was.
    }
  }

  const submit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault()
    setFailed(null)
    setSaved(false)
    if (!validate()) {
      return
    }
    setBusy(true)
    const result = await proposePlatformDesignation({
      organisationId,
      official: { name: officialName.trim(), email: officialEmail.trim() },
      scope: scope.map(({ entityType, credentialType }) => ({
        entityType,
        credentialType,
      })),
      legalBasis: legalBasis.trim(),
      legalReference: legalReference.trim(),
    })
    setBusy(false)
    // What was entered is kept (SC 3.3.7).
    if (!result.ok) {
      setFailed(failureText(result.problem))
      return
    }
    // Storage may be blocked. The proposal is already sent, so this must not
    // throw, or a retry would propose it a second time.
    try {
      window.localStorage.removeItem(DRAFT_KEY)
    } catch {
      // Nothing was kept, so nothing needs clearing.
    }
    setSent(organisationName)
  }

  const fieldError = (name: string): React.JSX.Element | null => {
    if (!errors[name]) {
      return null
    }
    return (
      <span role="alert" className="text-[12.5px]" style={errorStyle}>
        {errors[name]}
      </span>
    )
  }

  const crumbs = [
    { label: designationCopy.list.group },
    { label: designationCopy.list.crumb, href: DESIGNATIONS_ROUTE },
    { label: copy.crumb },
  ]

  if (sent) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <PageHeader crumbs={crumbs} title={copy.title} />
        <Panel>
          <div className="relative z-[4] flex flex-col gap-3">
            <p className="text-bhutanndi-strong m-0 text-[15px] font-semibold">
              {copy.sentTitle}
            </p>
            <p className="text-bhutanndi-body m-0 max-w-[60ch] text-[14px] leading-[1.6]">
              {copy.sentMessage(sent)}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <GradientButton
                type="button"
                onClick={() => router.push(DESIGNATIONS_ROUTE)}
              >
                {copy.goToList}
              </GradientButton>
            </div>
          </div>
        </Panel>
      </div>
    )
  }

  const summary = scope.length
    ? copy.summary(
        organisationName || 'The organisation',
        singularChoice(scope),
      )
    : copy.summaryEmpty(organisationName || 'the organisation')

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader crumbs={crumbs} title={copy.title} />
      <Panel>
        <form
          onSubmit={(e) => void submit(e)}
          noValidate
          className="relative z-[4] flex max-w-[44rem] flex-col gap-5"
        >
          {failed ? (
            <AuthAlert
              variant="danger"
              message={failed}
              onDismiss={() => setFailed(null)}
            />
          ) : null}
          {saved ? (
            <AuthAlert
              variant="success"
              message={copy.draftSaved}
              onDismiss={() => setSaved(false)}
            />
          ) : null}

          <div className={FIELD_BLOCK_CLASS}>
            <span className={LABEL_CLASS}>{copy.organisationLabel}</span>
            <Select
              label={copy.organisationLabel}
              value={organisation?.value ?? ''}
              options={organisations ?? []}
              placeholder={copy.organisationPlaceholder}
              onChange={(value) => {
                // The official was agreed with the organisation first chosen;
                // switching to another one means naming its official instead.
                if (organisationId && value !== organisationId) {
                  setOfficialName('')
                  setOfficialEmail('')
                }
                setOrganisationId(value)
                setErrors((e) => ({ ...e, organisation: '' }))
              }}
              className="w-full"
            />
            <span className="text-bhutanndi-faint text-[12.5px]">
              {copy.organisationHelp} {copy.organisationOnlyYours}
            </span>
            {organisationsFailed ? (
              <span className="flex flex-wrap items-center gap-2 text-[12.5px]">
                <span role="alert" style={errorStyle}>
                  {copy.organisationsFailed}
                </span>
                <button
                  type="button"
                  onClick={loadOrganisations}
                  className="ndi-plainlink cursor-pointer underline"
                >
                  {designationCopy.common.retry}
                </button>
              </span>
            ) : organisations === null || organisations.length === 0 ? (
              <span className="text-bhutanndi-muted text-[12.5px]">
                {organisations === null
                  ? copy.organisationsLoading
                  : copy.organisationsNone}
              </span>
            ) : null}
            {fieldError('organisation')}
          </div>

          <fieldset className={`${FIELD_BLOCK_CLASS} m-0 border-0 p-0`}>
            <legend className={`${LABEL_CLASS} mb-2 p-0`}>
              {copy.officialLabel}
            </legend>
            <span className="text-bhutanndi-faint mb-2 block text-[12.5px] leading-[1.55]">
              {copy.officialHelp(organisationName || 'the organisation')}
            </span>
            <div className="grid gap-3 min-[561px]:grid-cols-2">
              <div className={FIELD_BLOCK_CLASS}>
                <label
                  className={LABEL_CLASS}
                  htmlFor="designation-official-name"
                >
                  {copy.officialNameLabel}
                </label>
                <input
                  id="designation-official-name"
                  type="text"
                  autoComplete="off"
                  maxLength={MAX_OFFICIAL}
                  value={officialName}
                  onChange={(e) => {
                    setOfficialName(e.target.value)
                    setErrors((er) => ({ ...er, officialName: '' }))
                  }}
                  aria-invalid={Boolean(errors.officialName)}
                  className={`${FIELD_CLASS} h-11`}
                />
                {fieldError('officialName')}
              </div>
              <div className={FIELD_BLOCK_CLASS}>
                <label
                  className={LABEL_CLASS}
                  htmlFor="designation-official-email"
                >
                  {copy.officialEmailLabel}
                </label>
                <input
                  id="designation-official-email"
                  type="email"
                  autoComplete="off"
                  maxLength={MAX_OFFICIAL}
                  value={officialEmail}
                  onChange={(e) => {
                    setOfficialEmail(e.target.value)
                    setErrors((er) => ({ ...er, officialEmail: '' }))
                  }}
                  aria-invalid={Boolean(errors.officialEmail)}
                  className={`${FIELD_CLASS} h-11`}
                />
                {fieldError('officialEmail')}
              </div>
            </div>
          </fieldset>

          <fieldset className={`${FIELD_BLOCK_CLASS} m-0 border-0 p-0`}>
            <legend className={`${LABEL_CLASS} mb-2 p-0`}>
              {copy.scopeLabel}
            </legend>
            <div className="flex flex-col gap-2">
              {options.map((option) => {
                const held = Boolean(option.heldBy)
                const id = `scope-${keyOf(option).replace(/\W+/g, '-')}`
                return (
                  <div key={keyOf(option)} className="flex flex-col gap-1">
                    <label
                      htmlFor={id}
                      className={`border-bhutanndi-grid flex items-center gap-3 rounded-[10px] border px-3.5 py-3 text-[14px] ${
                        held
                          ? 'cursor-not-allowed opacity-60'
                          : 'cursor-pointer'
                      }`}
                    >
                      <input
                        id={id}
                        type="checkbox"
                        checked={chosen.includes(keyOf(option))}
                        disabled={held}
                        onChange={() => toggle(option)}
                        className="size-4 cursor-pointer accent-[var(--bhutanndi-accent,#34d399)]"
                      />
                      <span className="text-bhutanndi-strong font-medium">
                        {scopeLine(option)}
                      </span>
                    </label>
                    {option.heldBy ? (
                      <span className="text-bhutanndi-faint pl-1 text-[12.5px]">
                        {copy.heldBy(
                          option.heldBy,
                          entityTypeLabel(option.entityType).toLowerCase(),
                        )}
                      </span>
                    ) : null}
                  </div>
                )
              })}
            </div>
            {fieldError('scope')}
          </fieldset>

          <div className={FIELD_BLOCK_CLASS}>
            <label className={LABEL_CLASS} htmlFor="designation-basis">
              {copy.legalBasisLabel}
            </label>
            <textarea
              id="designation-basis"
              rows={2}
              value={legalBasis}
              placeholder={copy.legalBasisPlaceholder}
              onChange={(e) => {
                setLegalBasis(e.target.value)
                setErrors((er) => ({ ...er, legalBasis: '' }))
              }}
              className={`${FIELD_CLASS} min-h-[72px] py-3`}
            />
            {fieldError('legalBasis')}
          </div>

          <div className={FIELD_BLOCK_CLASS}>
            <label className={LABEL_CLASS} htmlFor="designation-reference">
              {copy.legalReferenceLabel}
            </label>
            <input
              id="designation-reference"
              type="text"
              value={legalReference}
              placeholder={copy.legalReferencePlaceholder}
              onChange={(e) => setLegalReference(e.target.value)}
              className={`${FIELD_CLASS} h-11`}
            />
          </div>

          <div className="border-bhutanndi-grid flex flex-col gap-2 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-4 py-4 text-[13.5px] leading-[1.6]">
            <p className="text-bhutanndi-strong m-0 font-semibold">{summary}</p>
            <p className="text-bhutanndi-body m-0">{copy.immutable}</p>
            <p className="text-bhutanndi-body m-0">{copy.secondApproval}</p>
          </div>

          {needsIdentity ? <IdentityRequired action="designate" /> : null}

          <div className="flex flex-wrap items-center gap-2.5">
            <GradientButton type="submit" disabled={busy || needsIdentity}>
              {busy ? copy.submitting : copy.submit}
            </GradientButton>
            <HairlineButton type="button" disabled={busy} onClick={saveDraft}>
              {copy.saveDraft}
            </HairlineButton>
            <HairlineButton
              type="button"
              disabled={busy}
              onClick={() => router.push(DESIGNATIONS_ROUTE)}
            >
              {copy.cancel}
            </HairlineButton>
          </div>
        </form>
      </Panel>
    </div>
  )
}
