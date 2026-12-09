import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { siteContent, studio } from "../config/studio";
import { categoryFilters } from "../demos/categories";
import { demos } from "../demos/registry";
import type { Category, DemoDef } from "../demos/types";
import { cx } from "../lib/cx";
import { DemoViewport } from "./DemoViewport";

const spring = { type: "spring" as const, stiffness: 280, damping: 32, mass: 0.85 };

type Filter = "all" | Category;
type Origin = "stage" | "strip";

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

export function Showcase() {
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<Filter>("all");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<{ id: string; origin: Origin } | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const skipEnter = useRef(false);

  const items = useMemo(() => {
    if (filter === "all") return demos;
    return demos.filter((d) => d.category === filter);
  }, [filter]);

  useEffect(() => {
    setIndex(0);
    setOpenId(null);
    setAnchor(null);
  }, [filter]);

  const active = items[index] ?? items[0];
  const highlightId = openId ?? active?.id;
  const current = demos.find((d) => d.id === openId) ?? null;
  const held = paused || hoverPaused || !!openId || !!reduce;

  useEffect(() => {
    document.body.classList.toggle("modal-open", !!openId);
    return () => document.body.classList.remove("modal-open");
  }, [openId]);

  useEffect(() => {
    if (!openId) {
      opener.current?.focus?.();
      return;
    }
    const root = dialogRef.current;
    const previously = document.activeElement;
    if (previously instanceof HTMLElement && !root?.contains(previously)) {
      opener.current = previously;
    }
    root?.querySelector<HTMLElement>("[data-autofocus]")?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpenId(null);
        setAnchor(null);
        return;
      }
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && !isTyping(e.target)) {
        e.preventDefault();
        const dir = e.key === "ArrowRight" ? 1 : -1;
        setOpenId((id) => {
          if (!id) return id;
          const i = items.findIndex((d) => d.id === id);
          if (i < 0) return id;
          return items[(i + dir + items.length) % items.length]!.id;
        });
        return;
      }
      if (e.key !== "Tab" || !root) return;
      const nodes = [
        ...root.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((el) => !el.closest("[inert]") && el.tabIndex !== -1);
      if (!nodes.length) return;
      const first = nodes[0]!;
      const last = nodes[nodes.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openId, items]);

  const openDemo = (id: string, origin: Origin) => {
    if (origin === "stage") skipEnter.current = false;
    const i = items.findIndex((d) => d.id === id);
    if (i >= 0) setIndex(i);
    setAnchor({ id, origin });
    setOpenId(id);
  };

  const close = () => {
    if (anchor?.origin === "stage") skipEnter.current = true;
    setOpenId(null);
    setAnchor(null);
  };

  const stepIndex = (dir: number) => {
    setIndex((i) => (i + dir + items.length) % items.length);
  };

  if (skipEnter.current && !openId) skipEnter.current = false;

  return (
    <section
      id="reel"
      aria-roledescription="carousel"
      aria-label="Prototype reel"
      className="scroll-mt-20"
      onKeyDown={(e) => {
        if (openId || isTyping(e.target)) return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          stepIndex(1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          stepIndex(-1);
        }
      }}
    >
      <div className="grid items-center gap-8 pb-6 pt-8 lg:min-h-[calc(100vh-4.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:py-6">
        <HeroCopy active={active} reduce={!!reduce} clientCount={demos.filter((d) => d.kind === "client").length} conceptCount={demos.filter((d) => d.kind === "concept").length} />
        <div
          className="relative"
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") setHoverPaused(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setHoverPaused(false);
          }}
        >
          <HeroFan
            items={items}
            index={index % Math.max(items.length, 1)}
            reduce={!!reduce}
            openId={openId}
            anchor={anchor}
            onOpen={(id) => openDemo(id, "stage")}
          />
        </div>
      </div>

      <div id="all-work" className="mb-5 flex scroll-mt-24 flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9a3412]">{siteContent.sections.gridEyebrow}</p>
          <h2 className="mt-1 font-serif text-3xl tracking-tight text-[#1c1612]">{siteContent.sections.gridTitle}</h2>
        </div>
        <div role="radiogroup" aria-label="Filter the reel" className="flex max-w-xl flex-wrap gap-1.5">
          {categoryFilters.map((item) => {
            const count = item.id === "all" ? demos.length : demos.filter((d) => d.category === item.id).length;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={filter === item.id}
                onClick={() => setFilter(item.id)}
                className={cx(
                  "rounded-full px-3 py-1.5 text-xs transition-colors sm:text-sm",
                  filter === item.id ? "bg-[var(--accent)] font-semibold text-white" : "bg-white text-[#3f3832] ring-1 ring-[#e7dfd4] hover:bg-[#f3efe8]",
                )}
              >
                {item.label}
                <span className="ml-1 tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5">
          <IconButton label="Previous demo" onClick={() => stepIndex(-1)}>
            <Chevron dir="left" />
          </IconButton>
          <button
            type="button"
            aria-pressed={paused}
            aria-label={paused ? "Play reel" : "Pause reel"}
            onClick={() => setPaused((p) => !p)}
            className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#1c1612] shadow-sm ring-1 ring-[#e7dfd4] hover:bg-[#f3efe8]"
          >
            {paused ? <PlayIcon /> : <PauseIcon />}
          </button>
          <IconButton label="Next demo" onClick={() => stepIndex(1)}>
            <Chevron dir="right" />
          </IconButton>
        </div>
        <div className="relative h-1 min-w-[120px] flex-1 overflow-hidden rounded-full bg-[#e7dfd4]" aria-hidden>
          {!reduce && (
            <div
              key={`${filter}-${index}`}
              className="reel-progress h-full w-full bg-[var(--accent)]"
              style={{ animationPlayState: held ? "paused" : "running" }}
              onAnimationEnd={(e) => {
                if (e.target !== e.currentTarget || held) return;
                stepIndex(1);
              }}
            />
          )}
          {reduce && <div className="h-full w-1/3 bg-[var(--accent)]" />}
        </div>
        <p className="text-sm tabular-nums text-[#5c534c]">
          {items.length ? (index % items.length) + 1 : 0}
          <span className="text-[#8a8178]"> / {items.length}</span>
          {hoverPaused && !paused && !openId ? <span className="ml-2 text-[#9a3412]">Paused</span> : null}
        </p>
      </div>

      <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((demo) => {
          const handoff = anchor?.origin === "strip" && anchor.id === demo.id && !!openId;
          const on = highlightId === demo.id;
          return (
            <li key={demo.id} data-demo={demo.id} className="min-w-0">
              {handoff ? (
                <div className="aspect-video w-full rounded-[18px] bg-[#f3efe8] shadow-sm ring-1 ring-[#e7dfd4]" />
              ) : (
                <motion.div
                  layoutId={`strip-${demo.id}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open ${demo.name}: ${demo.summary}`}
                  aria-current={on ? "true" : undefined}
                  onClick={() => openDemo(demo.id, "strip")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openDemo(demo.id, "strip");
                    }
                  }}
                  className={cx(
                    "aspect-video w-full cursor-pointer overflow-hidden bg-white shadow-sm ring-1 ring-[#e7dfd4]",
                    on && "ring-2 ring-[var(--accent)]",
                  )}
                  style={{ borderRadius: 18 }}
                  transition={spring}
                >
                  <DemoViewport demo={demo} interactive={false} />
                </motion.div>
              )}
              <button
                type="button"
                onClick={() => openDemo(demo.id, "strip")}
                className={cx(
                  "mt-1.5 flex w-full min-w-0 items-center text-left text-xs",
                  on ? "font-semibold text-[#1c1612]" : "text-[#5c534c]",
                )}
              >
                <span className="mr-1.5 shrink-0 rounded-full bg-[#f8ebe3] px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[#9a3412]">
                  {demo.platform}
                </span>
                <span className="truncate">{demo.name}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <AnimatePresence>
        {current && anchor && (
          <div
            key="demo-dialog"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="demo-dialog-title"
            aria-describedby="demo-dialog-desc"
            className="fixed inset-0 z-50"
          >
            <motion.div
              className="absolute inset-0 bg-[#0b0a08]/80"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={close}
            />
            <div className="pointer-events-none relative flex h-full flex-col p-3 sm:p-5">
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="pointer-events-auto mb-3 flex items-center gap-2 text-[#1c1612]"
              >
                <IconButton
                  label="Previous demo"
                  onClick={() =>
                    setOpenId((id) => {
                      if (!id) return id;
                      const i = items.findIndex((d) => d.id === id);
                      return items[(i - 1 + items.length) % items.length]!.id;
                    })
                  }
                >
                  <Chevron dir="left" />
                </IconButton>
                <div className="min-w-0 flex-1">
                  <h2 id="demo-dialog-title" className="truncate font-serif text-xl sm:text-2xl">
                    {current.name}
                  </h2>
                  <p id="demo-dialog-desc" className="truncate text-xs text-[#5c534c] sm:text-sm">
                    {current.summary}. Arrow keys switch demos. Escape closes.
                  </p>
                </div>
                <IconButton
                  label="Next demo"
                  onClick={() =>
                    setOpenId((id) => {
                      if (!id) return id;
                      const i = items.findIndex((d) => d.id === id);
                      return items[(i + 1) % items.length]!.id;
                    })
                  }
                >
                  <Chevron dir="right" />
                </IconButton>
                <button
                  type="button"
                  data-autofocus
                  onClick={close}
                  className="grid h-10 w-10 place-items-center rounded-full bg-[#1c1612] text-white"
                  aria-label="Close"
                >
                  <span aria-hidden className="text-lg leading-none">
                    ×
                  </span>
                </button>
              </motion.div>
              <div className="pointer-events-none flex min-h-0 flex-1 items-stretch justify-center">
                <motion.div
                  layoutId={anchor.origin === "stage" ? `stage-${anchor.id}` : `strip-${anchor.id}`}
                  className="pointer-events-auto h-full max-h-full w-full max-w-[1180px] overflow-hidden bg-white shadow-2xl"
                  style={{ borderRadius: 28 }}
                  transition={spring}
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                      key={current.id}
                      className="h-full"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                    >
                      <DemoViewport demo={current} interactive />
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}

function HeroCopy({
  active,
  reduce,
  clientCount,
  conceptCount,
}: {
  active: DemoDef | undefined;
  reduce: boolean;
  clientCount: number;
  conceptCount: number;
}) {
  const lead = studio.headlineLead.replace(/\.$/, "").split(" ");
  const accent = studio.headlineAccent.replace(/\.$/, "").split(" ");
  return (
    <div>
      <motion.p
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#9a3412]"
      >
        {studio.eyebrow}
      </motion.p>
      <h1 className="mt-3 max-w-xl font-serif text-[clamp(2.6rem,4.6vw,4.4rem)] leading-[0.92] tracking-[-0.03em] text-[#1c1612]">
        <span className="block">
          {lead.map((word, i) => (
            <motion.span
              key={`l-${word}-${i}`}
              className="mr-[0.25em] inline-block"
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduce ? 0 : 0.06 * i, duration: reduce ? 0 : 0.45 }}
            >
              {word}
            </motion.span>
          ))}
        </span>
        <span className="mt-1 block italic text-[var(--accent)]">
          {accent.map((word, i) => (
            <motion.span
              key={`a-${word}-${i}`}
              className="mr-[0.25em] inline-block"
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduce ? 0 : 0.06 * (lead.length + i), duration: reduce ? 0 : 0.45 }}
            >
              {word}
              {i === accent.length - 1 ? "." : ""}
            </motion.span>
          ))}
        </span>
      </h1>
      <AnimatePresence mode="wait">
        <motion.div
          key={active?.id ?? "none"}
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -10 }}
          transition={{ duration: reduce ? 0 : 0.35 }}
          className="mt-5"
        >
          <p className="text-sm font-semibold text-[#9a3412]">
            {siteContent.sections.featuredPrefix}: {active?.name ?? studio.featured.name}
          </p>
          <p className="mt-1 max-w-md font-serif text-2xl leading-snug text-[#1c1612]">{active?.summary ?? studio.featured.note}</p>
        </motion.div>
      </AnimatePresence>
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: reduce ? 0 : 0.45 }}
        className="mt-6 flex flex-wrap gap-3"
      >
        <a href="#all-work" className="rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110">
          {studio.ctaLabel}
        </a>
        <a href="#services" className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#1c1612] shadow-sm ring-1 ring-[#e7dfd4]">
          {siteContent.sections.secondaryCta}
        </a>
      </motion.div>
      <dl className="mt-6 grid max-w-md grid-cols-3 gap-2">
        <Stat n={demos.length} label={siteContent.stats.find((s) => s.id === "reel")?.label ?? "in the reel"} reduce={reduce} />
        <Stat n={clientCount} label={siteContent.stats.find((s) => s.id === "live")?.label ?? "live builds"} reduce={reduce} />
        <Stat n={conceptCount} label={siteContent.stats.find((s) => s.id === "concepts")?.label ?? "concepts"} reduce={reduce} />
      </dl>
    </div>
  );
}

