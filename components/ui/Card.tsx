import type { ComponentPropsWithoutRef, ReactNode } from "react";

type CardProps = ComponentPropsWithoutRef<"div"> & {
  children: ReactNode;
  tone?: "default" | "muted" | "accent";
};

const toneClasses = {
  default: "",
  muted: "!bg-mist",
  accent: "!border-lavender-line !bg-lavender",
};

export function Card({
  children,
  className = "",
  tone = "default",
  ...props
}: CardProps) {
  return (
    <div
      className={`panel-surface ${toneClasses[tone]} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}
