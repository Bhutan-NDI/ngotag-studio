'use client'

import {
  ndiSupportEmail,
  ndiSupportPhone,
  ndiVideoGuideUrl,
  confirmIdentityText as t,
  walletStoreLinks,
} from '@/features/identity/strings'

import { CornerBrackets } from '@/components/modal/QrScanDialogParts'
import { Icon } from '@/components/bhutanndi/ui/icons'
import QRCode from 'react-qr-code'
import React from 'react'
import { dzongkhaDisplayStack } from '@/lib/dzongkha-font'
import { getActiveQrMarkPath } from '@/lib/active-theme'

const c = t.scanCard

/* The card follows the theme; the mint is the theme's accent. */
const CARD_BG = 'var(--bhutanndi-surface-sunken)'
const NDI_MINT = 'var(--bhutanndi-accent)'
const ON_MINT = '#0b1f17'

/** The wallet's scan button, drawn inline in step 2. */
function ScanGlyph(): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      className="mx-1 inline-flex h-[26px] w-[26px] translate-y-[6px] items-center justify-center rounded-full"
      style={{ background: NDI_MINT, color: ON_MINT }}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-3.5 w-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      >
        <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10" />
      </svg>
    </span>
  )
}

function StoreBadge({
  href,
  top,
  name,
  apple,
}: {
  href: string
  top: string
  name: string
  apple?: boolean
}): React.JSX.Element {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${top} ${name}`}
      className="inline-flex min-h-[52px] items-center gap-2.5 rounded-[10px] border border-white/25 bg-black px-3.5 py-1.5 text-left text-white hover:border-white/50"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-7 w-7 flex-none"
        fill="currentColor"
      >
        {apple ? (
          <path d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.5-1-2.5-3.8zM14.1 5.8c.6-.8 1.1-1.8 1-2.8-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.7-1 2.7 1 .1 2-.5 2.7-1.3z" />
        ) : (
          <path d="M4.2 2.4c-.3.3-.4.7-.4 1.2v16.8c0 .5.1.9.4 1.2l9.3-9.6-9.3-9.6zm10.6 8.3 2.6-2.7-10.8-6.2c-.4-.2-.8-.3-1.1-.2l9.3 9.1zm0 2.6-9.3 9.1c.3.1.7 0 1.1-.2l10.8-6.2-2.6-2.7zm5.5-3.6-2.9-1.7-2.9 3 2.9 3 2.9-1.7c.9-.5.9-2.1 0-2.6z" />
        )}
      </svg>
      <span className="flex flex-col leading-none">
        <span className="text-[10px] tracking-[0.02em]">{top}</span>
        <span className="mt-1 text-[19px] font-medium tracking-[-0.01em]">
          {name}
        </span>
      </span>
    </a>
  )
}

/**
 * The NDI scan card shown while the request waits to be scanned: the QR code
 * with the NDI mark, how to scan it, where to get the wallet, and Bhutan NDI
 * support. Every word comes from ../strings.
 */
export function NdiScanCard({
  proofRequestURL,
  mock,
  dimmed,
}: {
  proofRequestURL: string
  /** Mock data: say the code does not work. */
  mock?: boolean
  /** Already scanned: the code is faded, as it no longer needs scanning. */
  dimmed?: boolean
}): React.JSX.Element {
  return (
    <section
      aria-label={`${c.titleBefore}${c.titleBrand}${c.titleAfter}`}
      className="border-bhutanndi-grid text-bhutanndi-body flex w-full flex-col items-center gap-6 rounded-[28px] border px-5 py-8 text-center sm:px-7"
      style={{ background: CARD_BG }}
    >
      <h2
        className={`${dzongkhaDisplayStack} text-bhutanndi-strong m-0 text-[20px] leading-[1.3] font-semibold`}
      >
        {c.titleBefore}
        <span style={{ color: NDI_MINT }}>{c.titleBrand}</span>
        {c.titleAfter}
      </h2>

      <div className="flex flex-col items-center gap-3">
        {/* The QR frame used across Studio (QrScanDialog): white, green corner brackets, the NDI mark. */}
        <div
          className="relative flex h-[244px] w-[244px] max-w-full shrink-0 items-center justify-center rounded-[18px] bg-white p-[18px] transition-opacity"
          style={{
            opacity: dimmed ? 0.35 : 1,
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.6), 0 6px 22px color-mix(in srgb, var(--primary) 10%, transparent), 0 0 40px color-mix(in srgb, var(--primary) 8%, transparent)',
          }}
        >
          <CornerBrackets />
          <QRCode
            value={proofRequestURL}
            level="H"
            size={208}
            fgColor="#0F0F1D"
            bgColor="#ffffff"
            style={{ height: 'auto', maxWidth: '100%', width: '100%' }}
            aria-label={t.qrLabel}
            role="img"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ filter: 'drop-shadow(0 2px 12px rgba(12,12,26,0.20))' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a small static mark */}
            <img
              src={getActiveQrMarkPath()}
              alt=""
              className="h-[58px] w-[58px] object-contain"
            />
          </div>
        </div>
        {mock ? (
          <p className="text-bhutanndi-faint m-0 text-[13px]">
            {c.mockCaption}
          </p>
        ) : null}
      </div>

      <ol className="text-bhutanndi-muted m-0 flex list-decimal flex-col gap-2 pl-6 text-left text-[15px] leading-[1.6]">
        <li>{c.stepOpen}</li>
        <li>
          {c.stepScanBefore}
          <ScanGlyph />
          {c.stepScanAfter}
        </li>
      </ol>

      {ndiVideoGuideUrl ? (
        <a
          href={ndiVideoGuideUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center gap-3 rounded-full border-2 px-8 py-2 text-[15.5px] font-medium"
          style={{ borderColor: NDI_MINT, color: NDI_MINT }}
        >
          {c.videoGuide}
          <span
            aria-hidden="true"
            className="flex h-6 w-6 items-center justify-center rounded-full"
            style={{ background: NDI_MINT }}
          >
            <svg
              viewBox="0 0 10 10"
              className="ml-0.5 h-2.5 w-2.5"
              fill="var(--bhutanndi-surface-card)"
            >
              <path d="M2 1l7 4-7 4z" />
            </svg>
          </span>
        </a>
      ) : null}

      <div className="flex flex-col items-center gap-4">
        <p className="text-bhutanndi-muted m-0 text-[15px]">
          {c.noWallet}{' '}
          <span className="font-semibold" style={{ color: NDI_MINT }}>
            {c.downloadNow}
          </span>
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <StoreBadge
            href={walletStoreLinks.googlePlay}
            top={c.googlePlayTop}
            name={c.googlePlayName}
          />
          <StoreBadge
            href={walletStoreLinks.appStore}
            top={c.appStoreTop}
            name={c.appStoreName}
            apple
          />
        </div>
      </div>

      <div className="flex flex-col items-center gap-2.5">
        <p
          className="m-0 text-[15.5px] font-semibold"
          style={{ color: NDI_MINT }}
        >
          {c.getSupport}
        </p>
        <p className="text-bhutanndi-body m-0 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[15px]">
          <a
            href={`mailto:${ndiSupportEmail}`}
            aria-label={`${c.emailSupport}: ${ndiSupportEmail}`}
            className="inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline"
          >
            <Icon
              name="mail"
              size={17}
              strokeWidth={1.8}
              style={{ color: NDI_MINT }}
            />
            {ndiSupportEmail}
          </a>
          <a
            href={`tel:${ndiSupportPhone}`}
            aria-label={`${c.callSupport}: ${ndiSupportPhone}`}
            className="inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-[17px] w-[17px]"
              fill="none"
              stroke={NDI_MINT}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
            </svg>
            {ndiSupportPhone}
          </a>
        </p>
      </div>
    </section>
  )
}
