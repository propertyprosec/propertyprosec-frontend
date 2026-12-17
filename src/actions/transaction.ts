"use server";

import { $requestWithToken } from "@/api/general";
import { getAuthUserToken } from "./affiliates";
import { revalidateTag } from "next/cache";
import { cleanServerData, formatServerError } from "@/lib/general";
import { after } from "next/server";
import { flushPostHogLogs, postHogLogger } from "@/lib/posthogLogs";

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

    postHogLogger.info("Transaction verification succeeded", {
      "action": "verifyTransaction",
      "has_plan": Boolean(payload.planId),
    });
    after(() => flushPostHogLogs());

    return cleanServerData(response);
  } catch (error) {
    postHogLogger.error("Transaction verification failed", {
      "action": "verifyTransaction",
      "has_plan": Boolean(payload.planId),
      "error_type": error instanceof Error ? error.name : typeof error,
    });
    after(() => flushPostHogLogs());

    return formatServerError(error);
  }
};
