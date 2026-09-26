"use client";

import React, { useEffect, useState } from "react";

export function CookieConsentBanner() {
  const [accepted, setAccepted] = useState(true);

  useEffect(() => {
    const consent = localStorage.getItem("cookie_consent");
    if (!consent) {
      setAccepted(false);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("cookie_consent", "accepted");
    setAccepted(true);
  };

  const handleDecline = () => {
    localStorage.setItem("cookie_consent", "declined");
    setAccepted(true);
  };

  if (accepted) return null;

  return (
    <div className="fixed bottom-4 start-4 end-4 z-999 mx-auto max-w-4xl rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-2xl dark:border-gray-800 dark:bg-gray-900 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/10 dark:text-brand-400 shrink-0">
          🍪
        </div>
        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
          We use essential cookies to maintain secure sessions, analyze audit telemetry, and enhance user experience. Learn more in our{" "}
          <a href="/privacy" className="text-brand-500 underline font-medium">
            Privacy Policy
          </a>.
        </p>
      </div>

      <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
        <button
          onClick={handleDecline}
          className="rounded-xl border border-gray-300 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Decline Optional
        </button>
        <button
          onClick={handleAccept}
          className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-medium text-white hover:bg-brand-600 shadow-xs"
        >
          Accept All
        </button>
      </div>
    </div>
  );
}
