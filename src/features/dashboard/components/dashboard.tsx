'use client'

import {
  IOrgAgent,
  IOrganisation,
} from '@/features/organization/components/interfaces/organization'
import React, { useCallback, useEffect, useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  getOrganisationCount,
  getOrganizationById,
} from '@/app/api/organization'
import {
  getUserEcosystemInvitations,
  getUserInvitations,
} from '@/app/api/Invitation'
import { useAppDispatch, useAppSelector } from '@/lib/hooks'
import {
  useIsPlatformAdmin,
  useSyncPlatformAdmin,
} from '@/lib/useOrgRoleAccess'

import { AccountReadyCard } from '@/features/signup/AccountReadyCard'
import { AlertComponent } from '@/components/AlertComponent'
import { AxiosResponse } from 'axios'
import { Tabs as BhutanndiTabs } from '@/components/bhutanndi/ui/Tabs'
import { Button } from '@/components/ui/button'
import { CreateWalletIcon } from '@/components/iconsSvg'
import { GradientButton } from '@/components/bhutanndi/ui/GradientButton'
import { Icon } from '@/components/bhutanndi/ui/icons'
import Loader from '@/components/Loader'
import { OrganizationDashboard } from '@/features/organization/components/OrganizationDashboard'
import OrganizationDetails from '@/features/organization/components/OrganizationDetails'
import PageContainer from '@/components/layout/page-container'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import { WaveBanner } from '@/components/bhutanndi/ui/WaveBanner'
import { apiStatusCodes } from '@/config/CommonConstant'
import { getEcosystemEnableStausApi } from '@/app/api/ecosystem'
import { hardNavigate } from '@/utils/navigation'
import { isBhutanndiTheme } from '@/lib/active-theme'
import { pathRoutes } from '@/config/pathRoutes'
import { setEcosystemEnableStatus } from '@/lib/ecosystemSlice'
import { setLedgerId } from '@/lib/orgSlice'

const initialPageState = {
  pageNumber: 1,
  pageSize: 10,
}

