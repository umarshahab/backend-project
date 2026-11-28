import React from 'react'

export function DumaiLogo({ className = 'w-9 h-9', variant = 'blue' }) {
  const isWhite = variant === 'white'
  return (
    <div className={`relative flex items-center justify-center shrink-0 ${className}`}>
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-sm">
        <circle cx="24" cy="24" r="22" fill={isWhite ? 'rgba(255,255,255,0.18)' : '#2160A6'} />
        <path
          d="M12 28C14 20 22 14 30 16C36 17.5 38 23 35 28C32 33 24 34 18 31"
          stroke={isWhite ? '#FFFFFF' : '#60A5FA'}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M18 20C21 16 27 15 32 18C35 20 36 24 33 27C30 30 25 30 21 28"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="24" cy="24" r="4.5" fill={isWhite ? '#FFFFFF' : '#93C5FD'} />
      </svg>
    </div>
  )
}

export function DumaiBuildingCard() {
  return (
    <div className="mx-3 my-4 p-3 bg-gradient-to-b from-blue-50/70 to-slate-50 border border-blue-100 rounded-xl text-center shadow-xs">
      <div className="w-full h-16 flex items-center justify-center text-primary/70 mb-1.5">
        <svg viewBox="0 0 140 70" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-auto">
          {/* Base foundation */}
          <rect x="15" y="58" width="110" height="4" rx="2" fill="#2160A6" opacity="0.3" />
          <rect x="25" y="54" width="90" height="4" rx="1" fill="#2160A6" opacity="0.4" />
          {/* Main pillars & hall */}
          <rect x="30" y="32" width="80" height="22" rx="1" fill="#FFFFFF" stroke="#2160A6" strokeWidth="1.5" />
          {/* Pillars */}
          <line x1="42" y1="34" x2="42" y2="52" stroke="#2160A6" strokeWidth="1.5" strokeDasharray="1 1" />
          <line x1="56" y1="34" x2="56" y2="52" stroke="#2160A6" strokeWidth="1.5" strokeDasharray="1 1" />
          <line x1="70" y1="34" x2="70" y2="52" stroke="#2160A6" strokeWidth="1.5" strokeDasharray="1 1" />
          <line x1="84" y1="34" x2="84" y2="52" stroke="#2160A6" strokeWidth="1.5" strokeDasharray="1 1" />
          <line x1="98" y1="34" x2="98" y2="52" stroke="#2160A6" strokeWidth="1.5" strokeDasharray="1 1" />
          {/* Center entrance */}
          <path d="M63 54V42C63 39 77 39 77 42V54H63Z" fill="#2160A6" opacity="0.2" stroke="#2160A6" strokeWidth="1.2" />
          {/* Roof gable */}
          <path d="M22 32L70 12L118 32H22Z" fill="#EFF4F9" stroke="#2160A6" strokeWidth="1.8" />
          {/* Dome/Ornament on top */}
          <path d="M65 12C65 7 75 7 75 12H65Z" fill="#2160A6" />
          <line x1="70" y1="2" x2="70" y2="7" stroke="#2160A6" strokeWidth="1.5" />
          <circle cx="70" cy="2" r="1.5" fill="#F59E0B" />
        </svg>
      </div>
      <p className="text-[11px] font-semibold text-gray-700 tracking-wide">Pemerintah Kota Dumai</p>
      <p className="text-[10px] text-gray-400">Riau – Indonesia</p>
    </div>
  )
}
