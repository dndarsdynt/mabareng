import type { ReactNode } from "react";

interface BadgeProps {
  tone?: "host" | "info" | "mint" | "error";
  children: ReactNode;
}

export function Badge({ tone = "info", children }: BadgeProps) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}
