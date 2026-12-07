import { useEffect, useRef } from "react";

export default function useDisconnectedPolling(callback, connected, enabled = true) {
  const callbackRef = useRef(callback);
  const wasDisconnected = useRef(false);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return undefined;
    if (connected) {
      if (wasDisconnected.current) callbackRef.current();
      wasDisconnected.current = false;
      return undefined;
    }

    wasDisconnected.current = true;
    const timer = window.setInterval(() => callbackRef.current(), 15000);
    return () => window.clearInterval(timer);
  }, [connected, enabled]);
}
