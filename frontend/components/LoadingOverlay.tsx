"use client";

import { useEffect, useState } from "react";

type LoadingOverlayProps = {
  visible: boolean;
  message: string;
  submessage?: string;
};

export default function LoadingOverlay({
  visible,
  message,
  submessage,
}: LoadingOverlayProps) {
  const [mounted, setMounted] = useState(visible);
  const [active, setActive] = useState(false);

  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setMounted(true);
    } else {
      setActive(false);
    }
  }

  useEffect(() => {
    if (visible) {
      const frame = requestAnimationFrame(() => setActive(true));
      return () => cancelAnimationFrame(frame);
    } else {
      const timer = window.setTimeout(() => setMounted(false), 280);
      return () => window.clearTimeout(timer);
    }
  }, [visible]);

  if (!mounted) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      aria-hidden={!active}
      className="loading-overlay"
      data-visible={active}
    >
      <div className="loading-overlay__panel">
        <div className="spinner-border text-dark mb-3" role="status">
          <span className="visually-hidden">Loading</span>
        </div>
        <p className="mb-0 fw-semibold">{message}</p>
        {submessage && (
          <p className="mb-0 mt-2 small text-muted">{submessage}</p>
        )}
      </div>
    </div>
  );
}
