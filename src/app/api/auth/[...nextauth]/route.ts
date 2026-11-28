import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

// Log di awal untuk cek env
console.log("🔐 NEXTAUTH_SECRET:", process.env.NEXTAUTH_SECRET ? "ADA ✅" : "KOSONG ❌");
console.log("🔐 NEXTAUTH_URL:", process.env.NEXTAUTH_URL);

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          const username = credentials?.username?.trim() || "";
          const password = credentials?.password || "";

          console.log("🔍 Login attempt:", { username });

          if (!username || !password) {
            console.log("❌ Username atau password kosong");
            return null;
          }

          const user = await prisma.user.findUnique({
            where: { username },
          });

          if (!user) {
            console.log("❌ User tidak ditemukan:", username);
            return null;
          }

          console.log("✅ User ditemukan:", user.username, "| isActive:", user.isActive);

          if (!user.isActive) {
            console.log("❌ Akun nonaktif");
            return null;
          }

          const isPasswordValid = await bcrypt.compare(password, user.password);

          if (!isPasswordValid) {
            console.log("❌ Password salah");
            return null;
          }

          console.log("✅ Login berhasil:", user.username);

          return {
            id: user.id,
            name: user.nama,
            email: user.username,
            username: user.username,
            role: user.role,
          };
        } catch (err) {
          console.error("❌ Error di authorize:", err);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.username = user.username;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session.user as any).username = token.username;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60,
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: true,
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };