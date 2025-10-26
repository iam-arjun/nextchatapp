import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { prisma } from "./lib/prisma.js";

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: "*" },
});

// In-memory map: userId -> socket.id
const onlineUsers = new Map();

io.on("connection", async (socket) => {
  const userId = socket.handshake.query.userId;
  if (!userId) return;

  console.log("🟢 User connected:", userId);

  // ----------- Check if any users exist in DB -----------
  const totalUsers = await prisma.user.count();
  if (totalUsers === 0) {
    console.log("⚠️ No users exist in the database!");
    socket.emit("noUsers", { message: "No users exist in the database." });
    return;
  }

  // ----------- Add this user as online -----------
  onlineUsers.set(userId, socket.id);

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { isOnline: true },
    });
  } catch (err) {
    console.error("Failed to update user online status:", err.message);
  }

  // ----------- Prepare list of online users (with names) -----------
  const allOnlineUsers = [];
  for (let [id] of onlineUsers) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, fullName: true },
    });
    if (user) allOnlineUsers.push(user);
  }

  console.log("✅ Current online users:", allOnlineUsers.map((u) => u.fullName));

  // ----------- Send updated list to everyone -----------
  io.emit("onlineUsers", allOnlineUsers);

  // ----------- Notify others that this user is online -----------
  socket.broadcast.emit("userStatusChange", { userId, isOnline: true });

  // ----------- Handle message sending -----------
  socket.on("sendMessage", async (msg) => {
    try {
      const saved = await prisma.message.create({
        data: {
          text: msg.text || null,
          mediaUrl: msg.mediaUrl || null,
          mediaType: msg.mediaType || null,
          sender: { connect: { id: msg.senderId } },
          recipient: { connect: { id: msg.recipientId } },
        },
        include: {
          sender: { select: { id: true, fullName: true } },
          recipient: { select: { id: true, fullName: true } },
        },
      });

      io.emit("newMessage", saved);
    } catch (err) {
      console.error("Error saving message:", err.message);
    }
  });

  // ----------- Handle disconnects -----------
  socket.on("disconnect", async () => {
    console.log("🔴 User disconnected:", userId);

    onlineUsers.delete(userId);

    try {
      await prisma.user.update({
        where: { id: userId },
        data: { isOnline: false },
      });
    } catch (err) {
      console.error("Error marking user offline:", err.message);
    }

    // Build updated list again
    const updatedOnlineUsers = [];
    for (let [id] of onlineUsers) {
      const user = await prisma.user.findUnique({
        where: { id },
        select: { id: true, fullName: true },
      });
      if (user) updatedOnlineUsers.push(user);
    }

    // Notify everyone
    io.emit("onlineUsers", updatedOnlineUsers);
    io.emit("userStatusChange", { userId, isOnline: false });
  });
});

const PORT = 4000;
httpServer.listen(PORT, () => {
  console.log(`✅ Socket.IO server running on http://localhost:${PORT}`);
});
