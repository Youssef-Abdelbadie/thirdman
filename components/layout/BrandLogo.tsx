import React from 'react';

interface BrandLogoProps {
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'h-8 w-8' }) => {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="8"
        fill="#131A2A"
        stroke="rgba(0, 229, 255, 0.35)"
        strokeWidth="1.25"
      />

      {/* Tactical X (origin node) */}
      <path
        d="M7.5 23.5L12.5 28.5M12.5 23.5L7.5 28.5"
        stroke="#CBD5E1"
        strokeWidth="2.1"
        strokeLinecap="round"
      />

      {/* Sleek curved passing arc */}
      <path
        d="M14 23C14.8 14.5 18.2 11.2 21.5 10.6"
        stroke="#00E5FF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="2.4 1.6"
      />

      {/* Sharp arrowhead */}
      <polygon points="22.8,10.4 19.6,8.6 20.1,12.2" fill="#00E5FF" />

      {/* Tactical O (Electric Cyan target ring) */}
      <circle
        cx="27.2"
        cy="10.4"
        r="4.1"
        stroke="#00E5FF"
        strokeWidth="2.1"
        fill="rgba(0, 229, 255, 0.12)"
      />
    </svg>
  );
};
