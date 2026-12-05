import React from "react";

interface EcogreenLogoProps {
  variant?: "dark" | "light";
  showSubtitle?: boolean;
  className?: string;
}

export function EcogreenLogo({
  variant = "dark",
  showSubtitle = false,
  className = "",
}: EcogreenLogoProps) {
  const isLight = variant === "light";

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      {isLight ? (
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white p-1.5 shadow-sm">
          <img
            src="/images/ecogreen/logo-mark.png"
            alt="ECOgreen official emblem"
            className="h-full w-full object-contain"
          />
        </span>
      ) : (
        <img
          src="/images/ecogreen/logo-mark.png"
          alt="ECOgreen official emblem"
          className="h-10 w-10 shrink-0 object-contain"
        />
      )}

      <div className="flex flex-col leading-none">
        <span className="font-heading text-[1.35rem] font-extrabold tracking-tight">
          <span className={isLight ? "text-white" : "text-[#65A844]"}>ECO</span>
          <span className={isLight ? "text-white/95" : "text-[#103D2B]"}>green</span>
        </span>
        {showSubtitle && (
          <span
            className={`mt-0.5 text-[9.5px] font-semibold tracking-wider uppercase ${
              isLight ? "text-white/80" : "text-[#68756D]"
            }`}
          >
            Environmental &amp; Waste Solutions
          </span>
        )}
      </div>
    </div>
  );
}
