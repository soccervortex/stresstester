import React from "react";

export default function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Background Circle / Gauge */}
      <circle
        cx="50"
        cy="50"
        r="45"
        stroke="#0f172a"
        strokeWidth="2"
        strokeDasharray="200 100"
        strokeLinecap="round"
      />
      
      {/* Line Graph Path */}
      <path
        d="M20 70L35 55L50 65L65 35L80 45"
        stroke="#0070f3"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.5"
      />

      {/* Stylized Lightning Bolt */}
      <path
        d="M55 10L35 50H50L40 90L65 45H50L60 10H55Z"
        fill="#0070f3"
        filter="drop-shadow(0 0 8px rgba(0, 112, 243, 0.6))"
      />
      
      {/* Speedometer Needle / Stress indicator */}
      <line
        x1="50"
        y1="50"
        x2="75"
        y2="30"
        stroke="#0070f3"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="50" cy="50" r="4" fill="#0f172a" stroke="#0070f3" strokeWidth="2" />
    </svg>
  );
}
