'use client'

import {
  type CreateInvitationResult,
  type InvitationKind,
  type InvitationProblem,
  type InvitationPurpose,
  classifyInvitationFailure,
} from './invitationContract'
import {
  FIELD_BLOCK_CLASS,
  FIELD_CLASS,
  LABEL_CLASS,
} from '@/components/bhutanndi/ui/formStyles'
import { InvitationSentDialog, type SentOutcome } from './InvitationSentDialog'
import React, { useState } from 'react'
import { createInvitation, revokeInvitation } from './invitationApi'
import { invitationCopy, purposeLabel } from '@/config/copy/invitations'
import { useRouter, useSearchParams } from 'next/navigation'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { IdentityRequired } from './IdentityRequired'
import Loader from '@/components/Loader'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { Select } from '@/components/bhutanndi/ui/Select'
import { adminProblemMessage } from './invitationMessages'
import { emailRegex } from '@/config/CommonConstant'
import { usePlatformAccount } from './usePlatformAccount'

export const PENDING_ROUTE = '/platform/invitations'

const copy = invitationCopy.invite

/**
 * The purposes an administrator can invite for here. An accreditation's
 * invitation is issued by the accreditation flow itself (FLOW-ACC-01), so
 * the platform refuses ACCREDITATION on this route.
 */
const PURPOSES: InvitationPurpose[] = [
  'FOUNDATIONAL_ISSUER',
  'BUSINESS_REGISTRATION',
]

/**
 * FLOW-ONB-02 P3: approval follows the purpose; every Kind A needs it,
 * except one the root account issues under S9.
 */
export const needsApproval = (
  kind: InvitationKind,
  purpose: InvitationPurpose | '',
  issuedByRoot = false,
): boolean => {
  if (issuedByRoot) {
    return false
  }
  return kind === 'PLATFORM_ADMIN' || purpose !== 'BUSINESS_REGISTRATION'
}

const MAX_CUSTODIANS = 10

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Outcome = SentOutcome | null

/**
 * What to tell the admin about an invitation that was just sent or queued.
 * It is shown in a pop-up, because on a long form a banner at the top is
 * scrolled out of sight and the admin can't tell whether anything was sent.
 */
function sentOutcome({
  invitation,
  created,
  delivered,
}: CreateInvitationResult): NonNullable<Outcome> {
  if (!created) {
    return {
      tone: 'success',
      title: copy.alreadyLiveTitle,
      message: copy.alreadyLive,
    }
  }
  if (invitation.status === 'PENDING_APPROVAL') {
    return {
      tone: 'success',
      title: copy.sentQueuedTitle,
      message: copy.sentQueued,
    }
  }
  if (delivered === false) {
    // E8 is not an error: the invitation exists, the email didn't arrive.
    return {
      tone: 'danger',
      title: copy.sentNotDeliveredTitle,
      message: copy.sentNotDelivered(invitation.email),
    }
  }
  return {
    tone: 'success',
    title: copy.sentDeliveredTitle,
    message: copy.sentDelivered,
  }
}

/**
 * SCR-INV-01 — Invite someone, for Kind O (an agency official) and Kind A
 * (a platform administrator). Makes the consequence legible before sending:
 * a live summary of what it grants and what it does not, and whether a
 * second administrator must approve it.
 *
 * The root account (profile isRootAccount, ngotag-platform #157) may issue
 * Kind A only, naming the custodians present, with an optional reason (S9,
 * P8). Whether two administrators are already active isn't known to Studio,
 * so that refusal comes back from the platform as E14 rather than the form
 * being withheld in advance.
 *
 * An administrator whose identity isn't confirmed is told so before sending
 * (P9), instead of running into E15.
 */
