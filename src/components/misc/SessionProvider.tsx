"use client";

import { SessionData } from "../../../interface/next-auth";
import { SessionProvider, useSession } from "next-auth/react";
import { useEffect, useRef } from "react";
import posthog from "posthog-js";

type Props = {
  children?: React.ReactNode;
  session: SessionData | null;
};

// Ties PostHog identity to the next-auth session: identify once the user is
// known (login, or an already-logged-in page load) and reset when an identified
// session ends. The distinct id is the app's user id, never the email.
const PostHogIdentify = () => {
  const { data, status } = useSession();
  const identifiedId = useRef<string | null>(null);
  const userId = data?.user?.id;
  const email = data?.user?.email;
  const name = data?.user?.fullName ?? data?.user?.name;
  const role = data?.user?.role;

  useEffect(() => {
    if (status === "authenticated" && userId) {
      if (identifiedId.current !== String(userId)) {
        if (identifiedId.current) {
          posthog.reset();
        }
        posthog.identify(String(userId), {
          ...(email ? { email } : {}),
          ...(name ? { name } : {}),
          ...(role ? { role } : {}),
        });
        identifiedId.current = String(userId);
      }
    } else if (status === "unauthenticated" && identifiedId.current) {
      posthog.reset();
      identifiedId.current = null;
    }
  }, [status, userId, email, name, role]);

  return null;
};

export const NextAuthProvider = ({ children }: Props) => {
  return (
    <SessionProvider>
      <PostHogIdentify />
      {children}
    </SessionProvider>
  );
};
