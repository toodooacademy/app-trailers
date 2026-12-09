import type { DemoDef } from "../demos/types";
import { BrowserFrame, PhoneFrame, TabletFrame } from "./Frames";
import { ScaledStage } from "./ScaledStage";
import { DemoBoundary } from "./DemoBoundary";

export function DemoViewport({
  demo,
  interactive,
}: {
  demo: DemoDef;
  interactive: boolean;
}) {
  const Screen = demo.Component;
  const stage = (
    <ScaledStage
      width={demo.design.w}
      height={demo.design.h}
      fit={interactive ? "contain" : "cover"}
      interactive={interactive}
    >
      <DemoBoundary>
        <Screen interactive={interactive} />
      </DemoBoundary>
    </ScaledStage>
  );

  if (demo.frame === "browser") {
    return <BrowserFrame url={demo.url}>{stage}</BrowserFrame>;
  }

  if (demo.frame === "tablet") {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#171410] p-1.5">
        <div className="h-full max-h-full w-full">
          <TabletFrame>{stage}</TabletFrame>
        </div>
      </div>
    );
  }

  return (
    <div className="@container flex h-full w-full items-center justify-center bg-[#171410]">
      <div className="aspect-[390/844] h-[min(100cqh,calc(100cqw*844/390))] max-w-full">
        <PhoneFrame>{stage}</PhoneFrame>
      </div>
    </div>
  );
}
