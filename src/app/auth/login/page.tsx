import { getCachedServerSession } from "@/authConfig";
import LoginForm from "@/components/forms/Login";
import {
  ADMIN_OVERVIEW_ROUTE,
  MY_LISTING_ROUTE,
  PROPERTIES_ROUTE,
} from "@/constants/routes";
import { USER_ROLE } from "@/constants/user";
import { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Login",
};

export default async function Page() {
  const session = await getCachedServerSession();
  const user = session?.user;

  if (session && user && (user.token || session.accessToken)) {
    switch (user.role) {
      case USER_ROLE.LANDLORD:
      case USER_ROLE.DEVELOPER:
      case USER_ROLE.LAWYER:
        redirect(MY_LISTING_ROUTE);
      case USER_ROLE.ADMIN:
        redirect(ADMIN_OVERVIEW_ROUTE);
      case USER_ROLE.BUYER:
      case USER_ROLE.AFFILIATE:
      default:
        redirect(PROPERTIES_ROUTE);
    }
  }

  return (
    <div className="w-full flex justify-center">
      <LoginForm />
    </div>
  );
}
