"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { cn } from "../../lib/utils.js";

const DEFAULT_MONTHS = 12;
const WEEKS_PER_MONTH = 365.25 / 12 / 7;
const GAP = 2;
const GUTTER = 30; // weekday label column (px)
const MIN_CELL = 6;
const FALLBACK_CELL = 9; // used only when the card is too narrow to fit the year

const weeksFor = (months) => Math.max(1, Math.ceil(months * WEEKS_PER_MONTH));

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAY_NAMES = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

/* Monochrome ramp — black on light, white on dark.
   Level 0 stays transparent so the page shows through. */
const RAMP_VAR = (level) => `var(--gh-l${level})`;

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function describeDay({ count, date }) {
  const noun = count === 1 ? "contribution" : "contributions";
  let d = date;
  try {
    d = DATE_FORMAT.format(new Date(`${date}T00:00:00`));
  } catch {}
  return `${count} ${noun} on ${d}`;
}

const CALENDAR_API = "https://github-contributions-api.jogruber.de/v4";

async function fetchCalendar(login) {
  const res = await fetch(`${CALENDAR_API}/${login}?y=last`);
  if (!res.ok) return null;
  const days = (await res.json())?.contributions ?? [];
  if (!days.length) return null;
  const start = days.findIndex(
    (day) => new Date(`${day.date}T00:00:00Z`).getUTCDay() === 0,
  );
  return days.slice(start < 0 ? 0 : start).map((day) => ({
    date: day.date,
    count: day.count ?? 0,
    level: Math.min(4, Math.max(0, day.level ?? 0)),
  }));
}

function emptyDays(weeks) {
  const today = new Date();
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (weeks * 7 - 1 - i));
    return { date: date.toISOString().slice(0, 10), count: 0, level: 0 };
  });
}

function toWeeks(contributions) {
  const weeks = [];
  for (let i = 0; i < contributions.length; i += 7) {
    weeks.push(contributions.slice(i, i + 7));
  }
  // pad the last column so every week is 7 rows tall
  const last = weeks[weeks.length - 1];
  if (last && last.length < 7) {
    while (last.length < 7) last.push(null);
  }
  return weeks;
}

function toMonthLabels(weeks) {
  const labels = weeks.map(() => null);
  const monthAt = (index) => weeks[index]?.find(Boolean)?.date.slice(5, 7);
  let start = 0;
  for (let i = 1; i <= weeks.length; i++) {
    if (i < weeks.length && monthAt(i) === monthAt(start)) continue;
    if (i - start >= 3) {
      labels[start] = MONTH_NAMES[Number(monthAt(start)) - 1] ?? null;
    }
    start = i;
  }
  return labels;
}

const Tooltip = ({ hovered, reduceMotion }) => {
  const ref = React.useRef(null);

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const half = el.offsetWidth / 2;
    const edge = 8 + half;
    el.style.left = `${Math.min(Math.max(hovered.x, edge), window.innerWidth - edge)}px`;
  }, [hovered]);

  return createPortal(
    <div
      ref={ref}
      className="pointer-events-none fixed z-50"
      style={{
        left: hovered.x,
        top: hovered.y,
        transform: "translate(-50%, calc(-100% - 10px))",
      }}
    >
      <motion.div
        className="whitespace-nowrap rounded-xl border border-white/20 bg-neutral-900/80 px-3 py-1.5 text-[11px] font-medium text-white shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-white/80 dark:text-neutral-900"
        initial={
          reduceMotion
            ? { opacity: 0 }
            : { opacity: 0, scale: 0.85, y: 6, filter: "blur(6px)" }
        }
        animate={
          reduceMotion
            ? { opacity: 1 }
            : { opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }
        }
        exit={
          reduceMotion
            ? { opacity: 0 }
            : { opacity: 0, scale: 0.9, y: 4, filter: "blur(4px)" }
        }
        transition={
          reduceMotion
            ? { duration: 0.08 }
            : { type: "spring", bounce: 0.35, duration: 0.45 }
        }
      >
        {describeDay(hovered.day)}
      </motion.div>
    </div>,
    document.body,
  );
};

