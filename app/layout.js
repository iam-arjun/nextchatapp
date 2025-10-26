import "./globals.css";
import { SocketProvider } from "@/context/SocketContext";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
export const metadata = {
  title: "Chat App",
  description: "Frontend Chat UI with Next.js + Tailwind",
};

export default async function RootLayout({ children }) {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  const user = token ? verifyToken(token) : null;
  console.log("user", user);
  return (
    <html lang="en">
      <head>
        <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
      </head>
      <body className="min-h-screen flex justify-center items-center">
       {children}
      </body>
    </html>
  );
}
