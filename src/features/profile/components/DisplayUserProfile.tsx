'use client'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Edit, Mail } from 'lucide-react'
import React, { useMemo } from 'react'

import { AvatarBadge } from '@/components/bhutanndi/ui/AvatarBadge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/bhutanndi/ui/EmptyState'
import { Icon } from '@/components/bhutanndi/ui/icons'
import { IdentityStatusLine } from '@/features/identity/components/IdentityStatusLine'
import { Panel } from '@/components/bhutanndi/ui/Panel'
import RecentActivity from '@/features/dashboard/components/RecentActivity'
import { getRandomAvatarColor } from '@/utils/avatarColors'
import { isBhutanndiTheme } from '@/lib/active-theme'

interface OrgRole {
  name: string
}

interface Organisation {
  id: string
  name: string
  logoUrl?: string | null
}

interface UserOrgRole {
  id: string
  orgRole: OrgRole
  orgId: string
  organisation: Organisation
}

interface DisplayUserProfileInfo {
  profileImg?: string | null
  firstName?: string
  lastName?: string
  username?: string
  email?: string
  userOrgRoles?: UserOrgRole[]
  /** From GET /users/profile (ngotag-platform#157); absent until that ships. */
  isIdentityConfirmed?: boolean
  isRootAccount?: boolean
  isPlatformAdmin?: boolean
}

interface IDisplayUserProfileProps {
  toggleEditProfile: () => void
  userProfileInfo: DisplayUserProfileInfo
}

const DisplayUserProfile = ({
  toggleEditProfile,
  userProfileInfo,
}: IDisplayUserProfileProps): React.JSX.Element => {
  const bhutanndi = isBhutanndiTheme()

  const roles = useMemo(() => {
    const map: Record<string, string[]> = {}

    userProfileInfo?.userOrgRoles?.forEach((val) => {
      if (val?.orgId) {
        map[val.orgId] ??= []
        if (!map[val.orgId].includes(val.orgRole.name)) {
          map[val.orgId].push(val.orgRole.name)
        }
      }
    })

    return map
  }, [userProfileInfo])

  const orgPresent = useMemo(() => {
    const roles = userProfileInfo?.userOrgRoles || []
    const uniqueOrgsMap = new Map<string, UserOrgRole>()

    roles.forEach((role) => {
      if (role.organisation && !uniqueOrgsMap.has(role.organisation.id)) {
        uniqueOrgsMap.set(role.organisation.id, role)
      }
    })

    return Array.from(uniqueOrgsMap.values())
  }, [userProfileInfo])

  const ownedCount =
    userProfileInfo?.userOrgRoles?.filter(
      (role) => role.orgRole.name === 'owner',
    ).length || 0
  const memberCount =
    userProfileInfo?.userOrgRoles?.filter(
      (role) => role.orgRole.name === 'member',
    ).length || 0

  const fullName = `${userProfileInfo?.firstName ?? ''} ${
    userProfileInfo?.lastName ?? ''
  }`.trim()

  const orgTiles = orgPresent.map((role) => {
    const { bg, text } = getRandomAvatarColor(role.organisation.name)
    return (
      <Card
        key={role.id}
        className="inline-flex min-w-0 items-center gap-1 border px-3 py-2 text-xs font-medium"
      >
        {role.organisation.logoUrl ? (
          <img
            src={role.organisation.logoUrl}
            alt={role.organisation.name}
            className="h-12 w-12 shrink-0 rounded-full object-cover"
          />
        ) : (
          <Avatar className="h-12 w-12 shrink-0">
            <AvatarFallback className={`${bg} ${text} text-xs font-bold`}>
              {role.organisation.name.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        )}
        <div className="min-w-0">
          <span className="block pl-2 text-base break-words">
            {role.organisation.name}
          </span>
          <div className="pl-2">
            <b>Role</b> : {roles[role.orgId]?.join(', ') ?? ''}
          </div>
        </div>
      </Card>
    )
  })

  if (bhutanndi) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Panel className="relative col-span-1 flex flex-col items-center gap-4 text-center">
            <button
              type="button"
              onClick={toggleEditProfile}
              aria-label="Edit profile"
              className="ndi-navrow absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-[10px]"
              data-active="0"
            >
              <Icon name="edit" size={16} strokeWidth={1.8} />
            </button>

            <AvatarBadge
              src={userProfileInfo?.profileImg}
              name={fullName || userProfileInfo?.email}
              size={112}
            />

            <div>
              <h2 className="font-display text-bhutanndi-strong max-w-full text-2xl font-bold break-all">
                {fullName || userProfileInfo?.username || 'Unnamed user'}
              </h2>
              <p className="text-bhutanndi-muted text-sm">
                {userProfileInfo?.username}
              </p>
              <p className="text-bhutanndi-muted flex min-w-0 flex-wrap items-center justify-center gap-1 text-sm break-all">
                <Icon name="mail" size={14} strokeWidth={1.8} />
                {userProfileInfo?.email}
              </p>
              <div className="mt-2 flex justify-center">
                <IdentityStatusLine flags={userProfileInfo} bhutanndi />
              </div>
            </div>

            {/* Stats */}
            <div className="border-bhutanndi-grid text-bhutanndi-muted mt-2 grid w-full grid-cols-2 gap-4 border-t pt-4 text-sm">
              <div className="text-center">
                <p className="text-bhutanndi-strong text-lg font-semibold">
                  {ownedCount}
                </p>
                <p>Organizations Owned</p>
              </div>
              <div className="text-center">
                <p className="text-bhutanndi-strong text-lg font-semibold">
                  {memberCount}
                </p>
                <p>Member Organizations</p>
              </div>
            </div>
          </Panel>

          <div className="min-w-0 lg:col-span-2">
            <RecentActivity />
          </div>
        </div>

        <Panel>
          {orgPresent && orgPresent.length > 0 ? (
            <>
              <h3 className="font-display text-bhutanndi-strong mb-4 text-lg font-semibold">
                Organizations Associated
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {orgTiles}
              </div>
            </>
          ) : (
            <EmptyState
              icon="building"
              title="No Organization"
              message="Get started by creating a new organization."
            />
          )}
        </Panel>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="relative col-span-1 flex flex-col items-center space-y-4 p-6 text-center shadow">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleEditProfile}
            className="absolute top-4 right-4"
          >
            <Edit className="h-4 w-4" />
          </Button>
          {userProfileInfo?.profileImg ? (
            <img
              src={userProfileInfo.profileImg}
              alt="Profile"
              className="h-28 w-28 rounded-full object-cover"
            />
          ) : (
            <Avatar className="h-28 w-28">
              <AvatarImage src="" alt={userProfileInfo?.email || 'Unknown'} />
              <AvatarFallback className="text-2xl">
                {userProfileInfo?.firstName?.[0]?.toUpperCase() ||
                  userProfileInfo?.lastName?.[0]?.toUpperCase() ||
                  '?'}
              </AvatarFallback>
            </Avatar>
          )}

          <div>
            <h2 className="max-w-full text-2xl font-bold break-all">
              {userProfileInfo?.firstName} {userProfileInfo?.lastName}
            </h2>
            <p className="text-muted-foreground text-sm">
              {userProfileInfo?.username}
            </p>
            <p className="text-muted-foreground flex min-w-0 flex-wrap items-center justify-center gap-1 text-sm break-all">
              <Mail className="h-4 w-4" />
              {userProfileInfo?.email}
            </p>
            <div className="mt-2 flex justify-center">
              <IdentityStatusLine flags={userProfileInfo} bhutanndi={false} />
            </div>
          </div>

          {/* Stats */}
          <div className="text-muted-foreground mt-2 grid w-full grid-cols-2 gap-4 text-sm">
            <div className="text-center">
              <p className="text-lg font-semibold">{ownedCount}</p>
              <p>Organizations Owned</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-semibold">{memberCount}</p>
              <p>Member Organizations</p>
            </div>
          </div>
        </Card>

        <div className="min-w-0 lg:col-span-2">
          <RecentActivity />
        </div>
      </div>

      <Card className="p-6">
        {orgPresent && orgPresent.length > 0 ? (
          <>
            <h3 className="mb-4 text-lg font-semibold">
              Organizations Associated
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {orgTiles}
            </div>
          </>
        ) : (
          <div className="text-center">
            <div className="mb-2 text-2xl font-bold">No Organization</div>
            <p className="text-sm">
              Get started by creating a new organization.
            </p>
          </div>
        )}
      </Card>
    </div>
  )
}

export default DisplayUserProfile
