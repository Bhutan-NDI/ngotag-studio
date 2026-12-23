/* eslint-disable max-lines, sort-imports */
'use client'

import * as yup from 'yup'

import { Field, Form, Formik } from 'formik'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ApiErrorResult,
  createOrganization,
  getOrgDashboard,
  getOrganizationById,
  getOrganizations,
  updateOrganization,
} from '@/app/api/organization'
import {
  deleteOrganization,
  deleteResponseData,
  getOrganizationReferences,
} from '@/app/api/deleteorganization'
import { getOrgEntitlements } from '@/app/api/marketplace'
import { fetchCities, fetchCountries, fetchStates } from '../helper/geoHelpers'
import {
  resetOrgState,
  setOrgId,
  setOrgInfo,
  setSelectedOrgId,
  setTenantData,
} from '@/lib/orgSlice'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'

import { AlertComponent } from '@/components/AlertComponent'
import { AxiosResponse } from 'axios'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  IOrgDashboard,
  IOrgFormValues,
  IOrganisation,
} from './interfaces/organization'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import Loader from '@/components/Loader'
import LogoUploader from './LogoUploader'
import { BhutanndiCreateOrganization } from './BhutanndiCreateOrganization'
import { BhutanndiOrganizationProfile } from './BhutanndiOrganizationProfile'
import PageContainer from '@/components/layout/page-container'
import { PlanLimitNotice } from '@/components/Marketplace/PlanLimitNotice'
import Stepper from '@/components/StepperComponent'
import { SubscribeRequired } from '@/components/Marketplace/SubscribeRequired'
import { isMarketplaceLimitError } from '@/config/marketplaceErrors'
import { apiStatusCodes } from '@/config/CommonConstant'
import { hardNavigate } from '@/utils/navigation'
import { afterRefusal } from '../invitedRegistration'
import { useInvitedRegistration } from '../useInvitedRegistration'
import { invitationCopy } from '@/config/copy/invitations'
import { isBhutanndiTheme } from '@/lib/active-theme'
import { pathRoutes } from '@/config/pathRoutes'
import { toast } from 'sonner'
import { useAppDispatch, useAppSelector } from '@/lib/hooks'

type Countries = {
  id: number
  name: string
}

type State = {
  id: number
  name: string
  countryId: number
  countryCode: string
}

type City = {
  id: number
  name: string
  stateId: number
  stateCode: string
  countryId: number
  countryCode: string
}

