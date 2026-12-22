'use client'

import {
  FIELD_BLOCK_CLASS,
  FIELD_CLASS,
  LABEL_CLASS,
} from '@/components/bhutanndi/ui/formStyles'
import { type InvitationPurpose, MAX_LEGAL_BASIS } from './invitationContract'
import {
  SCOPE_CHOICES,
  choiceLine,
  scopeKey,
  scopeKeyLine,
} from './scopeOptions'
import { HairlineButton } from '@/components/bhutanndi/ui/HairlineButton'
import React from 'react'
import { invitationCopy } from '@/config/copy/invitations'

const copy = invitationCopy.invite

export const MAX_CUSTODIANS = 10

/**
 * The purposes an administrator can invite for here. An accreditation's
 * invitation is issued by the accreditation flow itself (FLOW-ACC-01), so
 * the platform refuses ACCREDITATION on this route.
 */
export const PURPOSES: Exclude<InvitationPurpose, 'ACCREDITATION'>[] = [
  'FOUNDATIONAL_ISSUER',
  'BUSINESS_REGISTRATION',
]

export function FieldError({
  message,
}: {
  message?: string
}): React.JSX.Element | null {
  if (!message) {
    return null
  }
  return (
    <span
      className="text-[12px]"
      style={{ color: 'var(--bhutanndi-text-danger)' }}
    >
      {message}
    </span>
  )
}

interface CustodiansFieldsProps {
  custodians: string[]
  onCustodians: (next: string[]) => void
  reason: string
  onReason: (next: string) => void
  error?: string
}

