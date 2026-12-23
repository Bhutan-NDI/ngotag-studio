'use client'

import {
  CustodiansFields,
  FieldError,
  OrganisationFields,
  PURPOSES,
} from './InviteFieldParts'
import {
  FIELD_BLOCK_CLASS,
  FIELD_CLASS,
  LABEL_CLASS,
} from '@/components/bhutanndi/ui/formStyles'
import {
  type InvitationKind,
  type InvitationProblem,
  type InvitationPurpose,
  type SentOutcome,
  classifyInvitationFailure,
} from './invitationContract'
import React, { useState } from 'react'
import { adminProblemMessage, sentOutcome } from './invitationMessages'
import { createInvitation, revokeInvitation } from './invitationApi'
import {
  hasTooManyCredentialTypes,
  knownScopeKeys,
  scopeFromKeys,
  unknownScopeKeys,
} from './scopeOptions'
import { useRouter, useSearchParams } from 'next/navigation'

import { AuthAlert } from '@/components/bhutanndi/ui/AuthAlert'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import { IdentityRequired } from './IdentityRequired'
import { InviteResultCard } from './InviteResultCard'
import { InviteSidePanel } from './InviteSidePanel'
import Loader from '@/components/Loader'
import { PageHeader } from '@/components/bhutanndi/ui/PageHeader'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { emailRegex } from '@/config/CommonConstant'
import { invitationCopy } from '@/config/copy/invitations'
import { usePlatformAccount } from './usePlatformAccount'

export const PENDING_ROUTE = '/platform/invitations'
export const APPROVALS_ROUTE = '/platform/approvals'
export const ADMINS_ROUTE = '/platform/admins'
const INVITE_ROUTE = '/platform/invitations/new'

const copy = invitationCopy.invite
const adminCopy = invitationCopy.admins

/**
 * FLOW-ONB-02 P3: approval follows the purpose; every Kind A needs it,
 * except one the root account issues under S9. Until a purpose is chosen
 * nothing is claimed either way, so the empty form doesn't already say it
 * needs a second administrator.
 */
export const needsApproval = (
  kind: InvitationKind,
  purpose: InvitationPurpose | '',
  issuedByRoot = false,
): boolean => {
  if (issuedByRoot) {
    return false
  }
  if (kind === 'PLATFORM_ADMIN') {
    return true
  }
  return purpose !== '' && purpose !== 'BUSINESS_REGISTRATION'
}

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const paragraph =
  'text-bhutanndi-muted m-0 max-w-[70ch] text-[14px] leading-[1.6]'