function Stat({ n, label, reduce }: { n: number; label: string; reduce: boolean }) {
  const shown = useCountUp(n, reduce);
  return (
    <div className="rounded-2xl bg-white px-3 py-3 shadow-sm ring-1 ring-[#e7dfd4]">
      <dt className="font-serif text-2xl text-[#1c1612]">{shown}</dt>
      <dd className="text-xs text-[#5c534c]">{label}</dd>
    </div>
  );
}

function useCountUp(to: number, reduce: boolean) {
  const [value, setValue] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) {
      setValue(to);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      setValue(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, reduce]);
  return value;
}

function HeroFan({
  items,
  index,
  reduce,
  openId,
  anchor,
  onOpen,
}: {
  items: DemoDef[];
  index: number;
  reduce: boolean;
  openId: string | null;
  anchor: { id: string; origin: Origin } | null;
  onOpen: (id: string) => void;
}) {
  const n = items.length;
  const offsets = n <= 1 ? [0] : n === 2 ? [0, 1] : [-1, 0, 1];
  return (
    <div className="relative mx-auto h-[340px] w-full max-w-[560px] sm:h-[460px]" aria-label="Cycling previews">
      <AnimatePresence initial={false}>
        {offsets.map((offset) => {
          const demo = items[(index + offset + n) % n];
          if (!demo) return null;
          const handoff = anchor?.origin === "stage" && anchor.id === demo.id && !!openId;
          if (handoff) return null;
          const front = offset === 0;
          return (
            <motion.button
              key={demo.id}
              type="button"
              layoutId={`stage-${demo.id}`}
              aria-label={`Open ${demo.name}: ${demo.summary}`}
              onClick={() => onOpen(demo.id)}
              initial={reduce ? false : { opacity: 0, scale: 0.92 }}
              animate={{
                x: `${offset * 16}%`,
                y: Math.abs(offset) * 26,
                scale: front ? 1 : 0.84,
                opacity: front ? 1 : 0.72,
                rotate: reduce ? 0 : offset * -5,
                zIndex: front ? 3 : 1,
              }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 240, damping: 28 }}
              className="absolute left-[8%] top-0 w-[84%] cursor-pointer overflow-hidden bg-white text-left shadow-[0_18px_50px_rgba(60,40,20,0.16)] ring-1 ring-[#e7dfd4]"
              style={{ borderRadius: 22, zIndex: front ? 3 : 1 }}
            >
              <div className="aspect-video w-full">
                <DemoViewport demo={demo} interactive={false} />
              </div>
              {front && (
                <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#1c1612] shadow-sm">
                  Click to demo
                </span>
              )}
            </motion.button>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-[#1c1612] shadow-sm ring-1 ring-[#e7dfd4] hover:bg-[#f3efe8]"
    >
      {children}
    </button>
  );
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none">
      <path
        d={dir === "left" ? "M10 3.5 5.5 8 10 12.5" : "M6 3.5 10.5 8 6 12.5"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      <rect x="2.5" y="2" width="3" height="10" rx="1" fill="currentColor" />
      <rect x="8.5" y="2" width="3" height="10" rx="1" fill="currentColor" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      <path d="M4 2.5v9l8-4.5-8-4.5z" fill="currentColor" />
    </svg>
  );
}
