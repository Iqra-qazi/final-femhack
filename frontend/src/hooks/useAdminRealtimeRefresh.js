import { useEffect, useRef } from "react";

export default function useAdminRealtimeRefresh(callback) {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    let timer;
    const handleUpdate = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => callbackRef.current(), 1000);
    };
    window.addEventListener("sahulat:admin:update", handleUpdate);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("sahulat:admin:update", handleUpdate);
    };
  }, []);
}
