import React from "react";
import Image from "next/image";

interface FenanLogoProps {
  variant?: "dark" | "light" | "mark";
  className?: string;
}

export function FenanLogo({ variant = "dark", className = "" }: FenanLogoProps) {
  if (variant === "mark") {
    return (
      <div
        className={`relative h-10 w-10 overflow-hidden rounded-xl bg-white p-1 shadow-sm border border-[#E2E8F0] ${className}`}
      >
        <Image
          src="/images/clinic/fenan-logo.jpg"
          alt="Fenan Dental Clinic"
          fill
          className="object-contain p-0.5"
          sizes="40px"
        />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-white p-1 border border-[#E2E8F0] shadow-xs">
        <Image
          src="/images/clinic/fenan-logo.jpg"
          alt="Fenan Dental Clinic Official Logo"
          fill
          className="object-contain p-0.5"
          sizes="44px"
          priority
        />
      </div>
      <div className="flex flex-col leading-tight">
        <span
          className={`text-base font-bold tracking-tight ${
            variant === "light" ? "text-white" : "text-[#0A2540]"
          }`}
        >
          FENAN DENTAL CLINIC
        </span>
        <span
          className={`text-[11px] font-medium ${
            variant === "light" ? "text-blue-200" : "text-[#0B63CE]"
          }`}
        >
          ፌናን የጥርስ ክሊኒክ
        </span>
      </div>
    </div>
  );
}