/**
 * Full-width monochrome contribution heatmap (no top-repos).
 * Cells are measured to fit the card exactly — the whole year is visible,
 * no cut-off scroll. Cells stay sharp; the blur lives on the tooltip only.
 */
const GitHubActivity = ({
  className,
  username,
  contributions: contributionsProp = [],
  months = DEFAULT_MONTHS,
  showMonths = true,
  accent,
  style,
  ...props
}) => {
  const reduceMotion = useReducedMotion();
  const [hovered, setHovered] = React.useState();
  const [fetched, setFetched] = React.useState();
  const [loading, setLoading] = React.useState(true);
  const wrapRef = React.useRef(null);
  const [wrapW, setWrapW] = React.useState(0);

  React.useEffect(() => {
    if (contributionsProp.length || !username) {
      setLoading(false);
      return;
    }
    let active = true;
    fetchCalendar(username)
      .then((contributions) => {
        if (active) {
          if (contributions) setFetched(contributions);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [username, contributionsProp.length]);

  React.useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      setWrapW(entries[0]?.contentRect.width ?? el.clientWidth);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const placeholder = React.useMemo(
    () => (username ? emptyDays(weeksFor(months)) : []),
    [username, months],
  );
  const contributions = contributionsProp.length ? contributionsProp : (fetched ?? placeholder);

  const weeks = React.useMemo(() => toWeeks(contributions), [contributions]);
  const cap = Math.min(weeks.length, weeksFor(months));
  const visible = weeks.slice(-cap);
  const labels = React.useMemo(() => toMonthLabels(visible), [visible]);

  const total = React.useMemo(
    () => contributions.reduce((sum, day) => sum + (day.count ?? 0), 0),
    [contributions],
  );

  // keep the section header count in sync ("3,591 in the last year")
  React.useEffect(() => {
    if (!total) return;
    const el = document.getElementById("contrib-total");
    if (el) el.innerHTML = `<b style="color:var(--heading);font-variant-numeric:tabular-nums">${total.toLocaleString("en-IN")}</b>&nbsp;in the last year`;
  }, [total]);

  // fixed cell size that fits the whole year inside the card
  const n = Math.max(1, visible.length);
  const avail = Math.max(0, wrapW - GUTTER - 8);
  let cell = Math.floor((avail - GAP * (n - 1)) / n);
  if (!Number.isFinite(cell) || cell < 1) cell = MIN_CELL;
  const scroll = cell < MIN_CELL;
  if (scroll) cell = FALLBACK_CELL;
  const gridW = GUTTER + 8 + n * cell + GAP * (n - 1);

  const hover = (day) => (event) => {
    const cellRect = event.currentTarget.getBoundingClientRect();
    setHovered({ day, x: cellRect.left + cellRect.width / 2, y: cellRect.top });
  };
  const clearHover = () => setHovered(undefined);

  const cellColor = (level) => {
    if (accent) {
      if (typeof accent === "string") return accent;
      if (Array.isArray(accent)) return accent[level] ?? accent.at(-1);
    }
    return undefined;
  };

  return (
    <div
      data-slot="github-activity"
      className={cn("w-full min-w-0 select-none", className)}
      style={style}
      {...props}
    >
      <style>{`
        :root {
          --gh-l1: rgba(0,0,0,.15);
          --gh-l2: rgba(0,0,0,.35);
          --gh-l3: rgba(0,0,0,.62);
          --gh-l4: #111111;
        }
        [data-theme="dark"] {
          --gh-l1: rgba(255,255,255,.16);
          --gh-l2: rgba(255,255,255,.4);
          --gh-l3: rgba(255,255,255,.68);
          --gh-l4: #ffffff;
        }
        .gh-cell { transition: transform .15s cubic-bezier(.22,1,.36,1); }
        .gh-cell:hover, .gh-cell:focus-visible { transform: scale(1.35); z-index: 2; }
        .gh-cell:focus-visible { outline: 2px solid var(--gh-l4); outline-offset: 1px; }
      `}</style>

      <div ref={wrapRef} className="overflow-x-auto pb-1" style={{ scrollbarWidth: "thin" }} aria-busy={loading}>
        {loading && !fetched && !contributionsProp.length ? (
          <div className="h-[104px] animate-pulse rounded-lg bg-neutral-200/70 dark:bg-white/10" role="status" aria-label="loading contributions" />
        ) : (
        <div style={scroll ? { minWidth: gridW } : { width: "fit-content", margin: "0 auto", maxWidth: "100%" }}>
          {showMonths && (
            <div className="flex" style={{ gap: GAP, marginBottom: 6, paddingLeft: GUTTER + 8 }}>
              {labels.map((month, i) => (
                <div key={i} className="relative h-3 shrink-0" style={{ width: cell }}>
                  {month && (
                    <span className="absolute top-0 left-0 text-[10px] leading-none whitespace-nowrap text-neutral-400 dark:text-neutral-500">
                      {month}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          <div
            className="gh-grid flex"
            style={{ gap: GAP }}
            onPointerLeave={clearHover}
            role="img"
            aria-label={`${total} contributions in the last year`}
          >
            {/* weekday gutter */}
            <div className="flex shrink-0 flex-col" style={{ gap: GAP, width: GUTTER, marginRight: 5 }}>
              {DAY_NAMES.map((d, i) => (
                <div
                  key={d}
                  className="flex items-center justify-end"
                  style={{ height: cell }}
                >
                  {(i === 1 || i === 3 || i === 5) && (
                    <span className="text-[9px] leading-none font-medium text-neutral-400 dark:text-neutral-500">
                      {d}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {visible.map((week, wi) => (
              <div key={wi} className="flex shrink-0 flex-col" style={{ gap: GAP }}>
                {week.map((day, di) => {
                  if (!day) return <span key={`pad-${di}`} style={{ width: cell, height: cell }} />;
                  const custom = cellColor(day.level);
                  return (
                    <motion.div
                      key={day.date}
                      onPointerEnter={hover(day)}
                      onFocus={hover(day)}
                      tabIndex={0}
                      role="img"
                      aria-label={describeDay(day)}
                      className="gh-cell shrink-0 rounded-[2px] bg-neutral-200/70 dark:bg-white/10"
                      style={{ width: cell, height: cell }}
                      initial={reduceMotion ? false : { opacity: 0, scale: 0.4 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.2, delay: reduceMotion ? 0 : Math.min(1.2, wi * 0.012) }}
                    >
                      <div
                        className="h-full w-full rounded-[2px]"
                        style={
                          custom
                            ? { backgroundColor: custom, opacity: day.level === 0 ? 0 : 1 }
                            : day.level === 0
                              ? undefined
                              : { backgroundColor: RAMP_VAR(day.level) }
                        }
                      />
                    </motion.div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        )}
      </div>

      {/* footer */}
      <div className="mt-3 flex items-center gap-2 border-t border-black/[0.06] pt-3 text-[11px] text-neutral-400 dark:border-white/10 dark:text-neutral-500">
        <span className="text-neutral-400">a year of building</span>
        <span className="ml-auto flex items-center gap-1.5">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <span
              key={l}
              className="inline-block size-[10px] rounded-[2.5px] bg-neutral-200/70 dark:bg-white/10"
              style={l === 0 ? undefined : { backgroundColor: RAMP_VAR(l) }}
            />
          ))}
          <span>More</span>
          <a
            href={`https://github.com/${username}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 text-neutral-500 underline-offset-4 hover:text-neutral-900 hover:underline dark:text-neutral-400 dark:hover:text-white"
          >
            github ↗
          </a>
        </span>
      </div>

      <AnimatePresence>
        {hovered && <Tooltip key="tip" hovered={hovered} reduceMotion={reduceMotion} />}
      </AnimatePresence>
    </div>
  );
};

export { GitHubActivity };
export default GitHubActivity;