export default function Dashboard(): React.JSX.Element {
  const [walletData, setWalletData] = useState<IOrgAgent[]>([])
  const [walletLoading, setWalletLoading] = useState(true)
  const [informativeMessage, setInformativeMessage] = useState<string | null>(
    '',
  )
  const [hasOrganization, setHasOrganization] = useState<boolean>(false)
  const [organisationCount, setOrganisationCount] = useState<number | null>(
    null,
  )
  // Start the platform-admin lookup (shared with any other caller, so this
  // works in every theme and not only where the route guard is mounted), but
  // read the flag itself: it stays null if the lookup fails, whereas the
  // hook's own answer would count a failure as "not an admin".
  useSyncPlatformAdmin()
  const isPlatformAdmin = useIsPlatformAdmin()
  const [viewButton, setViewButton] = useState<boolean>(false)
  const [ecoMessage, setEcoMessage] = useState<string | null>('')
  const [activeTab, setActiveTab] = useState('Overview')
  const [orgData, setOrgData] = useState<IOrganisation | null>(null)
  const [isWalletSetupLoading, setIsWalletSetupLoading] =
    useState<boolean>(false)
  const orgId = useAppSelector((state) => state?.organization.orgId)

  const dispatch = useAppDispatch()
  // state.profile.firstName is only ever populated by the (currently
  // disabled) passkey sign-in flow; the normal password flow never
  // dispatches it. state.user.userInfo.firstName is the slice UserNav
  // (the topbar account menu) actually fetches into on every login via its
  // own getUserProfile call, so it's the reliable source here too.
  const firstName = useAppSelector((state) => state.user.userInfo.firstName)

  const getAllInvitations = useCallback(async (): Promise<void> => {
    try {
      const response = await getUserInvitations(
        initialPageState.pageNumber,
        initialPageState.pageSize,
        '',
      )
      const { data } = response as AxiosResponse

      if (data?.statusCode === apiStatusCodes.API_STATUS_SUCCESS) {
        const invitationList = data?.data?.invitations
        if (invitationList.length > 0) {
          setInformativeMessage(
            'You have received invitations to join organization',
          )
          setViewButton(true)
        }
      }
    } catch (err) {
      console.error('An unexpected error occurred', err)
    }
  }, [])

  const getAllEcosystemInvitations = useCallback(async (): Promise<void> => {
    if (!orgId) {
      return
    }
    try {
      const response = await getUserEcosystemInvitations(
        initialPageState.pageNumber,
        initialPageState.pageSize,
        '',
        orgId,
      )
      const { data } = response as AxiosResponse

      if (data?.statusCode === apiStatusCodes.API_STATUS_SUCCESS) {
        const pendingInvitations = data?.data?.invitations?.filter(
          (invitation: { status: string }) => invitation.status === 'pending',
        )

        if (pendingInvitations?.length > 0) {
          setEcoMessage('You have received invitation to join ecosystem ')
          setViewButton(true)
        }
      }
    } catch (err) {
      console.error('An unexpected error occurred.', err)
    }
  }, [orgId])

  const getEcosystemEnableStatus = useCallback(async (): Promise<void> => {
    try {
      const response = await getEcosystemEnableStausApi()
      const { data } = response as AxiosResponse
      dispatch(setEcosystemEnableStatus(data?.data ?? false))
    } catch (error) {
      console.error('failed to fetch ecosystem status', error)
    }
  }, [dispatch])

  const fetchOrganizationDetails = useCallback(async (): Promise<void> => {
    if (!orgId) {
      setHasOrganization(false)
      setWalletData([])
      setWalletLoading(false)
      return
    }

    setHasOrganization(true)
    setWalletLoading(true)
    try {
      const response = await getOrganizationById(orgId)
      const { data } = response as AxiosResponse

      if (data?.statusCode === apiStatusCodes.API_STATUS_SUCCESS) {
        const orgAgentsList = data?.data?.org_agents || []
        setWalletData(orgAgentsList)

        const firstLedgerId = orgAgentsList[0]?.ledgers?.id
        if (firstLedgerId) {
          dispatch(setLedgerId(firstLedgerId))
        }
      }
    } catch (error) {
      console.error('Error fetching organization:', error)
      setWalletData([])
    } finally {
      setWalletLoading(false)
    }
  }, [orgId, dispatch])

  useEffect(() => {
    void getEcosystemEnableStatus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    void getAllInvitations()
    void getAllEcosystemInvitations()
  }, [getAllInvitations, getAllEcosystemInvitations])

  useEffect(() => {
    if (orgId) {
      fetchOrganizationDetails()
    } else {
      setWalletLoading(false)
    }
  }, [orgId, fetchOrganizationDetails])

  // How many organisations the user belongs to; null until known.
  useEffect(() => {
    if (orgId) {
      return undefined
    }
    let cancelled = false
    const loadOrganisationCount = async (): Promise<void> => {
      const count = await getOrganisationCount()
      if (!cancelled) {
        setOrganisationCount(count)
      }
    }
    void loadOrganisationCount()
    return () => {
      cancelled = true
    }
  }, [orgId])

  const handleCreateWallet = (): void => {
    if (!orgId) {
      setIsWalletSetupLoading(false)
      return
    }

    setIsWalletSetupLoading(true)
    hardNavigate(`/wallet-setup?orgId=${encodeURIComponent(orgId)}`)
  }

  const [currentWallet] = walletData || []

  // SCR-ONB-05 — an account with no organisation can do nothing yet; say so
  // and offer the one next step instead of an empty-looking dashboard. Only
  // once it is known: no organisation selected is not the same as having none
  // (an org member before one is picked, a platform admin), and while the
  // lookups are still out, or have failed, the dashboard stays.
  const showAccountReady =
    !walletLoading &&
    !hasOrganization &&
    organisationCount === 0 &&
    isPlatformAdmin === false

  let walletSection: React.ReactNode = null

  if (walletLoading) {
    walletSection = (
      <div className="flex justify-center py-8">
        <Loader />
      </div>
    )
  } else if (!hasOrganization) {
    // SCR-ONB-05: the account-ready card below replaces the whole dashboard.
    walletSection = null
  } else if (walletData.length === 0) {
    walletSection = isBhutanndiTheme() ? (
      <Panel className="mb-6">
        <div className="relative z-[4] flex flex-col items-center justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-col items-start">
            <h3 className="font-display text-bhutanndi-strong text-[17px] leading-[1.25] font-semibold tracking-[-0.01em]">
              Wallet lets you create schemas and credential definitions
            </h3>
            <p className="text-bhutanndi-muted mt-2 text-[13.5px] leading-[1.6]">
              Please create a wallet for your organization to issue and verify
              credentials.
            </p>
          </div>
          <GradientButton
            disabled={isWalletSetupLoading}
            onClick={handleCreateWallet}
            className="min-w-[180px]"
          >
            {isWalletSetupLoading && <Loader />}
            Setup Your Wallet
            <Icon name="wallet" size={16} strokeWidth={2} />
          </GradientButton>
        </div>
      </Panel>
    ) : (
      <div className="relative mb-6 flex min-h-[150px] flex-col justify-center overflow-hidden rounded-md bg-[url('/images/bg-lightwallet.png')] bg-cover bg-center bg-no-repeat p-6 shadow-sm dark:bg-[url('/images/bg-darkwallet.png')] dark:bg-cover">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-col items-start">
            <h3 className="text-xl font-semibold">
              Wallet lets you create schemas and credential definitions
            </h3>
            <p className="mt-2 text-sm">
              Please create a wallet for your organization to issue and verify
              credentials.
            </p>
          </div>
          <Button
            disabled={isWalletSetupLoading}
            onClick={handleCreateWallet}
            className="min-w-[180px]"
          >
            {isWalletSetupLoading && <Loader />}
            Setup Your Wallet
            <CreateWalletIcon />
          </Button>
        </div>
      </div>
    )
  } else if (currentWallet?.orgDid) {
    walletSection = isBhutanndiTheme() ? (
      <Panel className="mb-6">
        <div className="relative z-[4] flex flex-col items-start">
          <h3 className="font-display text-bhutanndi-strong text-[17px] leading-[1.25] font-semibold tracking-[-0.01em]">
            Wallet Details
          </h3>
          <p className="text-bhutanndi-muted mt-2 text-[13.5px] leading-[1.6]">
            DID is already created for your organization.
          </p>
        </div>
      </Panel>
    ) : (
      <div className="relative mb-6 flex min-h-[150px] flex-col justify-center overflow-hidden rounded-md bg-[url('/images/bg-lightwallet.png')] bg-cover bg-center bg-no-repeat p-6 shadow-sm dark:bg-[url('/images/bg-darkwallet.png')] dark:bg-cover">
        <div className="flex flex-col items-start">
          <h3 className="text-xl font-semibold">Wallet Details</h3>
          <p className="mt-2 text-sm">
            DID is already created for your organization.
          </p>
        </div>
      </div>
    )
  } else {
    walletSection = isBhutanndiTheme() ? (
      <Panel className="mb-6">
        <div className="relative z-[4] flex flex-col items-center justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-col items-start">
            <h3 className="font-display text-bhutanndi-strong text-[17px] leading-[1.25] font-semibold tracking-[-0.01em]">
              Setup your DID
            </h3>
            <p className="text-bhutanndi-muted mt-2 text-[13.5px] leading-[1.6]">
              Your wallet is ready! Now set up a DID for issuing and verifying
              credentials.
            </p>
          </div>
          <GradientButton
            onClick={() =>
              hardNavigate(`/create-did?orgId=${encodeURIComponent(orgId)}`)
            }
            className="min-w-[180px]"
          >
            Setup Your DID
            <Icon name="key" size={16} strokeWidth={2} />
          </GradientButton>
        </div>
      </Panel>
    ) : (
      <div className="relative mb-6 flex min-h-[150px] flex-col justify-center overflow-hidden rounded-md bg-[url('/images/bg-lightwallet.png')] bg-cover bg-center bg-no-repeat p-6 shadow-sm dark:bg-[url('/images/bg-darkwallet.png')] dark:bg-cover">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-col items-start">
            <h3 className="text-xl font-semibold">Setup your DID</h3>
            <p className="mt-2 text-sm">
              Your wallet is ready! Now set up a DID for issuing and verifying
              credentials.
            </p>
          </div>
          <Button
            onClick={() =>
              hardNavigate(`/create-did?orgId=${encodeURIComponent(orgId)}`)
            }
            className="min-w-[180px]"
          >
            Setup Your DID
            <CreateWalletIcon />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <PageContainer>
      <div className="flex min-w-0 flex-1 flex-col">
        {(informativeMessage || ecoMessage) && (
          <div className="mb-4 flex flex-col space-y-4">
            {informativeMessage && (
              <AlertComponent
                message={informativeMessage}
                type="warning"
                viewButton={viewButton}
                path={pathRoutes.users.orgInvitations}
                onAlertClose={() => setInformativeMessage('')}
              />
            )}
            {ecoMessage && (
              <AlertComponent
                message={ecoMessage}
                type="warning"
                viewButton={viewButton}
                path={`${process.env.NEXT_PUBLIC_ECOSYSTEM_FRONT_END_URL}${pathRoutes.users.dashboard}`}
                onAlertClose={() => setEcoMessage('')}
              />
            )}
          </div>
        )}

        {showAccountReady ? (
          <AccountReadyCard />
        ) : (
          <>
            {isBhutanndiTheme() ? (
              <div className="mb-6">
                <WaveBanner
                  eyebrow="— Dashboard"
                  title={
                    <>
                      Welcome back,{' '}
                      <span className="ndi-wave-text ndi-wave-tight">
                        {firstName}
                      </span>
                    </>
                  }
                  lead={
                    hasOrganization
                      ? 'Issue and verify credentials for your organization.'
                      : 'Create an organization to start issuing and verifying credentials.'
                  }
                  action={
                    hasOrganization ? (
                      <GradientButton
                        onClick={() =>
                          hardNavigate(pathRoutes.organizations.Issuance.issue)
                        }
                      >
                        <Icon name="issue" size={17} strokeWidth={1.8} />
                        Issue credential
                      </GradientButton>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-bold tracking-tight">
                  Hi, Welcome {firstName} 👋
                </h2>
              </div>
            )}
            {walletSection}

            {isBhutanndiTheme() ? (
              // min-w-0 on both wrappers: without it, a flex item's default
              // min-width:auto means it won't shrink below its content's natural
              // width even when that content (the Wallet tab's wallet/DID
              // DataTable) has its own overflow-x-auto scroller — so the wide
              // table was forcing this whole flex-col wider, stretching the
              // WaveBanner/wallet-status Panel siblings above it along with it
              // (align-items: stretch) the moment the Wallet tab mounted.
              <div className="w-full min-w-0">
                <BhutanndiTabs
                  label="Dashboard sections"
                  active={activeTab}
                  onChange={(id) => {
                    if (id !== 'Wallet' || walletData.length !== 0) {
                      setActiveTab(id)
                    }
                  }}
                  tabs={[
                    { id: 'Overview', label: 'Overview', icon: 'dashboard' },
                    { id: 'Wallet', label: 'Wallet', icon: 'wallet' },
                  ]}
                />
                <div className="mt-4 min-w-0">
                  {activeTab === 'Overview' && (
                    <OrganizationDashboard
                      orgId={orgId}
                      setOrgDataForDetails={setOrgData}
                    />
                  )}
                  {activeTab === 'Wallet' && (
                    <OrganizationDetails
                      orgData={orgData}
                      setActiveTab={setActiveTab}
                    />
                  )}
                </div>
              </div>
            ) : (
              <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="w-full"
              >
                <TabsList>
                  <TabsTrigger value="Overview" className="relative">
                    Overview
                  </TabsTrigger>
                  <TabsTrigger
                    value="Wallet"
                    disabled={walletData.length === 0}
                  >
                    Wallet
                  </TabsTrigger>
                </TabsList>
                <TabsContent
                  value="Overview"
                  className="mt-2 space-y-4 rounded-md border"
                >
                  <OrganizationDashboard
                    orgId={orgId}
                    setOrgDataForDetails={setOrgData}
                  />
                </TabsContent>
                <TabsContent
                  value="Wallet"
                  className="mt-2 space-y-4 rounded-md border p-4"
                >
                  <OrganizationDetails
                    orgData={orgData}
                    setActiveTab={setActiveTab}
                  />
                </TabsContent>
              </Tabs>
            )}
          </>
        )}
      </div>
    </PageContainer>
  )
}
