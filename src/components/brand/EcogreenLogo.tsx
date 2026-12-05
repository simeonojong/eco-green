import React from "react";

interface EcogreenLogoProps {
  variant?: "dark" | "light";
  showSubtitle?: boolean;
  className?: string;
}

export function EcogreenLogo({ variant = "dark", showSubtitle = false, className = "" }: EcogreenLogoProps) {
  const isLight = variant === "light";
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <svg
        width="40"
        height="40"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer green ribbon 'e' */}
        <path
          d="M44.5 13.5C38.2 8.2 28.4 7.5 21.1 12.1C13.8 16.7 10.6 26.2 13.6 34.4C14.1 35.8 14.8 37.1 15.6 38.3C17.4 33.8 20.6 30.2 24.8 28.2C22.4 25.1 22.9 20.4 26.3 18.1C30.1 15.5 35.5 16.4 38.6 20.2C41.3 23.4 44.8 20.1 44.5 13.5Z"
          fill="#65A844"
        />
        {/* Inner deep forest leaf */}
        <path
          d="M15.2 44.8C16.8 36.2 23.6 29.8 32.8 28.8C40.1 28 46.8 23.4 49.4 16.5C51.6 24.4 48.2 33.5 41.2 38.2C35.2 42.2 27.6 43.2 21.2 43.2C18.2 43.2 15.8 45.8 14.2 49.2C13.6 50.4 12.2 49.6 12.8 48.1C13.4 46.8 14.3 45.7 15.2 44.8Z"
          fill={isLight ? "#8FD16A" : "#103D2B"}
        />
        {/* Leaf vein */}
        <path
          d="M18.5 41.5C24.8 39.2 31.8 36.5 37.8 32.2"
          stroke={isLight ? "#103D2B" : "#FFFFFF"}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {/* Lower sweeping green arc */}
        <path
          d="M23.5 47.6C29.4 53.8 39.8 55.2 47.2 49.8C53.2 45.4 56.1 38.2 54.6 31.2C54.1 29 51.3 28.8 50.6 31C48.8 37.1 45.1 42.2 39.6 44.8C34.4 47.2 28.2 46.8 24.4 44.8C23.1 44.1 22.4 46.5 23.5 47.6Z"
          fill="#176B3A"
        />
      </svg>
      <div className="flex flex-col leading-none">
        <span className="font-heading text-xl font-extrabold tracking-tight">
          <span className={isLight ? "text-[#8FD16A]" : "text-[#176B3A]"}>ECO</span>
          <span className={isLight ? "text-white" : "text-[#103D2B]"}>green</span>
        </span>
        {showSubtitle && (
          <span
            className={`mt-0.5 text-[10px] font-medium tracking-wider uppercase ${
              isLight ? "text-white/75" : "text-[#68756D]"
            }`}
          >
            Environmental &amp; Waste Solutions
          </span>
        )}
      </div>
    </div>
  );
}
