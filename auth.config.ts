import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { cache } from "react";

export const authConfig: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        token: {},
        tokenExpiresAt: {},
        user: {},
      },
      async authorize(credentials): Promise<any> {
        try {
          if (!credentials || !credentials.token) return null;
          const {
            token,
            tokenExpiresAt,
            user: serializedUser,
            ...rawUser
          } = credentials as Record<string, any>;

          let parsedUser: Record<string, any> = rawUser;
          if (typeof serializedUser === "string" && serializedUser.trim()) {
            try {
              const decoded = JSON.parse(serializedUser);
              if (decoded && typeof decoded === "object") {
                parsedUser = { ...rawUser, ...decoded };
              }
            } catch {
              // Fall back to flat credential fields if not JSON
            }
          }

          if (typeof parsedUser.resolvedAdminPermissions === "string") {
            try {
              const parsed = JSON.parse(parsedUser.resolvedAdminPermissions);
              if (Array.isArray(parsed)) {
                parsedUser.resolvedAdminPermissions = parsed;
              }
            } catch {
              parsedUser.resolvedAdminPermissions =
                parsedUser.resolvedAdminPermissions
                  .split(",")
                  .map((p: string) => p.trim())
                  .filter(Boolean);
            }
          }

          const userInfo = {
            token,
            expiresAt: tokenExpiresAt,
            ...parsedUser,
          };

          return userInfo;
        } catch (error) {
          console.log("error", error);
          throw error;
        }
      },
    }),
  ],
  pages: {
    signIn: "/auth/login",
    error: "/auth/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const expiresAtMillis = new Date(user.expiresAt).getTime();
        const currentMillis = Date.now();
        const futureMillis =
          Number.isFinite(expiresAtMillis) && expiresAtMillis > currentMillis
            ? expiresAtMillis
            : currentMillis + 24 * 60 * 60 * 1000;
        const futureSeconds = Math.floor(futureMillis / 1000);

        token.accessToken = user?.token;
        token.expiresAt = futureSeconds;
        token.user = user;
        token.expiresAtString = user.expiresAt;
      }
      return token;
    },

    async session({ session, token }) {
      if (token) {
        session.expires = token.expiresAtString as any;
        session.accessToken = token.accessToken;
        session.user = token.user as any;
      }

      return session;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60, // 24 hours
  },
};

export const getCachedServerSession = cache(async () => {
  return await getServerSession(authConfig);
});

