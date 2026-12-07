import { useEffect, useRef } from "react";
import { useSocket } from "../lib/socket.js";

export default function useAdminRealtimeRefresh(callback) {
  const { socket } = useSocket();
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!socket) return undefined;
    let timer;
    const handleUpdate = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => callbackRef.current(), 1000);
    };
    socket.on("admin:update", handleUpdate);
    return () => {
      window.clearTimeout(timer);
      socket.off("admin:update", handleUpdate);
    };
  }, [socket]);
}
