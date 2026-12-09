import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

export function ScaledStage({
  width,
  height,
  fit,
  interactive,
  children,
}: {
  width: number;
  height: number;
  fit: "cover" | "contain";
  interactive: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      // clientWidth ignores ancestor transforms, so a shared-layout zoom
      // doesn't freeze the scale at the thumbnail size.
      const w = el.clientWidth;
      const h = el.clientHeight;
      setBox((prev) => (Math.abs(prev.w - w) < 0.5 && Math.abs(prev.h - h) < 0.5 ? prev : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale =
    box.w > 0 && box.h > 0
      ? fit === "cover"
        ? Math.max(box.w / width, box.h / height)
        : Math.min(box.w / width, box.h / height)
      : 0;
  const sw = width * scale;
  const sh = height * scale;
  const x = (box.w - sw) / 2;
  const y = fit === "cover" ? Math.min(0, (box.h - sh) / 2) : (box.h - sh) / 2;

  return (
    <div ref={ref} className="relative h-full w-full overflow-hidden">
      {scale > 0 && (
        <div
          style={{
            width,
            height,
            transform: `translate(${x}px, ${y}px) scale(${scale})`,
            transformOrigin: "top left",
          }}
          className={interactive ? undefined : "pointer-events-none select-none"}
          {...(interactive ? {} : { inert: true, "aria-hidden": true })}
        >
          {children}
        </div>
      )}
    </div>
  );
}
