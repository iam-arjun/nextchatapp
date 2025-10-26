import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

export default function useSocket(currentUser) {
  const socketRef = useRef(null);
  const [onlineUsers, setOnlineUsers] = useState([]);

  useEffect(() => {
    if (!currentUser?.id) return;

    // Prevent duplicate socket connections
    if (!socketRef.current) {
      socketRef.current = io("http://localhost:4000", {
        query: { userId: currentUser.id },
        transports: ["websocket"],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 2000,
      });

      // ✅ Connected
      socketRef.current.on("connect", () => {
        console.log("✅ Connected:", socketRef.current.id);
      });

      // ✅ Initial Online Users List
      socketRef.current.on("onlineUsers", (users) => {
        console.log("📡 Received initial online users:", users);
        setOnlineUsers(users);
      });

      // ✅ Handle when any user connects/disconnects
      socketRef.current.on("userStatusChange", ({ userId, isOnline }) => {
        setOnlineUsers((prev) => {
          if (isOnline) {
            // If user just came online & not already in list
            if (!prev.some((u) => u.id === userId)) {
              return [...prev, { id: userId, fullName: "Unknown" }];
            }
            return prev;
          } else {
            // If user went offline → remove from list
            return prev.filter((u) => u.id !== userId);
          }
        });
      });

      // ✅ Optional: Listen for "noUsers" event from server
      socketRef.current.on("noUsers", (msg) => {
        console.warn("⚠️", msg.message);
        setOnlineUsers([]); // Clear if no users exist
      });

      // ✅ Disconnected
      socketRef.current.on("disconnect", (reason) => {
        console.log("⚠️ Disconnected:", reason);
        setOnlineUsers([]);
      });
    }

    // Cleanup on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [currentUser?.id]);

  return { socket: socketRef.current, onlineUsers };
}
