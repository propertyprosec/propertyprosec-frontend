"use server";

import { $requestWithToken } from "@/api/general";
import { getAuthUserToken } from "./affiliates";
import { revalidateTag } from "next/cache";
import { cleanServerData, formatServerError } from "@/lib/general";
import { logToPostHog } from "@/lib/posthogLogger";

export const verifyTransaction = async (
  payload: {
    reference: string;
    planId?: string;
  },
  tag?: string
) => {
  try {
    const token = await getAuthUserToken();
    const response = await $requestWithToken.post(
      `/transactions`,
      token,
      payload
    );

    if (tag) {
      revalidateTag(tag);
    }

    logToPostHog("info", "Transaction verification succeeded", {
      has_plan_id: Boolean(payload.planId),
    });

    return cleanServerData(response);
  } catch (error) {
    logToPostHog("error", "Transaction verification failed", {
      has_plan_id: Boolean(payload.planId),
    });
    return formatServerError(error);
  }
};
