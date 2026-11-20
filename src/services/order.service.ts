import { $requestWithToken } from "@/api/general";
import { IOrder, IOrdersPaginatedResponse } from "@/interface/order";
import { safeServiceCall } from "@/lib/safeService";

export const fetchOrders = async (
  token: string,
  params?: {
    role?: "buyer" | "vendor";
    status?: string;
    page?: number;
    limit?: number;
  }
) => {
  return safeServiceCall(async () => {
    const query = new URLSearchParams();
    if (params?.role) query.append("role", params.role);
    if (params?.status && params.status !== "ALL") {
      query.append("status", params.status);
    }
    if (params?.page) query.append("page", String(params.page));
    if (params?.limit) query.append("limit", String(params.limit));

    const url = `/orders${query.toString() ? `?${query.toString()}` : ""}`;
    return $requestWithToken.get<IOrdersPaginatedResponse>(
      url,
      token,
      "no-cache"
    );
  });
};

export const markOrderDelivered = async (token: string, orderId: string) => {
  return $requestWithToken.patch<IOrder>(
    `/orders/${orderId}/delivered`,
    token,
    {}
  );
};

export const submitOrderFeedback = async (
  token: string,
  orderId: string,
  payload: {
    received: boolean;
    satisfied?: boolean;
    complaint?: string;
  }
) => {
  return $requestWithToken.patch<IOrder>(
    `/orders/${orderId}/feedback`,
    token,
    payload
  );
};

export const adminPayOrder = async (
  token: string,
  orderId: string,
  note?: string
) => {
  return $requestWithToken.patch<IOrder>(
    `/orders/${orderId}/admin/pay`,
    token,
    note ? { note } : {}
  );
};

export const adminWithholdOrder = async (
  token: string,
  orderId: string,
  note?: string
) => {
  return $requestWithToken.patch<IOrder>(
    `/orders/${orderId}/admin/withhold`,
    token,
    note ? { note } : {}
  );
};

export const adminRefundOrder = async (
  token: string,
  orderId: string,
  note?: string
) => {
  return $requestWithToken.patch<IOrder>(
    `/orders/${orderId}/admin/refund`,
    token,
    note ? { note } : {}
  );
};