/**
 * SCR-INV-01 — the invitation form. `kind` picks the page: an organisation
 * to bring onto the platform (Kind O, "Invitations") or a platform
 * administrator to invite (Kind A, "Platform admins"). Both make the
 * consequence legible before sending, and say whether a second administrator
 * must approve it.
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
export function InviteFormView({
  kind,
}: {
  kind: InvitationKind
}): React.JSX.Element {
  const router = useRouter()
  const account = usePlatformAccount()
  const isAdminPage = kind === 'PLATFORM_ADMIN'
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
  const [email, setEmail] = useState('')
  const [orgName, setOrgName] = useState(prefill.get('orgName') ?? '')
  const [registrationNumber, setRegistrationNumber] = useState(
    prefill.get('registrationNumber') ?? '',
  )
  const [purpose, setPurpose] = useState<InvitationPurpose | ''>(
    prefillPurpose && PURPOSES.some((p) => p === prefillPurpose)
      ? prefillPurpose
      : '',
  )
  const [purposeNote, setPurposeNote] = useState(
    prefill.get('purposeNote') ?? '',
  )
  const [legalBasis, setLegalBasis] = useState(prefill.get('legalBasis') ?? '')
  const [scopeKeys, setScopeKeys] = useState<string[]>(
    knownScopeKeys(prefill.getAll('scope')),
  )
  // What the invitation being corrected covered that is no longer on the list.
  const [leftOutScope, setLeftOutScope] = useState(() =>
    unknownScopeKeys(prefill.getAll('scope')),
  )
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<InvitationProblem | null>(null)
  const [outcome, setOutcome] = useState<SentOutcome | null>(null)
  const [sentTo, setSentTo] = useState('')

  const isOrganisation = !isAdminPage
  // Only this purpose creates a designation, so only it carries a legal basis.
  const isFoundational = isOrganisation && purpose === 'FOUNDATIONAL_ISSUER'
  const approval = needsApproval(kind, purpose, isRoot)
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
    if (isFoundational && !legalBasis.trim()) {
      errors.legalBasis = copy.legalBasisRequired
    }
    if (isFoundational) {
      const scope = scopeFromKeys(scopeKeys)
      if (scope.length === 0) {
        errors.scope = copy.scopeRequired
      } else if (hasTooManyCredentialTypes(scope)) {
        errors.scope = invitationCopy.errors.scopeTooMany
      }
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
    const address = email.trim()
    let draft: Parameters<typeof createInvitation>[0] = { kind, email: address }
    if (isOrganisation) {
      draft = {
        kind,
        email: address,
        orgName: orgName.trim(),
        registrationNumber: registrationNumber.trim() || undefined,
        purpose: purpose || undefined,
        purposeNote: purposeNote.trim() || undefined,
        legalBasis: isFoundational ? legalBasis.trim() : undefined,
        scope: isFoundational ? scopeFromKeys(scopeKeys) : undefined,
      }
    } else if (isRoot) {
      draft = {
        kind,
        email: address,
        rootCustodians: namedCustodians,
        rootReason: rootReason.trim() || undefined,
      }
    }
    const result = await createInvitation(draft)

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
          ...outcomeNow,
          tone: cancelled.ok ? outcomeNow.tone : 'danger',
          note: cancelled.ok
            ? copy.correctedOriginalCancelled
            : copy.correctedOriginalStillOpen,
        }
      }
      setBusy(false)
      setSentTo(address)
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

  // Everything goes, including what a correction or the root account carried
  // in: a leftover `replaces` would cancel an unrelated invitation on the next
  // send, and leftover custodians would be reused without being seen.
  const startAnother = (): void => {
    setOutcome(null)
    setProblem(null)
    setReplaces(null)
    setEmail('')
    setOrgName('')
    setRegistrationNumber('')
    setPurpose('')
    setPurposeNote('')
    setLegalBasis('')
    setScopeKeys([])
    setLeftOutScope([])
    setCustodians([''])
    setRootReason('')
    setFieldErrors({})
    // The correction's prefill is in the address bar too.
    router.replace(isAdminPage ? ADMINS_ROUTE : INVITE_ROUTE)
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

  const header = (
    <PageHeader
      crumbs={
        isAdminPage
          ? [{ label: adminCopy.group }, { label: adminCopy.title }]
          : [
              { label: adminCopy.group },
              { label: copy.crumb, href: PENDING_ROUTE },
              { label: copy.title },
            ]
      }
      title={isAdminPage ? adminCopy.title : copy.title}
    />
  )

  // The root account never brings an organisation on: it only issues Kind A.
  if (isRoot && !isAdminPage) {
    return (
      <div className="flex flex-col gap-6 p-6">
        {header}
        <Panel>
          <div className="relative z-[4] flex flex-col items-start gap-4">
            <p className="text-bhutanndi-body m-0 text-[14px] leading-[1.6]">
              {adminCopy.rootNoOrganisations}
            </p>
            <HairlineButton
              type="button"
              onClick={() => router.push(ADMINS_ROUTE)}
            >
              {adminCopy.goToAdmins}
            </HairlineButton>
          </div>
        </Panel>
      </div>
    )
  }

  if (outcome) {
    return (
      <div className="flex flex-col gap-6 p-6">
        {header}
        <InviteResultCard
          outcome={outcome}
          email={sentTo}
          onSeeInvitations={() => router.push(PENDING_ROUTE)}
          onOpenApprovals={() => router.push(APPROVALS_ROUTE)}
          onInviteAnother={startAnother}
        />
      </div>
    )
  }

  let sendLabel: string = copy.send
  if (busy) {
    sendLabel = copy.sending
  } else if (approval) {
    sendLabel = copy.sendForApproval
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {header}
      {isAdminPage ? <p className={paragraph}>{adminCopy.lead}</p> : null}

      <div
        className={
          isAdminPage
            ? 'grid gap-6'
            : 'grid gap-6 min-[1101px]:grid-cols-[minmax(0,1fr)_360px]'
        }
      >
        <Panel>
          <form
            noValidate
            onSubmit={(e) => void submit(e)}
            className="relative z-[4] flex flex-col gap-5"
          >
            {isAdminPage ? (
              <div className="flex flex-col gap-1.5">
                <h2 className="font-display text-bhutanndi-strong m-0 text-[17px] font-semibold">
                  {adminCopy.formTitle}
                </h2>
                <p className={paragraph}>{adminCopy.formLead}</p>
              </div>
            ) : null}
            {replaces ? (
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

            <label className={FIELD_BLOCK_CLASS}>
              <span className={LABEL_CLASS}>{copy.emailLabel}</span>
              <input
                type="email"
                autoComplete="off"
                value={email}
                placeholder={
                  isAdminPage
                    ? adminCopy.emailPlaceholder
                    : copy.emailPlaceholder
                }
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                className={`${FIELD_CLASS} min-h-12`}
              />
              <span className="text-bhutanndi-faint text-[12px]">
                {copy.emailHelper}
              </span>
              <FieldError message={fieldErrors.email} />
            </label>

            {isRoot ? (
              <CustodiansFields
                custodians={custodians}
                onCustodians={setCustodians}
                reason={rootReason}
                onReason={setRootReason}
                error={fieldErrors.custodians}
              />
            ) : null}

            {isOrganisation ? (
              <OrganisationFields
                orgName={orgName}
                onOrgName={setOrgName}
                registrationNumber={registrationNumber}
                onRegistrationNumber={setRegistrationNumber}
                purpose={purpose}
                onPurpose={setPurpose}
                purposeNote={purposeNote}
                onPurposeNote={setPurposeNote}
                legalBasis={legalBasis}
                onLegalBasis={setLegalBasis}
                scopeKeys={scopeKeys}
                onScopeKeys={setScopeKeys}
                leftOutScope={leftOutScope}
                errors={fieldErrors}
              />
            ) : (
              <>
                <p className="border-bhutanndi-grid text-bhutanndi-body m-0 rounded-xl border px-4 py-3 text-[14px] leading-[1.6]">
                  {copy.grantAdmin}
                </p>
                {approval ? (
                  <p className={`${paragraph} -mt-2`}>{copy.approvalNotice}</p>
                ) : null}
              </>
            )}

            <div className="flex flex-col gap-3 min-[561px]:flex-row">
              <GradientButton type="submit" disabled={busy || needsIdentity}>
                {sendLabel}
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

        {isOrganisation ? (
          <InviteSidePanel
            organisation={orgName.trim()}
            purpose={purpose}
            needsApproval={approval}
          />
        ) : null}
      </div>
    </div>
  )
}
