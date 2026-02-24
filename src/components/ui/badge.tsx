import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "default" | "secondary" | "destructive";

const variantClasses: Record<Variant, string> = {
  default: "bg-stone-100/90 text-stone-900 border-stone-300/80",
  secondary: "bg-amber-200/80 text-amber-950 border-amber-400/70",
  destructive: "bg-rose-300/85 text-rose-950 border-rose-400/70",
};

export type BadgeProps = React.HTMLAttributes<HTMLDivElement> & {
  variant?: Variant;
};

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold tracking-wide",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}

export { Badge };
