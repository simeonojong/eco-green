import React from "react";

export function HeroBinIcon({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {/* Lid */}
      <path d="M11 13C11 10.8 12.8 9 15 9H33C35.2 9 37 10.8 37 13V15H11V13Z" fill="#65A844" />
      <rect x="19" y="6" width="10" height="3.5" rx="1.75" fill="#176B3A" />
      {/* Body */}
      <path d="M13 15H35L33 40C32.8 41.7 31.4 43 29.7 43H18.3C16.6 43 15.2 41.7 15 40L13 15Z" fill="#65A844" />
      {/* Subtle shading strip */}
      <path d="M27 15H35L33 40C32.8 41.7 31.4 43 29.7 43H25L27 15Z" fill="#176B3A" fillOpacity="0.35" />
      {/* Wheel */}
      <circle cx="15" cy="41.5" r="3.5" fill="#18211C" />
      <circle cx="15" cy="41.5" r="1.3" fill="#FFFFFF" />
      {/* Leaf emblem on bin */}
      <path d="M20.5 31C21.2 26.8 24.4 24.2 28.5 23.8C28.2 28.2 25.4 31.2 20.5 31Z" fill="#FFFFFF" />
      <path d="M19.5 32.5L24.5 27.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function CrewFeatureIcon() {
  return (
    <svg viewBox="0 0 56 56" fill="none" className="h-12 w-12" aria-hidden="true">
      {/* Hard hat */}
      <path d="M18 22C18 16.5 22.5 12 28 12C33.5 12 38 16.5 38 22H18Z" fill="#65A844" fillOpacity="0.22" stroke="#18211C" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M15 22H41" stroke="#18211C" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M28 12V17" stroke="#176B3A" strokeWidth="1.8" strokeLinecap="round" />
      {/* Face */}
      <path d="M21 22V26C21 29.9 24.1 33 28 33C31.9 33 35 29.9 35 26V22" stroke="#18211C" strokeWidth="1.8" />
      {/* Reflective vest shoulders */}
      <path d="M13 46C13 39.4 18.4 35 28 35C37.6 35 43 39.4 43 46" stroke="#18211C" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M22 36V46M34 36V46" stroke="#65A844" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M17 42H39" stroke="#65A844" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function MunicipalSealIcon() {
  return (
    <svg viewBox="0 0 56 56" fill="none" className="h-12 w-12" aria-hidden="true">
      <circle cx="28" cy="24" r="14" fill="#65A844" fillOpacity="0.18" stroke="#18211C" strokeWidth="1.8" />
      <circle cx="28" cy="24" r="9.5" stroke="#176B3A" strokeWidth="1.4" strokeDasharray="3 2" />
      <path d="M23.5 24.5L26.5 27.5L33 20.5" stroke="#176B3A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 36L18 47L24 44L28 48V38" stroke="#18211C" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M35 36L38 47L32 44L28 48" stroke="#18211C" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function ContractDocIcon() {
  return (
    <svg viewBox="0 0 56 56" fill="none" className="h-12 w-12" aria-hidden="true">
      <path d="M15 10H33L41 18V46H15V10Z" fill="#F5F8F4" stroke="#18211C" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M33 10V18H41" stroke="#18211C" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M21 23H35M21 29H35M21 35H29" stroke="#18211C" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="36" cy="38" r="6" fill="#65A844" fillOpacity="0.25" stroke="#176B3A" strokeWidth="1.8" />
      <path d="M33.5 38L35.2 39.8L38.5 36.2" stroke="#176B3A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EcoDisposalIcon() {
  return (
    <svg viewBox="0 0 56 56" fill="none" className="h-12 w-12" aria-hidden="true">
      <path d="M16 32C16 20 26 12 41 12C41 27 33 38 20 38C17.5 38 16 35.5 16 32Z" fill="#65A844" fillOpacity="0.22" stroke="#18211C" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M14 43C18 36 25 29 35 22" stroke="#176B3A" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M28 44H42" stroke="#18211C" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M38 40L42 44L38 48" stroke="#18211C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ScheduleClockIcon() {
  return (
    <svg viewBox="0 0 56 56" fill="none" className="h-12 w-12" aria-hidden="true">
      <rect x="11" y="14" width="28" height="26" rx="3" fill="#F5F8F4" stroke="#18211C" strokeWidth="1.8" />
      <path d="M11 22H39" stroke="#18211C" strokeWidth="1.8" />
      <path d="M19 10V16M31 10V16" stroke="#18211C" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="37" cy="36" r="9" fill="#FFFFFF" stroke="#176B3A" strokeWidth="1.9" />
      <circle cx="37" cy="36" r="6" fill="#65A844" fillOpacity="0.2" />
      <path d="M37 32.5V36.5L39.8 38" stroke="#18211C" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SafetyPpeIcon() {
  return (
    <svg viewBox="0 0 56 56" fill="none" className="h-12 w-12" aria-hidden="true">
      <path d="M28 10L42 15.5V27C42 36.5 36 43.2 28 46.5C20 43.2 14 36.5 14 27V15.5L28 10Z" fill="#65A844" fillOpacity="0.18" stroke="#18211C" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M28 21V33M22 27H34" stroke="#176B3A" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function MultiSectorIcon() {
  return (
    <svg viewBox="0 0 56 56" fill="none" className="h-12 w-12" aria-hidden="true">
      {/* Commercial tower */}
      <rect x="26" y="12" width="18" height="33" rx="1.5" fill="#F5F8F4" stroke="#18211C" strokeWidth="1.8" />
      <path d="M31 18H34M37 18H40M31 24H34M37 24H40M31 30H34M37 30H40" stroke="#176B3A" strokeWidth="1.8" strokeLinecap="round" />
      {/* Residential home */}
      <path d="M10 31L19.5 23L29 31V45H10V31Z" fill="#65A844" fillOpacity="0.22" stroke="#18211C" strokeWidth="1.8" strokeLinejoin="round" />
      <rect x="17" y="36" width="5" height="9" stroke="#18211C" strokeWidth="1.6" />
      <path d="M8 45H48" stroke="#18211C" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function AuditReportIcon() {
  return (
    <svg viewBox="0 0 56 56" fill="none" className="h-12 w-12" aria-hidden="true">
      <rect x="13" y="11" width="30" height="35" rx="2.5" fill="#F5F8F4" stroke="#18211C" strokeWidth="1.8" />
      <path d="M21 11V8.5C21 7.7 21.7 7 22.5 7H33.5C34.3 7 35 7.7 35 8.5V11" stroke="#18211C" strokeWidth="1.8" />
      <rect x="19" y="29" width="4" height="10" fill="#65A844" />
      <rect x="26" y="24" width="4" height="15" fill="#176B3A" />
      <rect x="33" y="19" width="4" height="20" fill="#18211C" />
      <path d="M18 17H26" stroke="#18211C" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
