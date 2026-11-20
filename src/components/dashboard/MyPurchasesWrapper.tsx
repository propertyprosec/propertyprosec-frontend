import EmptyState from "@/components/misc/Empty";
import ErrorDisplay from "@/components/misc/ErrorDisplay";
import MyPurchases from "@/components/dashboard/MyPurchases";
import { ensureAuthenticatedSession, withServerAuth } from "@/lib/serverAuthGuard";
import { fetchMyPurchasedProperties } from "@/services/user.service";
import { getServerSession } from "next-auth";
import { authConfig } from "@/authConfig";
import { USER_ROLE } from "@/constants/user";
import { redirect } from "next/navigation";
import { SIGN_IN_ROUTE } from "@/constants/routes";
import React from "react";

const isNextRedirectError = (error: unknown) =>
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    (error as { digest: string }).digest === "NEXT_REDIRECT";

interface IProps {
    searchParams: {
        page?: string;
        per_page?: string;
        sort_by?: string;
        order?: string;
        [key: string]: string | string[] | undefined;
    };
}

export default async function MyPurchasesWrapper({ searchParams }: IProps) {
    const session = ensureAuthenticatedSession(await getServerSession(authConfig));
    const token = session.user?.token || session.accessToken || "";
    const user = session.user;

    if (user.role !== USER_ROLE.BUYER) {
        return (
            <MyPurchases
                purchases={[]}
                meta={{
                    total: 0,
                    perPage: 20,
                    currentPage: 1,
                    lastPage: 1,
                    firstPage: 1,
                    firstPageUrl: "",
                    lastPageUrl: "",
                    nextPageUrl: null,
                    previousPageUrl: null,
                }}
            />
        );
    }

    try {
        const purchases = await withServerAuth(() =>
            fetchMyPurchasedProperties(
                token,
                {
                    page: searchParams?.page || "1",
                    per_page: searchParams?.per_page || "20",
                    sort_by: searchParams?.sort_by || "created_at",
                    order: searchParams?.order || "desc",
                },
                {
                    cache: "force-cache",
                    next: {
                        revalidate: 300,
                        tags: [
                            "my-purchases",
                            user?.id ? `my-purchases-${user.id}` : undefined,
                        ].filter(Boolean) as string[],
                    },
                }
            )
        );

        if (!purchases?.success) {
            return <ErrorDisplay message="Failed to fetch purchased properties" />;
        }

        return (
            <MyPurchases
                purchases={purchases.data?.purchases || []}
                meta={
                    purchases.data?.meta || {
                        total: 0,
                        perPage: 20,
                        currentPage: 1,
                        lastPage: 1,
                        firstPage: 1,
                        firstPageUrl: "",
                        lastPageUrl: "",
                        nextPageUrl: null,
                        previousPageUrl: null,
                    }
                }
            />
        );
    } catch (error) {
        if (isNextRedirectError(error)) throw error;
        return <ErrorDisplay message="Failed to fetch purchased properties" />;
    }
}