export default function OrganizationOnboarding(): React.JSX.Element {
  const [isPublic, setIsPublic] = useState<boolean>()
  const totalSteps = 4
  const [countries, setCountries] = useState<Countries[]>([])
  const [states, setStates] = useState<State[]>([])
  const [cities, setCities] = useState<City[]>([])
  const [logoPreview, setLogoPreview] = useState<string>('')
  const [imgError, setImgError] = useState<string>('')
  const [selectedCountryId, setSelectedCountryId] = useState<number | null>(
    null,
  )
  const [selectedStateId, setSelectedStateId] = useState<number | null>(null)
  const [orgData, setOrgData] = useState<IOrgFormValues | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  // Set when org creation is rejected because the plan's organization limit is reached,
  // so we can offer an upgrade CTA instead of a dead-end error.
  const [limitCode, setLimitCode] = useState<string | null>(null)
  const [isEditMode, setIsEditMode] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(false)
  const [createLoading, setCreateLoading] = useState<boolean>(false)
  const [dataLoaded, setDataLoaded] = useState<boolean>(false)
  const [initializing, setInitializing] = useState<boolean>(true)
  const [isBackLoading, setIsBackLoading] = useState(false)

  // Bhutanndi-only extras for the unified "Organization profile" page (edit
  // mode). Fetched only under isBhutanndiTheme() so no other white-label build
  // pays for the extra requests. Counts mirror OrganizationAtAGlance's real
  // source (getOrgDashboard); reference counts mirror DeleteOrganization.tsx's
  // real safety checks so the danger-zone panel here never allows deleting an
  // org that still has verification/issuance/connection records or a wallet —
  // same real blocking rule, just surfaced inline instead of as a 5-step wizard.
  const [orgDashboard, setOrgDashboard] = useState<IOrgDashboard | null>(null)
  const [orgRefCounts, setOrgRefCounts] = useState({
    verificationRecordsCount: 0,
    issuanceRecordsCount: 0,
    connectionRecordsCount: 0,
  })
  // getOrgDashboard/getOrganizationReferences resolve to an error *string*
  // rather than rejecting on failure, so Promise.allSettled sees them as
  // 'fulfilled' either way — orgRefCounts would otherwise silently stay at
  // its {0,0,0} default and canDeleteNow would read that as "safe to
  // delete" with no visible error. This tracks whether the counts fetch
  // actually succeeded, so the delete gate can require that explicitly.
  const [refCountsStatus, setRefCountsStatus] = useState<
    'loading' | 'loaded' | 'error'
  >('loading')
  const [isWalletPresent, setIsWalletPresent] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const searchParams = useSearchParams()
  const orgId = searchParams.get('orgId')
  const redirectTo = searchParams.get('redirectTo')
  const clientAlias = searchParams.get('clientAlias')
  // Present when an invited official arrives from the accepted invitation.
  const invitationId = orgId ? null : searchParams.get('invitationId')
  const invited = useInvitedRegistration(invitationId)
  const invitedName = invited.status === 'ready' ? invited.name : ''
  const dispatch = useAppDispatch()
  // Used for the pre-flight org-limit check (existing org's subscription limits).
  const selectedOrgId = useAppSelector((state) => state.organization.orgId)

  // subscriptionRequired is set only AFTER the backend rejects the request with
  // marketplace_subscription_required (no subscription at all). Pre-emptively blocking
  // here would also gate users who have an active subscription but have hit their org
  // limit — they should see the upgrade CTA, not the sign-up page.
  // The backend guard (MarketplaceSubscriptionRequiredGuard) is the actual enforcement.
  const [subscriptionRequired, setSubscriptionRequired] =
    useState<boolean>(false)

  const fetchOrganizationDetails = async (): Promise<void> => {
    setLoading(true)
    try {
      const response = await getOrganizationById(orgId as string)
      const { data } = response as AxiosResponse

      if (data?.statusCode === apiStatusCodes.API_STATUS_SUCCESS) {
        const org = data?.data
        setOrgData(org)
        setIsPublic(org.publicProfile)
        // Same wallet-presence check DeleteOrganization.tsx uses to block
        // deleting the org until its wallet is cleared first.
        setIsWalletPresent(Boolean(org?.org_agents?.[0]?.walletName))
        if (org?.countryId) {
          setSelectedCountryId(org.countryId)
          const fetchedStates = await fetchStates(org.countryId)
          setStates(fetchedStates)
        }

        if (org?.stateId && org?.countryId) {
          setSelectedStateId(org.stateId)

          const fetchedCities = await fetchCities(org.countryId, org.stateId)
          setCities(fetchedCities)
        }
      } else {
        setFailure(data?.message as string)
      }
    } catch (error) {
      console.error('Error fetching organization details:', error)
      setFailure('Failed to load organization details')
    } finally {
      setLoading(false)
      setDataLoaded(true)
    }
  }

  // Pre-flight org-limit check. Called on mount and again when the user clicks
  // "I've upgraded — Refresh" so the CTA clears without a page reload if they
  // have already upgraded their plan in Microsoft.
  const checkOrgLimit = useCallback(async (): Promise<void> => {
    if (!selectedOrgId) {
      return
    }

    const [entitlementsRes, orgsRes] = await Promise.all([
      getOrgEntitlements(selectedOrgId),
      getOrganizations(1, 1),
    ])

    const entitlements =
      typeof entitlementsRes !== 'string'
        ? ((
            entitlementsRes.data as {
              data?: { limits?: { maxOrganizations?: number | null } }
            }
          ).data ?? null)
        : null

    const totalOrgCount =
      typeof orgsRes !== 'string'
        ? ((orgsRes.data as { data?: { totalCount?: number } }).data
            ?.totalCount ?? 0)
        : 0

    const maxOrgs = entitlements?.limits?.maxOrganizations
    if (maxOrgs !== null && maxOrgs !== undefined && totalOrgCount >= maxOrgs) {
      setLimitCode('marketplace_org_limit_reached')
    } else {
      // Limit no longer applies (plan was upgraded) — clear any stale notice.
      setLimitCode(null)
    }
  }, [selectedOrgId])

  useEffect(() => {
    const initializeData = async (): Promise<void> => {
      setInitializing(true)
      try {
        const countryList = await fetchCountries()
        setCountries(countryList)

        if (orgId) {
          setIsEditMode(true)
          await fetchOrganizationDetails()
        } else {
          // Bhutanndi's create-mode Visibility cards need a pre-selected option
          // (screenshot shows "Public" checked by default); other themes'
          // create form never renders a visibility control at all, so this
          // is a no-op for them.
          if (isBhutanndiTheme()) {
            setIsPublic(true)
          }
          // Surface the upgrade CTA immediately if the limit is already hit,
          // so the user never fills out the form only to get blocked on submit.
          // An invited registration doesn't count against the official's plan.
          if (!invitationId) {
            await checkOrgLimit()
          }
          setDataLoaded(true)
        }
      } catch (e) {
        setFailure((e as Error).message)
      } finally {
        setInitializing(false)
      }
    }

    initializeData()
    // checkOrgLimit is stable (useCallback on selectedOrgId); including it in deps
    // so ESLint exhaustive-deps is satisfied without triggering spurious re-runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, checkOrgLimit])

  // The browser's one-shot #danger-zone hash scroll fires on initial
  // navigation, before this loads — the DOM only has a Loader until
  // dataLoaded flips true. Once the real content (and #danger-zone) is
  // actually mounted, finish that scroll ourselves.
  useEffect(() => {
    if (!dataLoaded || window.location.hash !== '#danger-zone') {
      return
    }
    document
      .getElementById('danger-zone')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [dataLoaded])

  useEffect(() => {
    if (invited.status === 'failed') {
      setFailure(invitationCopy.registration.unread)
    }
  }, [invited.status])

  // These useEffects handle state/city loading when user changes selections
  useEffect(() => {
    if (selectedCountryId) {
      fetchStates(selectedCountryId).then(setStates)
    }
  }, [selectedCountryId])

  useEffect(() => {
    if (selectedStateId && selectedCountryId) {
      fetchCities(selectedCountryId, selectedStateId).then(setCities)
    }
  }, [selectedStateId, selectedCountryId])

  // Bhutanndi-only: the profile page's stat tiles (members/schemas/credentials,
  // same real source as OrganizationAtAGlance) and the danger-zone's
  // delete-safety counts (same real source as DeleteOrganization.tsx's
  // fetchOrganizationReferences). Skipped entirely for other white-label
  // builds and for create-mode (no orgId yet to look up).
  useEffect(() => {
    if (!isBhutanndiTheme() || !orgId) {
      return
    }
    let cancelled = false

    const fetchBhutanndiExtras = async (): Promise<void> => {
      const [dashboardRes, refsRes] = await Promise.allSettled([
        getOrgDashboard(orgId),
        getOrganizationReferences(orgId),
      ])

      if (cancelled) {
        return
      }

      if (dashboardRes.status === 'fulfilled') {
        const res = dashboardRes.value
        if (typeof res !== 'string') {
          const { data } = res as AxiosResponse
          if (data?.statusCode === apiStatusCodes.API_STATUS_SUCCESS) {
            setOrgDashboard(data?.data)
          }
        }
      }

      if (refsRes.status === 'fulfilled') {
        const res = refsRes.value
        if (typeof res !== 'string') {
          const { data } = res as AxiosResponse
          if (data?.statusCode === apiStatusCodes.API_STATUS_SUCCESS) {
            setOrgRefCounts({
              verificationRecordsCount:
                data?.data?.verificationRecordsCount ?? 0,
              issuanceRecordsCount: data?.data?.issuanceRecordsCount ?? 0,
              connectionRecordsCount: data?.data?.connectionRecordsCount ?? 0,
            })
            setRefCountsStatus('loaded')
          } else {
            setRefCountsStatus('error')
          }
        } else {
          setRefCountsStatus('error')
        }
      } else {
        setRefCountsStatus('error')
      }
    }

    fetchBhutanndiExtras()
    return (): void => {
      cancelled = true
    }
  }, [orgId])

  const validationSchema = yup.object().shape({
    name: yup
      .string()
      .min(2)
      .max(200)
      .required('Organization name is required'),
    description: yup
      .string()
      .min(2)
      .max(500)
      .required('Description is required'),
    website: yup.string().url('Enter a valid URL').nullable(),
    // Location is optional in the bhutanndi theme's forms; every other
    // theme's form (the generic Card/Stepper fallback below) keeps country
    // required, as it did before.
    countryId: isBhutanndiTheme()
      ? yup.number().nullable()
      : yup.number().required('Country is required'),
    stateId: yup.number().nullable(),
    cityId: yup.number().nullable(),
  })

  const handleUpdateOrganization = async (
    values: IOrgFormValues,
  ): Promise<void> => {
    setCreateLoading(true)
    try {
      setSuccess(null)
      setFailure(null)

      const organizationPayload = {
        name: values.name,
        description: values.description,
        logo: logoPreview || values?.logoUrl || '',
        website: values.website || '',
        countryId: values.countryId,
        // Only include state/city if they exist and are selected
        stateId: states.length > 0 ? values.stateId : null,
        cityId: cities.length > 0 ? values.cityId : null,
        isPublic,
      }

      const resCreateOrg = await updateOrganization(
        organizationPayload,
        orgId as string,
      )

      const { data } = resCreateOrg as AxiosResponse

      if (data?.statusCode === apiStatusCodes.API_STATUS_SUCCESS) {
        setSuccess(data?.message as string)

        if (orgId) {
          const updatedLogoUrl =
            logoPreview || values.logoPreview || values.logoUrl || ''
          const existingOrg = orgData as unknown as {
            roles?: string[]
            userOrgRoles?: { orgRole?: { name?: string } }[]
          }
          const roles =
            existingOrg?.userOrgRoles
              ?.map((role) => role.orgRole?.name)
              .filter((role): role is string => Boolean(role)) ??
            existingOrg?.roles ??
            []

          dispatch(setOrgId(orgId))
          dispatch(setSelectedOrgId(orgId))
          dispatch(
            setTenantData({
              id: orgId,
              name: values.name,
              logoUrl: updatedLogoUrl,
            }),
          )
          dispatch(
            setOrgInfo({
              id: orgId,
              name: values.name,
              description: values.description,
              logoUrl: updatedLogoUrl,
              roles,
            }),
          )
        }
        setTimeout(() => {
          setSuccess(null)
          setLoading(true)
          hardNavigate('/dashboard', true)
        }, 3000)
      } else {
        setFailure(resCreateOrg as string)
      }
    } catch (error) {
      console.error('Error updating organization:', error)
      setFailure('An unexpected error occurred. Please try again.')
    } finally {
      setCreateLoading(false)
    }
  }

  const handleCreateAndContinue = async (
    values: IOrgFormValues,
  ): Promise<void> => {
    // Sent without its invitation, the organisation would not be linked to it.
    if (invited.status === 'failed') {
      setFailure(invitationCopy.registration.unread)
      return
    }
    setCreateLoading(true)
    try {
      setSuccess(null)
      setFailure(null)

      const orgData = {
        name: values.name,
        description: values.description,
        logo: logoPreview || '',
        website: values.website || '',
        countryId: values.countryId,
        stateId: states.length > 0 ? values.stateId : null,
        cityId: cities.length > 0 ? values.cityId : null,
        ...(invited.status === 'ready' && {
          invitationId: invited.invitationId,
        }),
      }

      const resCreateOrg = await createOrganization(orgData)
      const { data } = resCreateOrg as AxiosResponse

      if (data?.statusCode === apiStatusCodes.API_STATUS_CREATED) {
        const createdOrg = data?.data ?? {}
        const orgId = createdOrg?.id || createdOrg?._id
        const orgName = createdOrg?.name || values.name
        const orgLogoUrl = createdOrg?.logoUrl || logoPreview || ''
        const orgRoles =
          createdOrg?.userOrgRoles
            ?.map((role: { orgRole?: { name?: string } }) => role.orgRole?.name)
            .filter((role: string | undefined): role is string =>
              Boolean(role),
            ) ?? []

        dispatch(setOrgId(orgId))
        dispatch(setSelectedOrgId(orgId))
        dispatch(
          setTenantData({
            id: orgId,
            name: orgName,
            logoUrl: orgLogoUrl,
          }),
        )
        dispatch(
          setOrgInfo({
            id: orgId,
            name: orgName,
            description: createdOrg?.description || values.description,
            logoUrl: orgLogoUrl,
            roles: orgRoles.length > 0 ? orgRoles : ['owner'],
          }),
        )
        setSuccess((data?.message as string) || 'Organization created')

        setTimeout(() => {
          const redirectUrl =
            redirectTo && clientAlias
              ? `/wallet-setup?orgId=${orgId}&redirectTo=${encodeURIComponent(redirectTo)}&clientAlias=${clientAlias}`
              : `/wallet-setup?orgId=${orgId}`
          hardNavigate(redirectUrl, true)
        }, 600)
      } else {
        const errResult = resCreateOrg as ApiErrorResult
        // Backend enforces the subscription requirement even if the build-time flag is
        // out of sync. Detect it via the error code / HTTP 403 (not message text, which
        // is brittle) and surface the subscribe screen rather than a raw error.
        if (invited.status === 'ready') {
          // Never the subscribe or upgrade screens: an invited official buys nothing.
          const next = afterRefusal(
            errResult?.statusCode,
            invited.registeredOrgId,
          )
          if (next === 'continue-setup') {
            hardNavigate(`/wallet-setup?orgId=${invited.registeredOrgId}`, true)
          } else {
            setFailure(
              next === 'not-set-up'
                ? invitationCopy.registration.unfinished
                : (errResult?.message ?? 'Failed to create organization.'),
            )
          }
        } else if (
          errResult?.code === 'marketplace_subscription_required' ||
          errResult?.statusCode === 403
        ) {
          setSubscriptionRequired(true)
        } else if (isMarketplaceLimitError(errResult?.code)) {
          // Plan organization limit reached — offer an upgrade CTA, not a raw error.
          setLimitCode(errResult.code ?? null)
        } else {
          setFailure(errResult?.message ?? 'Failed to create organization.')
        }
      }
    } catch (error) {
      console.error('Error creating organization:', error)
      setFailure('An unexpected error occurred. Please try again.')
    } finally {
      setCreateLoading(false)
    }
  }

  // Real delete-safety gate: same blocking order DeleteOrganizationPage's
  // step cards enforce (verifications → issuance → connections → wallet)
  // before the org itself may be deleted. Blocked by default until the
  // counts fetch actually succeeds — never inferred from the {0,0,0}
  // default, which would otherwise read as "nothing to block on".
  const blockedReason =
    refCountsStatus === 'loading'
      ? 'Checking delete eligibility…'
      : refCountsStatus === 'error'
        ? 'Could not verify it is safe to delete this organization. Refresh and try again.'
        : orgRefCounts.connectionRecordsCount > 0
          ? 'Delete connection records first.'
          : orgRefCounts.issuanceRecordsCount > 0
            ? 'Delete issuance records first.'
            : orgRefCounts.verificationRecordsCount > 0
              ? 'Delete verification records first.'
              : isWalletPresent
                ? 'Delete the organization wallet first.'
                : null
  const canDeleteNow = blockedReason === null

  // Same real deleteOrganization API call, dispatch sequence and redirect as
  // DeleteOrganization.tsx's step-5 "Organization" card — only reachable here
  // once the safety gate above is clear.
  const handleConfirmDelete = async (): Promise<void> => {
    if (!orgId) {
      return
    }
    setDeleteLoading(true)
    setDeleteError(null)
    try {
      const data = deleteResponseData(await deleteOrganization(orgId))

      if (data?.statusCode === apiStatusCodes.API_STATUS_SUCCESS) {
        toast.success(data?.message)
        dispatch(resetOrgState())
        dispatch(setTenantData(null))
        setShowDeleteConfirm(false)
        hardNavigate(pathRoutes.organizations.root, true)
      } else {
        throw new Error(data?.message || 'Failed to delete organization')
      }
    } catch (error) {
      console.error('Error deleting organization:', error)
      setDeleteError(
        error instanceof Error
          ? error.message
          : 'Failed to delete organization',
      )
    } finally {
      setDeleteLoading(false)
    }
  }

  if (subscriptionRequired) {
    return <SubscribeRequired />
  }

  // Org limit detected either on mount (pre-flight) or after a failed submit.
  // Shown before the form so the user never has to fill it out only to get blocked.
  if (limitCode) {
    return (
      <PageContainer>
        <div className="flex min-h-screen items-start justify-center p-6">
          <div className="w-full max-w-[640px]">
            <PlanLimitNotice code={limitCode} onRefresh={checkOrgLimit} />
          </div>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      {initializing ||
      invited.status === 'loading' ||
      (isEditMode && !dataLoaded) ? (
        <div className="flex min-h-screen items-center justify-center">
          <Loader />
        </div>
      ) : isBhutanndiTheme() && isEditMode ? (
        <Formik
          enableReinitialize
          initialValues={{
            name: orgData?.name || '',
            description: orgData?.description || '',
            countryId: orgData?.countryId ?? null,
            stateId: orgData?.stateId ?? null,
            cityId: orgData?.cityId ?? null,
            website: orgData?.website || '',
          }}
          validationSchema={validationSchema}
          onSubmit={() => {
            /* This page saves via the "Save changes" button (onSave), not a
               form submit — kept as a no-op so Formik still owns validation
               and field state the same way the generic edit form does. */
          }}
        >
          {({ errors, touched, setFieldValue, values, handleBlur }) => {
            const orgDetails = orgData as unknown as IOrganisation | null
            const roleLabels =
              orgDetails?.userOrgRoles?.map((role) => role.orgRole.name) ??
              orgDetails?.roles ??
              []
            const saveDisabled =
              !values.name || !values.description || loading || createLoading

            return (
              <BhutanndiOrganizationProfile
                orgId={orgId as string}
                orgName={orgDetails?.name ?? ''}
                orgLogoUrl={orgDetails?.logoUrl}
                roleLabels={roleLabels}
                createDateTime={orgDetails?.createDateTime}
                values={values}
                errors={errors}
                touched={touched}
                setFieldValue={setFieldValue}
                handleBlur={handleBlur}
                countries={countries}
                states={states}
                cities={cities}
                onCountryChange={(countryId) => {
                  setSelectedCountryId(countryId)
                  setSelectedStateId(null)
                  setCities([])
                  setStates([])
                  setFieldValue('countryId', countryId)
                  setFieldValue('stateId', null)
                  setFieldValue('cityId', null)
                  if (countryId) {
                    fetchStates(countryId)
                  }
                }}
                onStateChange={(stateId) => {
                  setSelectedStateId(stateId)
                  setFieldValue('stateId', stateId)
                  setFieldValue('cityId', null)
                  setCities([])
                  if (selectedCountryId && stateId) {
                    fetchCities(selectedCountryId, stateId)
                  }
                }}
                onCityChange={(cityId) => setFieldValue('cityId', cityId)}
                logoPreview={logoPreview}
                setLogoPreview={setLogoPreview}
                imgError={imgError}
                setImgError={setImgError}
                isPublic={isPublic}
                onTogglePublic={() => setIsPublic(!isPublic)}
                onSave={() =>
                  handleUpdateOrganization({
                    ...values,
                    logoFile: null,
                    logoUrl: null,
                  })
                }
                saveDisabled={saveDisabled}
                saveLoading={createLoading}
                success={success}
                failure={failure}
                onDismissSuccess={() => setSuccess(null)}
                onDismissFailure={() => setFailure(null)}
                membersCount={orgDashboard?.usersCount}
                schemasCount={orgDashboard?.schemasCount}
                credentialsCount={orgDashboard?.credentialsCount}
                canDeleteNow={canDeleteNow}
                blockedReason={blockedReason}
                showDeleteConfirm={showDeleteConfirm}
                onOpenDeleteConfirm={() => setShowDeleteConfirm(true)}
                onCloseDeleteConfirm={() => setShowDeleteConfirm(false)}
                onConfirmDelete={handleConfirmDelete}
                deleteLoading={deleteLoading}
                deleteError={deleteError}
                onDismissDeleteError={() => setDeleteError(null)}
              />
            )
          }}
        </Formik>
      ) : isBhutanndiTheme() && !isEditMode ? (
        <Formik
          enableReinitialize
          initialValues={{
            name: invitedName,
            description: '',
            countryId: null,
            stateId: null,
            cityId: null,
            website: '',
          }}
          validationSchema={validationSchema}
          onSubmit={() => {
            /* Submission is triggered by the "Create organization" button's
               onClick (handleCreateAndContinue below), not a native form
               submit — kept as a no-op so Formik still owns validation and
               field state the same way the bhutanndi edit-mode form does. */
          }}
        >
          {({ errors, touched, setFieldValue, values, handleBlur }) => {
            const createDisabled =
              !values.name ||
              !values.description ||
              loading ||
              createLoading ||
              invited.status === 'failed'

            return (
              <BhutanndiCreateOrganization
                nameLocked={Boolean(invitedName)}
                values={values}
                errors={errors}
                touched={touched}
                setFieldValue={setFieldValue}
                handleBlur={handleBlur}
                countries={countries}
                states={states}
                cities={cities}
                onCountryChange={(countryId) => {
                  setSelectedCountryId(countryId)
                  setSelectedStateId(null)
                  setCities([])
                  setStates([])
                  setFieldValue('countryId', countryId)
                  setFieldValue('stateId', null)
                  setFieldValue('cityId', null)
                  if (countryId) {
                    fetchStates(countryId)
                  }
                }}
                onStateChange={(stateId) => {
                  setSelectedStateId(stateId)
                  setFieldValue('stateId', stateId)
                  setFieldValue('cityId', null)
                  setCities([])
                  if (selectedCountryId && stateId) {
                    fetchCities(selectedCountryId, stateId)
                  }
                }}
                onCityChange={(cityId) => setFieldValue('cityId', cityId)}
                logoPreview={logoPreview}
                setLogoPreview={setLogoPreview}
                imgError={imgError}
                setImgError={setImgError}
                isPublic={isPublic}
                onSelectVisibility={(value) => setIsPublic(value)}
                onCreate={() =>
                  handleCreateAndContinue({
                    ...values,
                    logoFile: null,
                    logoUrl: null,
                  })
                }
                createDisabled={createDisabled}
                createLoading={createLoading}
                onCancel={() => {
                  setIsBackLoading(true)
                  hardNavigate('/dashboard')
                }}
                cancelLoading={isBackLoading}
                success={success}
                failure={failure}
                onDismissSuccess={() => setSuccess(null)}
                onDismissFailure={() => setFailure(null)}
              />
            )
          }}
        </Formik>
      ) : (
        <div className="flex min-h-screen items-start justify-center p-6">
          <Card className="border-border relative w-full max-w-[800px] min-w-[700px] overflow-hidden rounded-xl border p-8 py-12 shadow-xl transition-transform duration-300">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-semibold">
                  {isEditMode ? 'Edit Organization' : 'Organization Setup'}
                </h1>
                <p className="">
                  {isEditMode
                    ? 'Edit your organization details'
                    : 'Tell us about your organization'}
                </p>
              </div>
              {!isEditMode && (
                <div className="text-muted-foreground text-sm">
                  Step 1 of {totalSteps}
                </div>
              )}
            </div>
            {!isEditMode && <Stepper currentStep={1} totalSteps={totalSteps} />}

            {success && (
              <div className="w-full" role="alert">
                <AlertComponent
                  message={success}
                  type={'success'}
                  onAlertClose={() => {
                    if (setSuccess) {
                      setSuccess(null)
                    }
                  }}
                />
              </div>
            )}
            {failure && (
              <div className="w-full" role="alert">
                <AlertComponent
                  message={failure}
                  type={'failure'}
                  onAlertClose={() => {
                    if (setFailure) {
                      setFailure(null)
                    }
                  }}
                />
              </div>
            )}
            <Formik
              enableReinitialize
              initialValues={{
                name: orgData?.name || invitedName,
                description: orgData?.description || '',
                countryId: orgData?.countryId ?? null,
                stateId: orgData?.stateId ?? null,
                cityId: orgData?.cityId ?? null,
                website: orgData?.website || '',
                logoFile: null,
                logoPreview: orgData?.logoUrl || '',
                logoUrl: orgData?.logoPreview || '',
              }}
              validationSchema={validationSchema}
              onSubmit={handleCreateAndContinue}
            >
              {({ errors, touched, setFieldValue, values }) => (
                <Form className="space-y-6">
                  <LogoUploader
                    logoPreview={logoPreview}
                    setLogoPreview={setLogoPreview}
                    setFieldValue={setFieldValue}
                    imgError={imgError}
                    setImgError={setImgError}
                    existingLogoUrl={orgData?.logoUrl ?? undefined}
                  />

                  <div>
                    <Label className="pb-4">
                      Organization Name{' '}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Field
                      as={Input}
                      name="name"
                      placeholder="Enter organization name"
                      readOnly={Boolean(invitedName)}
                    />
                    {invitedName ? (
                      <p className="text-muted-foreground mt-1 text-xs">
                        {invitationCopy.registration.lockedName}
                      </p>
                    ) : null}
                    {errors.name && touched.name && (
                      <p className="text-destructive mt-1 text-xs">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  {/* Description */}
                  <div>
                    <Label className="pb-4">
                      Description <span className="text-destructive">*</span>
                    </Label>
                    <Field
                      as={Input}
                      name="description"
                      placeholder="Enter organization description"
                    />
                    {errors.description && touched.description && (
                      <p className="text-destructive mt-1 text-xs">
                        {errors.description}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                      <Label className="pb-2">
                        Country <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        name="countryId"
                        value={
                          values.countryId ? values.countryId.toString() : ''
                        }
                        onValueChange={async (value) => {
                          const countryId = Number(value)
                          setSelectedCountryId(countryId)
                          setSelectedStateId(null)
                          setCities([])
                          setStates([])
                          setFieldValue('countryId', countryId)
                          setFieldValue('stateId', null)
                          setFieldValue('cityId', null)

                          if (countryId) {
                            await fetchStates(countryId)
                          }
                        }}
                      >
                        <SelectTrigger className="disabled:bg-muted flex h-10 w-full items-center justify-between border px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">
                          <SelectValue placeholder="Select country" />
                        </SelectTrigger>
                        <SelectContent className="max-h-[300px] overflow-scroll">
                          {countries.map((country) => (
                            <SelectItem
                              key={country.id}
                              value={country.id.toString()}
                            >
                              {country.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.countryId && touched.countryId && (
                        <p className="text-destructive mt-1 text-xs">
                          {errors.countryId}
                        </p>
                      )}
                    </div>

                    <div>
                      <Label className="pb-2">
                        State{' '}
                        {states.length > 0 && (
                          <span className="text-destructive">*</span>
                        )}
                      </Label>
                      <Select
                        value={values.stateId ? values.stateId.toString() : ''}
                        onValueChange={async (value) => {
                          const stateId = Number(value)
                          setSelectedStateId(stateId)
                          setFieldValue('stateId', stateId)
                          setFieldValue('cityId', null)

                          setCities([])

                          if (selectedCountryId && stateId) {
                            await fetchCities(selectedCountryId, stateId)
                          }
                        }}
                        disabled={!values.countryId}
                      >
                        <SelectTrigger className="disabled:bg-muted flex h-10 w-full items-center justify-between border px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">
                          <SelectValue placeholder="Select state" />
                        </SelectTrigger>
                        <SelectContent className="max-h-[300px] overflow-scroll">
                          {states.length > 0 ? (
                            states.map((state) => (
                              <SelectItem
                                key={state.id}
                                value={state.id.toString()}
                              >
                                {state.name}
                              </SelectItem>
                            ))
                          ) : (
                            <div className="text-muted-foreground px-3 py-2 text-sm">
                              No states available
                            </div>
                          )}
                        </SelectContent>
                      </Select>

                      {errors.stateId && touched.stateId && (
                        <p className="text-destructive mt-1 text-xs">
                          {errors.stateId}
                        </p>
                      )}
                    </div>

                    <div>
                      <Label className="pb-2">
                        City{' '}
                        {cities.length > 0 && (
                          <span className="text-destructive">*</span>
                        )}
                      </Label>
                      <Select
                        value={values.cityId ? values.cityId.toString() : ''}
                        onValueChange={(value) => {
                          const cityId = Number(value)
                          setFieldValue('cityId', cityId)
                        }}
                        disabled={!values.stateId}
                      >
                        <SelectTrigger className="disabled:bg-muted flex h-10 w-full items-center justify-between border px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50">
                          <SelectValue placeholder="Select city" />
                        </SelectTrigger>
                        <SelectContent className="max-h-[300px] overflow-scroll">
                          {cities.length > 0 ? (
                            cities.map((city) => (
                              <SelectItem
                                key={city.id}
                                value={city.id.toString()}
                              >
                                {city.name}
                              </SelectItem>
                            ))
                          ) : (
                            <div className="text-muted-foreground px-3 py-2 text-sm">
                              No cities available
                            </div>
                          )}
                        </SelectContent>
                      </Select>
                      {errors.cityId && touched.cityId && (
                        <p className="text-destructive mt-1 text-xs">
                          {errors.cityId}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Website */}
                  <div>
                    <Label className="pb-4">Website URL</Label>
                    <Field
                      as={Input}
                      name="website"
                      placeholder="https://example.com"
                    />
                    {errors.website && touched.website && (
                      <p className="text-destructive mt-1 text-xs">
                        {errors.website}
                      </p>
                    )}
                  </div>

                  <div className="mx-2 grid">
                    {isEditMode && (
                      <>
                        <div>
                          <div className="mt-2 mb-2 block text-sm font-medium">
                            <Label htmlFor="name" />
                          </div>
                          <Field
                            type="radio"
                            checked={isPublic === false}
                            onChange={() => setIsPublic(false)}
                            id="private"
                            name="private"
                          />
                          <span className="ml-2">Private</span>
                          <span className="block pl-6 text-sm">
                            Only the connected organization can see your
                            organization details
                          </span>
                        </div>
                        <div>
                          <div className="mt-2 mb-2 block text-sm font-medium">
                            <Label htmlFor="name" />
                          </div>
                          <Field
                            type="radio"
                            onChange={() => setIsPublic(true)}
                            checked={isPublic === true}
                            id="public"
                            name="public"
                          />
                          <span className="ml-2">Public</span>
                          <span className="block pl-6 text-sm">
                            Your profile and organization details can be seen by
                            everyone
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-between">
                    <Button
                      variant="secondary"
                      type="button"
                      onClick={() => {
                        setIsBackLoading(true)
                        hardNavigate('/dashboard')
                      }}
                      disabled={isBackLoading}
                    >
                      {isBackLoading ? <Loader /> : 'Cancel'}
                    </Button>

                    {!isEditMode ? (
                      <Button
                        type="submit"
                        disabled={
                          !values.name ||
                          !values.description ||
                          !values.countryId ||
                          (states.length > 0 && !values.stateId) ||
                          (cities.length > 0 && !values.cityId) ||
                          loading
                        }
                      >
                        {createLoading ? <Loader /> : 'Create Organization'}
                      </Button>
                    ) : (
                      <div className="flex">
                        <Button
                          type="button"
                          onClick={() => handleUpdateOrganization(values)}
                          disabled={
                            !values.name ||
                            !values.description ||
                            !values.countryId ||
                            (states.length > 0 && !values.stateId) ||
                            (cities.length > 0 && !values.cityId) ||
                            loading
                          }
                        >
                          {createLoading ? <Loader /> : 'Save'}
                        </Button>
                      </div>
                    )}
                  </div>
                </Form>
              )}
            </Formik>
          </Card>
        </div>
      )}
    </PageContainer>
  )
}
