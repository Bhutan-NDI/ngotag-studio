import type { ReactNode } from "react";

/**
 * The page body for a detail screen: a header that spans the width, a reading
 * column, and an optional right rail of context.
 *
 * WHY THIS EXISTS RATHER THAN A max-w ON EACH VIEW
 *
 * Every detail screen had grown its own `max-w-[780px]` / `[820px]` /
 * `[860px]` wrapper, left-aligned inside a 1600px shell. On a laptop that is
 * fine; on anything wider it puts the whole screen in the left third and
 * leaves half the window empty, which reads as an unfinished page rather than
 * as a deliberate measure. Three different caps also meant the same kind of
 * screen sat at three different widths as you clicked between them.
 *
 * Two rules, applied in one place:
 *
 *   1. The column is centred, so the empty space is a margin rather than a
 *      void on one side.
 *   2. Anything that is context rather than the task — who is offering, who
 *      is asking, the trust-registry standing — moves into a rail beside the
 *      column once there is room for one (900px of the page's own width,
 *      not the window's, so a side panel narrowing the page stacks it).
 *      Below that it stacks under the main column rather than
 *      above it: on a phone the task comes first and the context is
 *      something you scroll to, which is the right priority on a screen that
 *      can only show one thing at a time.
 *
 * With a rail, the two columns fill the page. The shell already stops at
 * 1600px, so a second, smaller cap here only left a wide monitor half empty.
 * The columns share the width in proportion, and that is what keeps a line
 * of text readable, so paragraphs inside them carry no `ch` cap of their
 * own: a line that stops short of its card reads as a mistake.
 */
export function DetailLayout({
  header,
  side,
  children,
  /** The reading column's cap when there is no rail. */
  width = 880,
  /** `detail` for one thing being read or decided; `list` gives rows more room. */
  split = "detail",
}: {
  header?: ReactNode;
  side?: ReactNode;
  children: ReactNode;
  width?: number | "full";
  split?: "detail" | "list";
}) {
  /* With a rail the two together fill the page; without one the single
     column is capped. Expressed as an inline max-width because the value is a
     prop — a Tailwind arbitrary value would have to be a literal. */
  const cap = side || width === "full" ? undefined : width;
  const columns =
    split === "list"
      ? "@min-[900px]:grid-cols-[minmax(0,2.2fr)_minmax(300px,1fr)]"
      : "@min-[900px]:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]";

  return (
    <div className="@container mx-auto flex w-full flex-col gap-5" style={{ maxWidth: cap }}>
      {header}
      {side ? (
        /* The rail appears when the page's own width has room for it, not the
           window's. Keyed to the viewport, the guided demo's side panel left
           a 1366px window with a 260px reading column beside a 380px rail,
           and the wallet scan card on the acceptance screen clipped. */
        <div className={`grid gap-5 @min-[900px]:items-start ${columns}`}>
          <div className="flex min-w-0 flex-col gap-5">{children}</div>
          {/* Sticky, because the rail is what you glance back at while
              working through the column — and short enough that it never
              needs to scroll on its own. */}
          <div className="flex min-w-0 flex-col gap-5 @min-[900px]:sticky @min-[900px]:top-[88px]">
            {side}
          </div>
        </div>
      ) : (
        <div className="flex min-w-0 flex-col gap-5">{children}</div>
      )}
    </div>
  );
}
