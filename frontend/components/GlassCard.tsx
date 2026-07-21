import React from "react";

export function GlassCard({
  children,
  className = "",
  hover = true,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div
      className={
        "glass rounded-2xl " +
        (hover ? "magnetic " : "") +
        className
      }
    >
      {children}
    </div>
  );
}
