"use client";

import React, { useState } from "react";
import Image from "next/image";
import { MoveHorizontal } from "lucide-react";

export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  beforeLabel,
  afterLabel,
  alt,
}: {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel: string;
  afterLabel: string;
  alt: string;
}) {
  const [pos, setPos] = useState(50);

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#DCD2C0] bg-[#EDE5D6] select-none">
      {/* After image (full background) */}
      <Image
        src={afterSrc}
        alt={`${alt} — ${afterLabel}`}
        fill
        className="object-cover"
        sizes="(max-width: 768px) 100vw, 45vw"
      />

      {/* Before image (clipped) */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      >
        <Image
          src={beforeSrc}
          alt={`${alt} — ${beforeLabel}`}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 45vw"
        />
      </div>

      {/* Labels */}
      <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-[#191F1C]/80 px-3 py-1 text-[11px] font-semibold tracking-wide text-white backdrop-blur-sm">
        {beforeLabel}
      </span>
      <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-[#0E291D]/90 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#F8F4EC] backdrop-blur-sm">
        {afterLabel}
      </span>

      {/* Divider Line & Handle */}
      <div
        className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#C59B43] shadow"
        style={{ left: `${pos}%` }}
      >
        <div className="absolute top-1/2 -left-4 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#C59B43] bg-[#0E291D] text-[#F8F4EC] shadow-md">
          <MoveHorizontal className="h-4 w-4" />
        </div>
      </div>

      {/* Accessible Range Input Overlay */}
      <input
        type="range"
        min={5}
        max={95}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label={`Compare ${beforeLabel} and ${afterLabel} for ${alt}`}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}

