import { cn } from "@/lib/utils";

export function AppIcon({ className }: { className: string }) {
  return (
    <img
      src="/branding/scoopdock.svg"
      alt=""
      draggable={false}
      className={cn("pointer-events-none shrink-0", className)}
    />
  );
}
