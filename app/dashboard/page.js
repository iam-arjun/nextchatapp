"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import useSocket from "@/hooks/useSocket";
import { getMe } from "@/lib/api";

export default function Dashboard() {
   const router = useRouter();
  const [users, setUsers] = useState([]);
  const [friends, setFriends] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const { socket, onlineUsers } = useSocket(currentUser);

  // ------------------- Fetch Data -------------------
  useEffect(() => {
    const getMyself = async () => {
      const res = await getMe();
      const user = await res.json();
      setCurrentUser(user.user || null);
    };
    getMyself();
    fetchData();
    fetchFriends();
  }, []);

  useEffect(() => {
    console.log("users", users);
    console.log("onlineusers", onlineUsers);
    console.log("friends", friends);
  }, [users, onlineUsers, friends]);
  async function fetchData() {
    try {
      const res = await fetch("../api/users");
      const data = await res.json();
      setUsers(data.users || []);
    } catch (err) {
      console.error(err);
    }
  }

  async function fetchFriends() {
    try {
      const res = await fetch("../api/friends/list");
      const data = await res.json();
      setFriends(data.friends || []);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleAddFriend(receiverId) {
    try {
      setLoading(true);
      await fetch("../api/friends/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId: receiverId }),
      });
      await fetchData();
    } finally {
      setLoading(false);
    }
  }

  async function handleAccept(requestId) {
    try {
      setLoading(true);
      await fetch("../api/friends/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId }),
      });
      await Promise.all([fetchData(), fetchFriends()]);
    } finally {
      setLoading(false);
    }
  }

  // Helper to check if user is online
  const isUserOnline = (userId) => {
    return onlineUsers?.some((u) => u.id === userId);
  };

  // ------------------- UI -------------------
  return (
    <div className="w-full min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      {/* Navbar */}
      <header className="bg-white dark:bg-gray-800 shadow-sm py-4 px-8 flex justify-between items-center sticky top-0 z-10">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        {currentUser && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
              {currentUser.fullName?.charAt(0).toUpperCase()}
            </div>
            <span>{currentUser.fullName}</span>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-10 px-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ---------- Left: All Users ---------- */}
        <section className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4">All Users</h2>
          <div className="space-y-4 max-h-[70vh] overflow-y-auto">
            {users.map((user) => (
              <div
                key={user.id}
                className="flex justify-between items-center bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 p-3 rounded-xl transition"
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center font-semibold text-gray-800 dark:text-gray-200">
                      {user.name?.charAt(0).toUpperCase()}
                    </div>
                      <div>
         
                  </div>
                    {/* ✅ Online indicator */}
                    {isUserOnline(user.id) && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-gray-800 bg-green-500"></span>
                    )}
                  </div>
                  <div>
                    <p className="font-medium">{user.name}</p>
                  </div>
                </div>
                {user.id === currentUser?.id ? (
                  <span className="text-gray-400 text-sm">You</span>
                ) : user.friendshipStatus === "friends" ? (
                  <span className="text-green-600 text-sm font-semibold">
                    ✅ Friends
                  </span>
                ) : user.friendshipStatus === "pending" ? (
                  <button
                    disabled
                    className="bg-yellow-400 text-white text-sm px-3 py-1 rounded-lg opacity-70 cursor-not-allowed"
                  >
                    Pending
                  </button>
                ) : user.friendshipStatus === "incoming" ? (
                  <button
                    onClick={() => handleAccept(user.friendRequestId)}
                    disabled={loading}
                    className="bg-green-500 hover:bg-green-600 text-white text-sm px-3 py-1 rounded-lg transition"
                  >
                    Accept
                  </button>
                ) : (
                  <button
                    onClick={() => handleAddFriend(user.id)}
                    disabled={loading}
                    className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-3 py-1 rounded-lg transition"
                  >
                    Add Friend
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ---------- Middle: Friends List ---------- */}
        <section className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Friends List</h2>
          <ul className="space-y-3 max-h-[70vh] overflow-y-auto">
            {friends.length === 0 ? (
              <li className="text-gray-500 text-center py-8">
                No friends yet 😢
              </li>
            ) : (
              friends.map((friend) => (
                <li
                  key={friend.id}
                  className="flex justify-between items-center bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 p-3 rounded-xl transition"  onClick={() => router.push(`/chat/${friend.id}`)}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center font-semibold text-gray-800 dark:text-gray-200">
                        {friend.fullName.charAt(0).toUpperCase()}
                      </div>
                      <span
                        className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-gray-800 ${
                          isUserOnline(friend.id)
                            ? "bg-green-500"
                            : "bg-gray-400"
                        }`}
                      ></span>
                    </div>
                    <span className="font-medium">{friend.fullName}</span>
                  </div>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* ---------- Right: Online Users ---------- */}
        {/* <section className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Online Users</h2>
          <ul className="space-y-3 max-h-[70vh] overflow-y-auto">
            {onlineUsers.length === 0 ? (
              <li className="text-gray-500 text-center py-8">
                No one is online 😴
              </li>
            ) : (
              onlineUsers.map((user) => (
                <li
                  key={user.id}
                  className="flex items-center gap-3 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 p-3 rounded-xl transition"
                >
                  <div className="w-10 h-10 rounded-full bg-green-200 flex items-center justify-center font-semibold text-gray-800">
                    {user.fullName?.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-medium">{user.fullName}</span>
                </li>
              ))
            )}
          </ul>
        </section> */}
      </main>
    </div>
  );
}
