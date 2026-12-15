/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import type { ComponentType } from "react";
import {
  Blocks, Camera, Car, Check, Clock, FileText, Hand, Heart, Info, MapPin, Moon, Phone, Shield, TriangleAlert, Truck, Users,
  type LucideProps,
} from "lucide-react";
import type { CALLOUT_TONES, FREE_ICONS, RenderFreeNode } from "../../genui/freecard";
import { cx } from "../ui/primitives";
import PinLock from "./PinLock";
import { headingClass, shell, type BlockProps } from "./context";

// FreeCard: a card composed from SAFE PRIMITIVES (genui/freecard.ts). Every node becomes a plain React element, so
// model text is only ever text: no HTML, no markdown, no links, no images, no handlers. Pin nodes show values that
// CODE filled in (mergePins → resolveFreeNodes), marked with the lock like every other pinned fact.

const ICONS: Record<(typeof FREE_ICONS)[number], ComponentType<LucideProps>> = {
  phone: Phone, camera: Camera, car: Car, alert: TriangleAlert, shield: Shield, clock: Clock, "map-pin": MapPin, file: FileText,
  heart: Heart, users: Users, check: Check, info: Info, moon: Moon, truck: Truck, hand: Hand,
};

const TONE: Record<(typeof CALLOUT_TONES)[number], { box: string; icon: ComponentType<LucideProps>; iconClass: string }> = {
  info: { box: "border-sea bg-sea/10", icon: Info, iconClass: "text-sea" },
  warn: { box: "border-amber bg-amber/10", icon: TriangleAlert, iconClass: "text-amber" },
  success: { box: "border-success bg-success/10", icon: Check, iconClass: "text-success" },
};

function Node({ node, roomy }: { node: RenderFreeNode; roomy: boolean }) {
  switch (node.type) {
    case "heading":
      return <h3 className={cx("font-semibold", roomy ? "text-xl" : "text-base")}>{node.text}</h3>;
    case "text":
      return <p>{node.text}</p>;
    case "bulletList":
      return (
        <ul className="list-disc space-y-1 pl-5">
          {node.items.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      );
    case "steps":
      return (
        <ol className="space-y-2">
          {node.items.map((t, i) => (
            <li key={i} className="flex gap-3">
              <span aria-hidden className={cx("flex shrink-0 items-center justify-center rounded-full bg-sea font-bold text-white", roomy ? "h-8 w-8" : "h-6 w-6 text-xs")}>
                {i + 1}
              </span>
              <span className="pt-0.5">{t}</span>
            </li>
          ))}
        </ol>
      );
    case "callout": {
      const tone = TONE[node.tone] ?? TONE.info;
      const Icon = tone.icon;
      return (
        <div className={cx("flex gap-3 rounded-xl border-l-4 p-3", tone.box)}>
          <Icon aria-hidden className={cx("mt-0.5 h-5 w-5 shrink-0", tone.iconClass)} />
          <div className="min-w-0 space-y-2">
            {node.text && <p className="font-medium">{node.text}</p>}
            {node.children?.map((c, i) => <Node key={i} node={c} roomy={roomy} />)}
          </div>
        </div>
      );
    }
    case "chips":
      return (
        <ul className="flex flex-wrap gap-2" aria-label="Topics">
          {node.items.map((t, i) => (
            <li key={i} className="rounded-full border border-line bg-card px-3 py-1 text-sm">{t}</li>
          ))}
        </ul>
      );
    case "iconRow": {
      const Icon = ICONS[node.icon] ?? Info;
      return (
        <p className="flex items-center gap-3">
          <Icon aria-hidden className={cx("shrink-0 text-sea", roomy ? "h-7 w-7" : "h-5 w-5")} />
          <span>{node.text}</span>
        </p>
      );
    }
    case "divider":
      return <hr className="border-line" />;
    case "pin":
      return (
        <p className="rounded-xl border border-line bg-page px-3 py-2" data-pinned>
          <span className="block text-sm font-semibold text-muted">
            {node.label} <PinLock what={node.label.toLowerCase()} />
          </span>
          <span className="font-semibold">{node.value}</span>
        </p>
      );
    default:
      return null; // unknown node types never reach here (schema), but render nothing if they do
  }
}

export default function FreeCard({ slots, ctx }: BlockProps) {
  const title = typeof slots.title === "string" ? slots.title : null;
  const nodes = Array.isArray(slots.nodes) ? (slots.nodes as RenderFreeNode[]) : [];
  if (!title || nodes.length === 0) return null;
  const roomy = ctx.density === "roomy";
  return (
    <section aria-label={title} className={shell(ctx)}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className={headingClass(ctx)}>{title}</h2>
        <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-sea/60 px-2 py-0.5 text-xs text-muted">
          <Blocks aria-hidden size={12} /> {ctx.source === "ai" ? "Written by the AI from safe building blocks" : "Built from safe building blocks"}
        </span>
      </div>
      <div className={cx("space-y-3", roomy && "text-lg")}>
        {nodes.map((n, i) => <Node key={i} node={n} roomy={roomy} />)}
      </div>
    </section>
  );
}
