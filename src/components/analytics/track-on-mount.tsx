"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics/client";
import type { AnalyticsEvent } from "@/lib/analytics/events";

export function TrackOnMount({ event, props }: { event: AnalyticsEvent; props?: Record<string, unknown> }) {
  useEffect(() => {
    track(event, props);
    // Uma vez por visita ao ecrã.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
