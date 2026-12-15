import { cn } from "@/lib/utils";

export function CohesionWordmark({ className }: { className?: string }) {
  return (
    <span role="img" aria-label="逐科 / whzhuke" className={cn("relative block aspect-[2] w-12 shrink-0 overflow-hidden", className)}>
      {(["color", "white"] as const).map((variant) => (
        <img
          key={variant}
          src={`/branding/cohesion-${variant}.png`}
          alt=""
          draggable={false}
          className={`cohesion-logo-${variant} absolute -top-[93.4%] left-0 w-[160%] max-w-none`}
        />
      ))}
    </span>
  );
}
