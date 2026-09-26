"use client";

import React, { useEffect } from "react";

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Privacy-focused telemetry initializer (Zero third-party tracking scripts injected)
    const analyticsEnabled = process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true";
    if (analyticsEnabled) {
      console.log("[Analytics] Privacy-friendly telemetry initialized.");
    }
  }, []);

  return <>{children}</>;
}
