"use client";
import { createContext, useContext, useEffect, useRef } from "react";
import io from "socket.io-client";

const SocketContext = createContext(null);

export const SocketProvider = ({ userId, children }) => {
  const socketRef = useRef(null);

  useEffect(() => {
    if (!userId) return;
    socketRef.current = io("/", { query: { userId:userId } });

    socketRef.current.on("connect", () => console.log("✅ Socket connected"));
    socketRef.current.on("disconnect", () => console.log("❌ Socket disconnected"));

    return () => {
      socketRef.current?.disconnect();
    };
  }, [userId]);

  return (
    <SocketContext.Provider value={socketRef.current}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
