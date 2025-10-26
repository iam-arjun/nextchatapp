"use client";
import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import useSocket from "@/hooks/useSocket";
import { getMe } from "@/lib/api";

export default function ChatPage() {
  const { friendId } = useParams();
  const [currentUser, setCurrentUser] = useState(null);
  const [friend, setFriend] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [file, setFile] = useState(null);
  const [isFriendOnline, setIsFriendOnline] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const messageEndRef = useRef(null);
  const { socket } = useSocket(currentUser);

  // ----------- Load current user -----------
  useEffect(() => {
    const getMyself = async () => {
      const res = await getMe();
      const user = await res.json();
      setCurrentUser(user.user || null);
    };
    getMyself();
  }, []);

  // ----------- Load friend info -----------
  useEffect(() => {
    async function loadFriend() {
      const res = await fetch(`/api/users/${friendId}`);
      const data = await res.json();
      setFriend(data.user);
    }
    if (friendId) loadFriend();
  }, [friendId]);

  // ----------- Load chat history -----------
  useEffect(() => {
    async function fetchMessages() {
      const res = await fetch(`/api/messages?recipientId=${friendId}`);
      const data = await res.json();
      setMessages(data || []);
    }
    if (friendId) fetchMessages();
  }, [friendId]);

  // ----------- Socket listeners -----------
  useEffect(() => {
    if (!socket || !currentUser) return;

    socket.on("onlineUsers", (users) => {
      setOnlineUsers(users);
      const online = users.some((u) => u.id === friendId);
      setIsFriendOnline(online);
    });

    socket.on("userStatusChange", ({ userId, isOnline }) => {
      if (userId === friendId) setIsFriendOnline(isOnline);
    });

    socket.on("newMessage", (msg) => {
      if (
        (msg.senderId === friendId && msg.recipientId === currentUser?.id) ||
        (msg.senderId === currentUser?.id && msg.recipientId === friendId)
      ) {
        setMessages((prev) => [...prev, msg]);
      }
    });

    return () => {
      socket.off("newMessage");
      socket.off("onlineUsers");
      socket.off("userStatusChange");
    };
  }, [socket, currentUser, friendId]);

  // ----------- Auto-scroll to bottom -----------
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ----------- Upload to /api/upload -----------
  const uploadFile = async () => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("../api/upload", { method: "POST", body: formData });
    const data = await res.json();
    return data.url;
  };

  // ----------- Send text/media message -----------
  const sendMessage = async () => {
    if (!input.trim() && !file) return;

    let mediaUrl = null;
    let mediaType = null;

    if (file) {
      mediaUrl = await uploadFile();
      if (file.type.startsWith("image")) mediaType = "image";
      if (file.type.startsWith("video")) mediaType = "video";
    }

    const message = {
      senderId: currentUser.id,
      recipientId: friendId,
      text: input.trim() || null,
      mediaUrl,
      mediaType,
    };

    socket.emit("sendMessage", message);
    setInput("");
    setFile(null);
  };

  // ----------- UI -----------
  return (
    <div className="w-full flex flex-col h-screen bg-gray-100 dark:bg-slate-900">
      {/* ✅ Header showing selected friend */}
      <header className="p-4 bg-white dark:bg-slate-800 shadow flex items-center gap-3 sticky top-0 z-10">
        <div className="relative w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
          {friend?.fullName?.charAt(0).toUpperCase()}
          {/* ✅ Online indicator */}
          <span
            className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
              isFriendOnline ? "bg-green-500" : "bg-gray-400"
            }`}
          ></span>
        </div>
        <div>
          <h1 className="text-lg font-semibold">{friend?.fullName}</h1>
          <p className="text-sm text-gray-500">
            {isFriendOnline ? "Online" : "Offline"}
          </p>
        </div>
      </header>

      {/* Messages area */}
      <main className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg, i) => {
          const isMine = msg.senderId === currentUser?.id;
          const timestamp = new Date(
            msg.createdAt || Date.now()
          ).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

          return (
            <div
              key={i}
              className={`max-w-[75%] p-3 rounded-2xl ${
                isMine
                  ? "ml-auto bg-blue-500 text-white"
                  : "mr-auto bg-gray-200 dark:bg-slate-700 text-gray-900 dark:text-gray-100"
              }`}
            >
              {/* ✅ Render image or video */}
              {msg.mediaUrl && msg.mediaType === "image" && (
                <img
                  src={msg.mediaUrl}
                  alt="Sent"
                  className="rounded-lg mx-w-30 max-h-30 mb-2"
                />
              )}
              {msg.mediaUrl && msg.mediaType === "video" && (
                <video controls className="rounded-lg max-h-30 max-w-30 mb-2">
                  <source src={msg.mediaUrl} />
                </video>
              )}
              {msg.text && <div>{msg.text}</div>}
              <div className="text-xs mt-1 text-right opacity-70">
                {timestamp}
              </div>
            </div>
          );
        })}
        <div ref={messageEndRef}></div>
      </main>

      {/* Footer with file + message input */}
      <footer className="p-4 bg-white dark:bg-slate-800 border-t">
        <div className="flex items-center gap-3 max-w-4xl mx-auto w-full">
          <input
            type="file"
            accept="image/*,video/*"
            onChange={(e) => setFile(e.target.files[0])}
            className="text-sm"
          />
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            rows={2}
            className="flex-1 resize-none rounded-xl border p-3 dark:bg-slate-900"
          ></textarea>
          <button
            onClick={sendMessage}
            disabled={!input.trim() && !file}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
          >
            Send
          </button>
        </div>
        {file && (
          <div className="text-center mt-2 text-sm text-gray-600">
            Selected: {file.name}
          </div>
        )}
      </footer>
    </div>
  );
}
