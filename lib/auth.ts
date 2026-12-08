import crypto from "crypto";
import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import prisma from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

// Dummy bcrypt hash (cost 10) used to equalize timing when username does not exist
const DUMMY_BCRYPT_HASH =
  "$2b$10$CwTycUXWue0Thq9StjUM0uJ8l3h6tI2hN8q6t8c4W8q6t8c4W8q6u";

const LOGIN_RATE_LIMIT_IP = { windowMs: 15 * 60 * 1000, maxRequests: 15 };
const LOGIN_RATE_LIMIT_USER = { windowMs: 15 * 60 * 1000, maxRequests: 8 };

const nextAuthSecret = process.env.NEXTAUTH_SECRET;
if (!nextAuthSecret && process.env.NODE_ENV === "production") {
  console.error(
    "[SECURITY] NEXTAUTH_SECRET environment variable is missing! Authentication will reject tokens until configured.",
  );
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 12 * 60 * 60, // 12 hours for admin session
    updateAge: 60 * 60, // Refresh JWT once per hour of activity
  },
  jwt: {
    maxAge: 12 * 60 * 60,
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!process.env.NEXTAUTH_SECRET) {
          console.error("[SECURITY] Refusing admin login: NEXTAUTH_SECRET is not set.");
          return null;
        }

        const username =
          typeof credentials?.username === "string"
            ? credentials.username.trim()
            : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";

        if (!username || !password || username.length > 64 || password.length > 128) {
          return null;
        }

        const ip = getClientIp(req?.headers);
        const ipLimit = checkRateLimit(`login:ip:${ip}`, LOGIN_RATE_LIMIT_IP);
        const userLimit = checkRateLimit(
          `login:user:${username.toLowerCase()}`,
          LOGIN_RATE_LIMIT_USER,
        );
        if (!ipLimit.allowed || !userLimit.allowed) {
          console.warn(`[SECURITY] Rate-limited admin login attempt for "${username}" from ${ip}`);
          return null;
        }

        const admin = await prisma.admin.findUnique({
          where: { username },
        });

        if (!admin) {
          // Equalize response time to reduce username enumeration timing signal
          await bcrypt.compare(password, DUMMY_BCRYPT_HASH).catch(() => false);
          return null;
        }

        const passwordMatch = await bcrypt.compare(password, admin.password);
        if (!passwordMatch) {
          console.warn(`[SECURITY] Failed admin login for "${username}" from ${ip}`);
          return null;
        }

        return { id: admin.id, name: admin.username, role: "admin" as const };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id && token.role === "admin") {
        session.user.id = token.id;
        session.user.role = token.role;
      }
      return session;
    },
  },
  pages: {
    signIn: "/admin",
  },
  secret: nextAuthSecret,
};

export async function getAdminSession() {
  if (!process.env.NEXTAUTH_SECRET) return null;
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return null;
  }
  return session;
}

export async function requireAdminSession() {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Unauthorized! You are not the admin 🌸");
  }
  return session;
}

function safeBearerMatch(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    // Run dummy compare against itself to keep timing flat
    crypto.timingSafeEqual(expectedBuf, expectedBuf);
    return false;
  }
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Authorizes admin REST API calls via either:
 * 1. An authenticated NextAuth admin session cookie, OR
 * 2. A strong `Authorization: Bearer <API_ADMIN_TOKEN>` header (for native mobile apps),
 *    enabled only when `API_ADMIN_TOKEN` is configured with >= 32 characters.
 */
export async function isAuthorizedAdminApiRequest(req: Request): Promise<boolean> {
  const session = await getAdminSession();
  if (session) return true;

  const expectedToken = process.env.API_ADMIN_TOKEN?.trim();
  if (!expectedToken || expectedToken.length < 32) {
    return false;
  }

  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return false;
  }
  const providedToken = authHeader.slice(7).trim();
  if (!providedToken) return false;

  return safeBearerMatch(providedToken, expectedToken);
}
