import type { ReactNode } from "react";

import { Icon } from "@/components/ui/icons";
import { SAMPLE_NOTE } from "@/lib/bicma";

/** Part of the first release, but it goes live after what the showcase covers (EW-FRP §3). */
export function Release2Tag() {
  return (
    <span className="inline-flex flex-none items-center rounded-full border border-grid px-2.5 py-1 text-[11.5px] font-medium leading-none text-muted">
      Later stage
    </span>
  );
}

/** The licence fields are ours until BICMA sends its own. */
export function SampleNote({ children }: { children?: ReactNode }) {
  return (
    <p className="m-0 flex items-start gap-2 text-[12.5px] leading-[1.55] text-muted">
      <Icon name="info" size={13} strokeWidth={2} className="mt-[3px] flex-none text-faint" />
      <span>{children ?? SAMPLE_NOTE}</span>
    </p>
  );
}

/** A term and its value, the way the designation screens list facts. */
export function Facts({ rows }: { rows: { term: string; value: ReactNode }[] }) {
  return (
    <dl className="@container m-0 flex flex-col">
      {rows.map((r, i) => (
        <div
          key={r.term}
          className={`grid gap-0.5 py-2.5 @min-[440px]:grid-cols-[minmax(0,170px)_minmax(0,1fr)] @min-[440px]:items-baseline @min-[440px]:gap-5 ${
            i > 0 ? "border-t border-subtle" : ""
          }`}
        >
          <dt className="text-[12.5px] text-faint">{r.term}</dt>
          <dd className="m-0 min-w-0 break-words text-[13.5px] text-body">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
