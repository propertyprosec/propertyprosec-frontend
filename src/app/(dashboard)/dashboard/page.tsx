import { getCachedServerSession } from "@/authConfig";
import {
  ADMIN_PROPERTIES_ROUTE,
  MY_LISTING_ROUTE,
  PROPERTIES_ROUTE,
  SIGN_IN_ROUTE,
} from "@/constants/routes";
import { USER_ROLE } from "@/constants/user";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await getCachedServerSession();
  const user = session?.user;

  if (!session || !user) {
    redirect(SIGN_IN_ROUTE);
  }

  switch (user.role) {
    case USER_ROLE.LANDLORD:
    case USER_ROLE.DEVELOPER:
    case USER_ROLE.LAWYER:
      redirect(MY_LISTING_ROUTE);
    case USER_ROLE.ADMIN:
      redirect(ADMIN_PROPERTIES_ROUTE);
    case USER_ROLE.BUYER:
    case USER_ROLE.AFFILIATE:
    default:
      redirect(PROPERTIES_ROUTE);
  }
}
