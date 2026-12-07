import React from "react";

export function TibebDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`w-full overflow-hidden ${className}`} aria-hidden="true">
      <div className="tibeb-strip w-full opacity-90" />
    </div>
  );
}

