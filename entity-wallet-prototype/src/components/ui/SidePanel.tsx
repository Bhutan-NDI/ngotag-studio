import { useId, type ReactNode } from "react";

import { Panel } from "./Panel";

/** One block of context in a page's side column: a short heading and what it says. */
export function SidePanel({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <Panel>
      <div role="group" aria-labelledby={id} className="relative z-[4] flex flex-col gap-3">
        <h2 id={id} className="m-0 font-display text-[15px] font-semibold text-strong">
          {title}
        </h2>
        {children}
      </div>
    </Panel>
  );
}

/** The paragraph a side panel is usually made of. */
export function SideText({ children }: { children: ReactNode }) {
  return <p className="m-0 text-[13.5px] leading-[1.65] text-muted">{children}</p>;
}
