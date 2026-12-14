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
    async jwt({ token, user, trigger, session: updateData }) {
      if (trigger === "update" && updateData) {
        const current = token.user as any;

        // Only a genuine admin session may start impersonation (nesting is not allowed)
        if (
          updateData.impersonate &&
          current?.role === "admin" &&
          !token.impersonator
        ) {
          const { user: target, token: targetToken, expiresAt } =
            updateData.impersonate;
          if (target?.id && targetToken) {
            token.impersonator = {
              user: current,
              accessToken: token.accessToken,
              expiresAt: token.expiresAt,
              expiresAtString: token.expiresAtString as string | undefined,
            };
            const expiresAtMillis = new Date(expiresAt).getTime();
            token.accessToken = targetToken;
            token.expiresAt = Math.floor(
              (Number.isFinite(expiresAtMillis)
                ? expiresAtMillis
                : Date.now() + 2 * 60 * 60 * 1000) / 1000
            );
            token.expiresAtString = expiresAt;
            token.user = { ...target, token: targetToken, expiresAt };
          }
        } else if (updateData.stopImpersonation && token.impersonator) {
          const admin = token.impersonator as any;
          token.accessToken = admin.accessToken;
          token.expiresAt = admin.expiresAt;
          token.expiresAtString = admin.expiresAtString;
          token.user = admin.user;
          delete token.impersonator;
        }
        return token;
      }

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
        const impersonator = token.impersonator as any;
        (session as any).impersonating = impersonator
          ? {
              adminId: impersonator.user?.id,
              adminName: impersonator.user?.fullName,
            }
          : undefined;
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