/** The root account's extras (S9, P8): who is present, and why. */
export function CustodiansFields({
  custodians,
  onCustodians,
  reason,
  onReason,
  error,
}: CustodiansFieldsProps): React.JSX.Element {
  return (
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
                onCustodians(
                  custodians.map((c, k) => {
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
                  onCustodians(custodians.filter((_, k) => k !== index))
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
            onClick={() => onCustodians([...custodians, ''])}
          >
            {copy.addCustodian}
          </HairlineButton>
        ) : null}
        <FieldError message={error} />
      </fieldset>

      <label className={FIELD_BLOCK_CLASS}>
        <span className={LABEL_CLASS}>{copy.rootReasonLabel}</span>
        <textarea
          rows={2}
          value={reason}
          onChange={(e) => onReason(e.target.value)}
          className={`${FIELD_CLASS} py-3`}
        />
        <span className="text-bhutanndi-faint text-[12px]">
          {copy.rootReasonHelper}
        </span>
      </label>
    </>
  )
}

interface OrganisationFieldsProps {
  orgName: string
  onOrgName: (next: string) => void
  registrationNumber: string
  onRegistrationNumber: (next: string) => void
  purpose: InvitationPurpose | ''
  onPurpose: (next: InvitationPurpose) => void
  purposeNote: string
  onPurposeNote: (next: string) => void
  legalBasis: string
  onLegalBasis: (next: string) => void
  scopeKeys: string[]
  onScopeKeys: (next: string[]) => void
  /** Scope keys of the invitation being corrected that are no longer offered. */
  leftOutScope: string[]
  errors: Record<string, string>
}

/** What an agency invitation says about the organisation being brought on. */
export function OrganisationFields({
  orgName,
  onOrgName,
  registrationNumber,
  onRegistrationNumber,
  purpose,
  onPurpose,
  purposeNote,
  onPurposeNote,
  legalBasis,
  onLegalBasis,
  scopeKeys,
  onScopeKeys,
  leftOutScope,
  errors,
}: OrganisationFieldsProps): React.JSX.Element {
  return (
    <>
      <label className={FIELD_BLOCK_CLASS}>
        <span className={LABEL_CLASS}>{copy.orgNameLabel}</span>
        <input
          value={orgName}
          onChange={(e) => onOrgName(e.target.value)}
          aria-invalid={Boolean(errors.orgName)}
          className={`${FIELD_CLASS} min-h-12`}
        />
        <span className="text-bhutanndi-faint text-[12px]">
          {copy.orgNameHelper}
        </span>
        <FieldError message={errors.orgName} />
      </label>

      <label className={FIELD_BLOCK_CLASS}>
        <span className={LABEL_CLASS}>{copy.registrationNumberLabel}</span>
        <input
          value={registrationNumber}
          onChange={(e) => onRegistrationNumber(e.target.value)}
          className={`${FIELD_CLASS} min-h-12`}
        />
        <span className="text-bhutanndi-faint text-[12px]">
          {copy.registrationNumberHelper}
        </span>
      </label>

      <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
        <legend className={`${LABEL_CLASS} mb-2`}>{copy.purposeLabel}</legend>
        {PURPOSES.map((value) => (
          <label
            key={value}
            data-selected={purpose === value ? '1' : '0'}
            className="border-bhutanndi-grid flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 data-[selected='1']:border-[var(--bhutanndi-accent)] data-[selected='1']:bg-[var(--bhutanndi-fill-sunk)]"
          >
            <input
              type="radio"
              name="purpose"
              value={value}
              checked={purpose === value}
              onChange={() => onPurpose(value)}
              className="mt-1"
            />
            <span className="flex flex-col gap-1">
              <span className="text-bhutanndi-strong text-[14px] font-medium">
                {copy.purposeOptions[value].title}
              </span>
              <span className="text-bhutanndi-muted text-[13px] leading-[1.5]">
                {copy.purposeOptions[value].note}
              </span>
            </span>
          </label>
        ))}
        <FieldError message={errors.purpose} />
      </fieldset>

      {purpose === 'FOUNDATIONAL_ISSUER' ? (
        <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
          <legend className={`${LABEL_CLASS} mb-2`}>{copy.scopeLabel}</legend>
          {SCOPE_CHOICES.map((choice) => {
            const key = scopeKey(choice)
            const checked = scopeKeys.includes(key)
            return (
              <label
                key={key}
                data-selected={checked ? '1' : '0'}
                className="border-bhutanndi-grid text-bhutanndi-strong flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-[14px] font-medium data-[selected='1']:border-[var(--bhutanndi-accent)] data-[selected='1']:bg-[var(--bhutanndi-fill-sunk)]"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    onScopeKeys(
                      checked
                        ? scopeKeys.filter((k) => k !== key)
                        : [...scopeKeys, key],
                    )
                  }
                  className="ndi-check flex-none"
                />
                {choiceLine(choice)}
              </label>
            )
          })}
          <span className="text-bhutanndi-faint text-[12px]">
            {copy.scopeHelper}
          </span>
          {leftOutScope.length > 0 ? (
            <span
              role="status"
              className="text-bhutanndi-body text-[13px] leading-[1.5]"
            >
              {copy.scopeLeftOut(leftOutScope.map(scopeKeyLine))}
            </span>
          ) : null}
          <FieldError message={errors.scope} />
        </fieldset>
      ) : null}

      {purpose === 'FOUNDATIONAL_ISSUER' ? (
        <label className={FIELD_BLOCK_CLASS}>
          <span className={LABEL_CLASS}>{copy.legalBasisLabel}</span>
          <textarea
            rows={3}
            value={legalBasis}
            maxLength={MAX_LEGAL_BASIS}
            placeholder={copy.legalBasisPlaceholder}
            onChange={(e) => onLegalBasis(e.target.value)}
            aria-invalid={Boolean(errors.legalBasis)}
            className={`${FIELD_CLASS} py-3`}
          />
          <span className="text-bhutanndi-faint text-[12px]">
            {copy.legalBasisHelper}
          </span>
          <FieldError message={errors.legalBasis} />
        </label>
      ) : null}

      <label className={FIELD_BLOCK_CLASS}>
        <span className={LABEL_CLASS}>{copy.purposeNoteLabel}</span>
        <textarea
          rows={3}
          value={purposeNote}
          onChange={(e) => onPurposeNote(e.target.value)}
          className={`${FIELD_CLASS} py-3`}
        />
        <span className="text-bhutanndi-faint text-[12px]">
          {copy.purposeNoteHelper}
        </span>
      </label>
    </>
  )
}
