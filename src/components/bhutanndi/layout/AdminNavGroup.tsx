'use client'

import { Icon, type IconName } from '@/components/bhutanndi/ui/icons'
import Link from 'next/link'
import React from 'react'

const ADMIN_GROUP_TITLE = 'NDI administration'

export interface AdminNavLink {
  label: string
  href: string
  icon: IconName
}

interface AdminNavGroupProps {
  links: AdminNavLink[]
  /** An item that sits just below the group, outside it. */
  standalone?: AdminNavLink
  open: boolean
  holdsCurrent: boolean
  onToggle: () => void
  onNavigate?: () => void
  isCurrent: (href: string) => boolean
}

/**
 * The prototype keeps every NDI-administrator page under one collapsible
 * "NDI administration" menu rather than as loose items.
 */
export function AdminNavGroup({
  links,
  standalone,
  open,
  holdsCurrent,
  onToggle,
  onNavigate,
  isCurrent,
}: AdminNavGroupProps): React.JSX.Element {
  return (
    <>
      <div>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="ndi-navrow font-display flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[13.5px] font-medium"
          data-active={holdsCurrent && !open ? '1' : '0'}
        >
          <Icon
            name="shieldCheck"
            size={18}
            strokeWidth={1.7}
            className="flex-none"
          />
          <span className="flex-1">{ADMIN_GROUP_TITLE}</span>
          <Icon
            name="chevronDown"
            size={14}
            strokeWidth={2}
            className="ease-bhutanndi flex-none opacity-60 transition-transform duration-200"
            style={{ transform: `rotate(${open ? 180 : 0}deg)` }}
          />
        </button>

        {open ? (
          <div className="mt-0.5 flex flex-col gap-0.5 pb-1 pl-[22px]">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={onNavigate}
                aria-current={isCurrent(link.href) ? 'page' : undefined}
                className="ndi-navrow font-display flex items-center gap-2.5 rounded-[9px] px-3 py-2 text-[13px] font-medium"
                data-active={isCurrent(link.href) ? '1' : '0'}
              >
                <Icon
                  name={link.icon}
                  size={16}
                  strokeWidth={1.7}
                  className="flex-none"
                />
                {link.label}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      {standalone ? (
        <Link
          href={standalone.href}
          onClick={onNavigate}
          aria-current={isCurrent(standalone.href) ? 'page' : undefined}
          className="ndi-navrow font-display flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-[13.5px] font-medium"
          data-active={isCurrent(standalone.href) ? '1' : '0'}
        >
          <Icon
            name={standalone.icon}
            size={18}
            strokeWidth={1.7}
            className="flex-none"
          />
          {standalone.label}
        </Link>
      ) : null}
    </>
  )
}
