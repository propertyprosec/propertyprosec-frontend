import { getCachedServerSession } from "@/authConfig";
import ErrorDisplay from "@/components/misc/ErrorDisplay";
import ProfileWrapper from "@/components/profiles/ProfileWrapper";
import { SIGN_IN_ROUTE } from "@/constants/routes";
import { fetchCountries } from "@/services/location.service";
import { fetchUserById } from "@/services/user.service";
import { redirect } from "next/navigation";
import React from "react";

type IParams = Promise<{
  id: string;
}>;

async function Page({ params }: { params: IParams }) {
  const session = await getCachedServerSession();
  const token = session?.accessToken || (session?.user as { token?: string } | undefined)?.token;

  if (!session || !token) {
    redirect(SIGN_IN_ROUTE);
  }

  const { id: userId } = await params;

  const [user, countries] = await Promise.all([
    fetchUserById(userId, token),
    fetchCountries(),
  ]);
  if (!user?.success || !user?.data) {
    return (
      <ErrorDisplay
        message={user?.message || "An error occured while fetching user details"}
      />
    );
  }
  return (
    <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-6 max-w-7xl">
      <ProfileWrapper user={user.data} countries={countries?.data || []} />
    </div>
  );
}

export default Page;
