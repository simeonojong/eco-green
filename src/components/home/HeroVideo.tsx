"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Phone,
  MapPin,
  ShieldCheck,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Maximize2,
  X,
} from "lucide-react";

interface HeroVideoProps {
  establishedYear: number | string;
  phonePrimary: string;
}

export function HeroVideo({ establishedYear, phonePrimary }: HeroVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const bgVideoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [theaterOpen, setTheaterOpen] = useState(false);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  }

  function togglePlay() {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
      bgVideoRef.current?.play().catch(() => {});
      setPlaying(true);
    } else {
      videoRef.current.pause();
      bgVideoRef.current?.pause();
      setPlaying(false);
    }
  }

  function openTheater() {
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
      setPlaying(false);
    }
    setTheaterOpen(true);
  }

  function closeTheater() {
    setTheaterOpen(false);
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
      setPlaying(true);
    }
  }

  return (
    <>
      <section className="relative min-h-[82vh] lg:min-h-[86vh] flex flex-col justify-between bg-[#091D15] text-white overflow-hidden">
        {/* Full-bleed Ambient Motion Video Backdrop over Real Field Photo */}
        <img
          src="/images/ecogreen/field-hero-mcc-launch.jpg"
          alt="Ecogreen and Monrovia City Corporation (MCC) field leadership in Monrovia, Liberia"
          className="absolute inset-0 h-full w-full object-cover object-[center_28%] opacity-45"
        />
        <video
          ref={bgVideoRef}
          src="/videos/ecogreen-hero.mp4"
          poster="/images/ecogreen/field-hero-mcc-launch.jpg"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover scale-110 blur-lg opacity-35 pointer-events-none"
        />

        {/* Editorial Forest Scrim for Crisp Typography Readability */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#071610]/94 via-[#0B2219]/82 to-[#071610]/65"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#071610]/90 via-transparent to-[#071610]/35"
        />

        {/* Hero Foreground Content */}
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-10 sm:pt-20 sm:pb-14 lg:pt-24 lg:pb-16 flex-1 flex items-center">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center w-full">
            {/* Left: Crisp Architectural Copy */}
            <div className="lg:col-span-7 space-y-4 sm:space-y-6">
              <div className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
                <span className="h-2 w-2 bg-[#65A844] shrink-0" />
                <span>Liberian-Owned Environmental Agency &bull; Est. {establishedYear}</span>
              </div>

              <h1 className="font-heading text-3xl sm:text-5xl lg:text-[3.75rem] font-extrabold tracking-tight text-white leading-[1.08]">
                Waste Management &amp; Environmental Solutions for Liberia.
              </h1>

              <p className="text-sm sm:text-lg leading-relaxed text-white/85 max-w-xl">
                ECO-GREEN Environmental &amp; Waste Solutions Inc. delivers integrated waste
                logistics, medical and hazardous waste handling, EPA-aligned environmental
                consultancy, vector control, and institutional sanitation across Monrovia and
                beyond.
              </p>

              <div className="pt-2 sm:pt-3 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                <a
                  href="#get-started"
                  className="inline-flex items-center justify-center gap-2 bg-[#65A844] px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#176B3A] transition-colors"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  href="/quote"
                  className="inline-flex items-center justify-center gap-2 border border-white/50 bg-white/5 backdrop-blur-xs px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-white hover:text-[#0D261C] transition-colors"
                >
                  <span>Request a Quotation</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Right: Crisp Uncropped Portrait Field Video Showcase */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[330px] sm:max-w-[350px] aspect-[9/15] rounded-2xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.6)] ring-1 ring-white/20 bg-black">
                <video
                  ref={videoRef}
                  src="/videos/ecogreen-hero.mp4"
                  poster="/videos/ecogreen-hero-poster.jpg"
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="h-full w-full object-cover"
                />

                {/* Top Subtle Badge */}
                <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between pointer-events-none">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 backdrop-blur-md px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white border border-white/15">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#65A844]" />
                    Field Operations
                  </span>
                </div>

                {/* Bottom Gradient + Controls */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      EcoGreen &amp; MCC Monrovia
                    </p>
                    <p className="text-[11px] text-white/75 truncate">
                      Live Field Deployment Reel
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={togglePlay}
                      title={playing ? "Pause" : "Play"}
                      className="h-8 w-8 rounded-full bg-black/60 backdrop-blur-md border border-white/25 flex items-center justify-center text-white hover:bg-white hover:text-[#091D15] transition-colors"
                    >
                      {playing ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={toggleMute}
                      title={muted ? "Unmute" : "Mute"}
                      className="h-8 w-8 rounded-full bg-black/60 backdrop-blur-md border border-white/25 flex items-center justify-center text-white hover:bg-white hover:text-[#091D15] transition-colors"
                    >
                      {muted ? (
                        <VolumeX className="h-3.5 w-3.5" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 text-[#8FD16A]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={openTheater}
                      title="Watch Full Video"
                      className="h-8 w-8 rounded-full bg-black/60 backdrop-blur-md border border-white/25 flex items-center justify-center text-white hover:bg-white hover:text-[#091D15] transition-colors"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Architectural Credential Bar */}
        <div className="relative z-10 border-t border-white/15 bg-[#081A13]/80 backdrop-blur-sm">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#8FD16A] shrink-0" />
              <div>
                <span className="font-semibold text-white">MCC PPP Authorized</span>
                <span className="text-white/65 ml-1.5">— District 7, Zone 1</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-[#8FD16A] shrink-0" />
              <div>
                <span className="font-semibold text-white">Crown Prince Plaza</span>
                <span className="text-white/65 ml-1.5">— Congo Town, Monrovia</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5 sm:justify-end">
              <Phone className="h-4 w-4 text-[#8FD16A] shrink-0" />
              <a
                href={`tel:${phonePrimary.replace(/\s+/g, "")}`}
                className="font-semibold text-white hover:text-[#8FD16A]"
              >
                {phonePrimary}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Full-Video Theater Modal */}
      {theaterOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeTheater}
        >
          <div
            className="relative w-full max-w-md max-h-[90vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeTheater}
              aria-label="Close video"
              className="absolute -top-11 right-0 inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white"
            >
              <X className="h-4 w-4" /> Close
            </button>
            <video
              src="/videos/ecogreen-hero.mp4"
              poster="/videos/ecogreen-hero-poster.jpg"
              controls
              autoPlay
              playsInline
              className="max-h-[84vh] w-auto rounded-xl shadow-2xl ring-1 ring-white/20 bg-black"
            />
          </div>
        </div>
      )}
    </>
  );
}