export function InviteFormView(): React.JSX.Element {
  const router = useRouter()
  const account = usePlatformAccount()
  const isRoot = account?.isRootAccount === true
  const needsIdentity = !isRoot && account?.isIdentityConfirmed === false
  const [custodians, setCustodians] = useState<string[]>([''])
  const [rootReason, setRootReason] = useState('')
  // "Correct the address" on SCR-INV-03 cancels the old invitation and opens
  // this form with everything but the address filled in again.
  const prefill = useSearchParams()
  // The invitation this one corrects: cancelled only once the new one exists,
  // so leaving the form leaves it as it was. Dropped once it has been
  // cancelled, so a second send can't try to cancel it again.
  const [replaces, setReplaces] = useState<string | null>(
    prefill.get('replaces'),
  )
  const prefillPurpose = prefill.get('purpose') as InvitationPurpose | null
  const [kind, setKind] = useState<InvitationKind>(
    prefill.get('kind') === 'PLATFORM_ADMIN'
      ? 'PLATFORM_ADMIN'
      : 'ORGANISATION',
  )
  const [email, setEmail] = useState('')
  const [orgName, setOrgName] = useState(prefill.get('orgName') ?? '')
  const [registrationNumber, setRegistrationNumber] = useState(
    prefill.get('registrationNumber') ?? '',
  )
  const [purpose, setPurpose] = useState<InvitationPurpose | ''>(
    prefillPurpose && PURPOSES.includes(prefillPurpose) ? prefillPurpose : '',
  )
  const [purposeNote, setPurposeNote] = useState(
    prefill.get('purposeNote') ?? '',
  )
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<InvitationProblem | null>(null)
  const [outcome, setOutcome] = useState<Outcome>(null)

  const isOrganisation = !isRoot && kind === 'ORGANISATION'
  const approval = needsApproval(
    isRoot ? 'PLATFORM_ADMIN' : kind,
    purpose,
    isRoot,
  )
  const namedCustodians = custodians.map((c) => c.trim()).filter(Boolean)

  const validate = (): boolean => {
    const errors: Record<string, string> = {}
    const trimmed = email.trim()
    if (!trimmed) {
      errors.email = copy.emailRequired
    } else if (!EMAIL_SHAPE.test(trimmed) || !emailRegex.test(trimmed)) {
      errors.email = copy.emailInvalid
    }
    if (isOrganisation && !orgName.trim()) {
      errors.orgName = copy.orgNameRequired
    }
    if (isOrganisation && !purpose) {
      errors.purpose = copy.purposeRequired
    }
    if (isRoot && namedCustodians.length === 0) {
      errors.custodians = copy.custodiansRequired
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const submit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault()
    setProblem(null)
    setOutcome(null)
    if (!validate()) {
      return
    }
    setBusy(true)
    const result = await createInvitation(
      isOrganisation
        ? {
            kind,
            email: email.trim(),
            orgName: orgName.trim(),
            registrationNumber: registrationNumber.trim() || undefined,
            purpose: purpose || undefined,
            purposeNote: purposeNote.trim() || undefined,
          }
        : isRoot
          ? {
              kind: 'PLATFORM_ADMIN',
              email: email.trim(),
              rootCustodians: namedCustodians,
              rootReason: rootReason.trim() || undefined,
            }
          : { kind, email: email.trim() },
    )

    if (result.ok) {
      const { invitation } = result.value
      let outcomeNow = sentOutcome(result.value)
      // A correction: the new invitation exists, so the original can go. A
      // failure here leaves both open, which the admin is told.
      if (replaces && invitation.id !== replaces) {
        const cancelled = await revokeInvitation(replaces)
        if (cancelled.ok) {
          setReplaces(null)
        }
        outcomeNow = {
          tone: cancelled.ok ? outcomeNow.tone : 'danger',
          title: outcomeNow.title,
          message: `${outcomeNow.message} ${
            cancelled.ok
              ? copy.correctedOriginalCancelled
              : copy.correctedOriginalStillOpen
          }`,
        }
      }
      setBusy(false)
      setOutcome(outcomeNow)
      return
    }

    setBusy(false)
    const found = classifyInvitationFailure(result.failure)
    if (found === 'E3') {
      setFieldErrors({ email: adminProblemMessage(found) })
      return
    }
    setProblem(found)
  }

  // Closes the pop-up on an empty form, so the invitation just sent isn't
  // sent a second time by pressing the button again.
  const startAnother = (): void => {
    setOutcome(null)
    setEmail('')
    setOrgName('')
    setRegistrationNumber('')
    setPurpose('')
    setPurposeNote('')
    setFieldErrors({})
  }

  const fieldError = (name: string): React.JSX.Element | null => {
    if (!fieldErrors[name]) {
      return null
    }
    return (
      <span
        className="text-[12px]"
        style={{ color: 'var(--bhutanndi-text-danger)' }}
      >
        {fieldErrors[name]}
      </span>
    )
  }

  const platformMessage =
    problem && problem !== 'E15' ? adminProblemMessage(problem) : null

  // Which form to show (root's custodian form or the usual one) and whether
  // identity is confirmed depend on who is signed in, so nothing is drawn, and
  // nothing can be sent, before the account is known.
  if (account === undefined) {
    return (
      <div className="flex justify-center p-10">
        <Loader />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        crumbs={[
          { label: copy.crumb, href: PENDING_ROUTE },
          { label: copy.title },
        ]}
        title={copy.title}
      />

      <div className="grid gap-6 min-[1101px]:grid-cols-[minmax(0,1fr)_360px]">
        <Panel>
          <form
            noValidate
            onSubmit={(e) => void submit(e)}
            className="relative z-[4] flex flex-col gap-5"
          >
            {replaces && !outcome ? (
              <p className="border-bhutanndi-grid text-bhutanndi-body m-0 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-4 py-3 text-[13.5px] leading-[1.55]">
                {copy.correctingNotice}
              </p>
            ) : null}
            {problem === 'E15' || needsIdentity ? (
              <IdentityRequired action="create" />
            ) : null}
            {platformMessage ? (
              <AuthAlert
                variant="danger"
                message={platformMessage}
                onDismiss={() => setProblem(null)}
              />
            ) : null}

            {isRoot ? (
              <p className="border-bhutanndi-grid text-bhutanndi-body m-0 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-4 py-3 text-[13.5px] leading-[1.55]">
                {copy.rootNotice}
              </p>
            ) : null}

            <fieldset
              className="m-0 flex flex-col gap-2.5 border-0 p-0"
              hidden={isRoot}
            >
              <legend className={`${LABEL_CLASS} mb-2`}>
                {copy.kindLabel}
              </legend>
              {(
                [
                  ['ORGANISATION', copy.kindOrganisation],
                  ['PLATFORM_ADMIN', copy.kindAdmin],
                ] as const
              ).map(([value, label]) => (
                <label
                  key={value}
                  className="border-bhutanndi-grid text-bhutanndi-body flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[14px]"
                >
                  <input
                    type="radio"
                    name="kind"
                    value={value}
                    checked={kind === value}
                    onChange={() => setKind(value)}
                  />
                  {label}
                </label>
              ))}
            </fieldset>

            <label className={FIELD_BLOCK_CLASS}>
              <span className={LABEL_CLASS}>{copy.emailLabel}</span>
              <input
                type="email"
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                className={`${FIELD_CLASS} min-h-12`}
              />
              <span className="text-bhutanndi-faint text-[12px]">
                {copy.emailHelper}
              </span>
              {fieldError('email')}
            </label>

            {isRoot ? (
              <>
                <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
                  <legend className={`${LABEL_CLASS} mb-2`}>
                    {copy.custodiansLabel}
                  </legend>
                  {custodians.map((custodian, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        value={custodian}
                        placeholder={copy.custodianPlaceholder}
                        aria-label={`${copy.custodiansLabel} ${index + 1}`}
                        onChange={(e) =>
                          setCustodians((list) =>
                            list.map((c, k) => {
                              if (k === index) {
                                return e.target.value
                              }
                              return c
                            }),
                          )
                        }
                        className={`${FIELD_CLASS} min-h-12 flex-1`}
                      />
                      {custodians.length > 1 ? (
                        <HairlineButton
                          type="button"
                          onClick={() =>
                            setCustodians((list) =>
                              list.filter((_, k) => k !== index),
                            )
                          }
                        >
                          {copy.removeCustodian}
                        </HairlineButton>
                      ) : null}
                    </div>
                  ))}
                  {custodians.length < MAX_CUSTODIANS ? (
                    <HairlineButton
                      type="button"
                      className="self-start"
                      onClick={() => setCustodians((list) => [...list, ''])}
                    >
                      {copy.addCustodian}
                    </HairlineButton>
                  ) : null}
                  {fieldError('custodians')}
                </fieldset>

                <label className={FIELD_BLOCK_CLASS}>
                  <span className={LABEL_CLASS}>{copy.rootReasonLabel}</span>
                  <textarea
                    rows={2}
                    value={rootReason}
                    onChange={(e) => setRootReason(e.target.value)}
                    className={`${FIELD_CLASS} py-3`}
                  />
                  <span className="text-bhutanndi-faint text-[12px]">
                    {copy.rootReasonHelper}
                  </span>
                </label>
              </>
            ) : null}

            {isOrganisation ? (
              <>
                <label className={FIELD_BLOCK_CLASS}>
                  <span className={LABEL_CLASS}>{copy.orgNameLabel}</span>
                  <input
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.orgName)}
                    className={`${FIELD_CLASS} min-h-12`}
                  />
                  <span className="text-bhutanndi-faint text-[12px]">
                    {copy.orgNameHelper}
                  </span>
                  {fieldError('orgName')}
                </label>

                <label className={FIELD_BLOCK_CLASS}>
                  <span className={LABEL_CLASS}>
                    {copy.registrationNumberLabel}
                  </span>
                  <input
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    className={`${FIELD_CLASS} min-h-12`}
                  />
                  <span className="text-bhutanndi-faint text-[12px]">
                    {copy.registrationNumberHelper}
                  </span>
                </label>

                <div className={FIELD_BLOCK_CLASS}>
                  <Select
                    label={copy.purposeLabel}
                    className="w-full"
                    value={purpose}
                    onChange={(value) => setPurpose(value as InvitationPurpose)}
                    options={PURPOSES.map((p) => ({
                      value: p,
                      label: purposeLabel[p],
                    }))}
                  />
                  {fieldError('purpose')}
                </div>

                <label className={FIELD_BLOCK_CLASS}>
                  <span className={LABEL_CLASS}>{copy.purposeNoteLabel}</span>
                  <textarea
                    rows={3}
                    value={purposeNote}
                    onChange={(e) => setPurposeNote(e.target.value)}
                    className={`${FIELD_CLASS} py-3`}
                  />
                  <span className="text-bhutanndi-faint text-[12px]">
                    {copy.purposeNoteHelper}
                  </span>
                </label>
              </>
            ) : null}

            <div className="flex flex-col gap-3 min-[561px]:flex-row">
              <GradientButton type="submit" disabled={busy || needsIdentity}>
                {busy ? copy.sending : copy.send}
              </GradientButton>
              <HairlineButton
                type="button"
                onClick={() => router.push(PENDING_ROUTE)}
              >
                {copy.cancel}
              </HairlineButton>
            </div>
          </form>
        </Panel>

        <Panel>
          <div
            className="relative z-[4] flex flex-col gap-3"
            aria-live="polite"
          >
            <h2 className={LABEL_CLASS}>{copy.summaryHeading}</h2>
            <p className="text-bhutanndi-body m-0 text-[14px] leading-[1.6]">
              {isOrganisation ? copy.grantOrganisation : copy.grantAdmin}
            </p>
            {isOrganisation && purpose ? (
              <p className="text-bhutanndi-muted m-0 text-[13.5px] leading-[1.6]">
                {purposeLabel[purpose]}
              </p>
            ) : null}
            {approval ? (
              <p className="border-bhutanndi-grid text-bhutanndi-muted m-0 rounded-xl border bg-[var(--bhutanndi-fill-sunk)] px-3.5 py-3 text-[13px] leading-[1.5]">
                {copy.approvalNotice}
              </p>
            ) : null}
          </div>
        </Panel>
      </div>

      <InvitationSentDialog
        outcome={outcome}
        onClose={() => setOutcome(null)}
        onInviteAnother={startAnother}
        onGoToPending={() => router.push(PENDING_ROUTE)}
      />
    </div>
  )
}
