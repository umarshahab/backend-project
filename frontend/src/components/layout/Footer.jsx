import React from 'react'
import { INSTITUTION, APP } from '@/config/institution'

export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="mt-8 border-t border-gray-200/80 py-4 text-xs text-gray-500">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-700">{INSTITUTION.agencyShort}</span>
          <span className="text-gray-300">&bull;</span>
          <span>{INSTITUTION.government}</span>
        </div>
        <div className="flex items-center gap-2 text-2xs text-gray-400">
          <span>&copy; {currentYear} {APP.name}</span>
          <span>&bull;</span>
          <span className="font-mono">v{APP.version}</span>
        </div>
      </div>
    </footer>
  )
}

