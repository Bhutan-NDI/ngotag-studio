import type { ReactNode } from "react";

import { Breadcrumb, type Crumb } from "./Breadcrumb";

interface PageHeaderProps {
  crumbs: Crumb[];
  title: string;
  /** One line under the title saying what the page is for. */
  subtitle?: ReactNode;
  /** Search fields, create buttons — anything that acts on the whole page. */
  actions?: ReactNode;
}

export function PageHeader({ crumbs, title, subtitle, actions }: PageHeaderProps) {
  const heading = (
    <h1 className="font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.025em] text-strong">{title}</h1>
  );
  return (
    <header className="flex flex-col gap-4">
      <Breadcrumb items={crumbs} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        {subtitle ? (
          <div className="flex flex-col gap-2">
            {heading}
            <p className="m-0 max-w-[64ch] text-[14px] leading-[1.6] text-muted">{subtitle}</p>
          </div>
        ) : (
          heading
        )}
        {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
      </div>
    </header>
  );
}
