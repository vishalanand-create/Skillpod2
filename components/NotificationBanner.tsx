'use client'

import { useEffect, useState } from 'react'
import { Bell, X } from 'lucide-react'

export function NotificationBanner() {
  const [show,       setShow]       = useState(false)
  const [dismissed, setDismissed]  = useState(false)

  useEffect(() => {
    if (
      'Notification' in window &&
      Notification.permission === 'default' &&
      !localStorage.getItem('push-banner-dismissed')
    ) {
      setShow(true)
    }
  }, [])

  function dismiss() {
    setDismissed(true)
    localStorage.setItem('push-banner-dismissed', '1')
    setShow(false)
  }

  async function enable() {
    const perm = await Notification.requestPermission()
    if (perm === 'granted') {
      setShow(false)
    } else {
      dismiss()
    }
  }

  if (!show || dismissed) return null

  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-brand-600/10 border border-brand-600/20 mb-5 animate-fade-in">
      <Bell className="w-4 h-4 text-brand-400 flex-shrink-0" />
      <p className="text-xs text-slate-300 flex-1">
        Enable browser notifications to get instant alerts when new jobs match your profile.
      </p>
      <div className="flex items-center gap-2 flex-shrink-0">
        <button onClick={enable}
          className="text-xs px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white transition-colors">
          Enable
        </button>
        <button onClick={dismiss}
          className="text-slate-500 hover:text-slate-300 transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
