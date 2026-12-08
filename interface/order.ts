import { IMeta } from "./general";

export type OrderStatus =
  | "IN_ESCROW"
  | "DELIVERED"
  | "DISPUTED"
  | "WITHHELD"
  | "RELEASED"
  | "REFUNDED";

export interface IOrderParty {
  id: string;
  fullName?: string;
  email?: string;
  phoneNumber?: string;
}

export interface IOrder {
  id: string;
  buyerId: string;
  vendorId: string;
  affiliateId?: string | null;
  itemType: "property" | "product";
  itemId: string;
  itemTitle?: string | null;
  propertyCategory?: string | null;
  propertyType?: string | null;
  currency: string;
  price: number;
  vat: number;
  total: number;
  platformFee: number;
  vendorAmount: number;
  affiliateAmount: number;
  status: OrderStatus;
  paymentReference: string;
  buyerName?: string | null;
  buyerEmail?: string | null;
  buyerPhone?: string | null;
  deliveryAddress?: string | null;
  deliveryDeadline: string;
  deliveredAt?: string | null;
  autoReleaseAt?: string | null;
  buyerReceived?: boolean | null;
  buyerSatisfied?: boolean | null;
  complaint?: string | null;
  feedbackAt?: string | null;
  resolvedAt?: string | null;
  resolvedBy?: string | null;
  resolution?: string | null;
  resolutionNote?: string | null;
  createdAt: string;
  updatedAt?: string;
  buyer?: IOrderParty;
  vendor?: IOrderParty;
}

export interface IOrdersPaginatedResponse {
  data: IOrder[];
  meta: IMeta;
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function computeClientEscrowSplit(price: number) {
  const p = round2(Number(price) || 0);
  const vat = round2(p * 0.075);
  const platformFee = round2(p * 0.1);
  const affiliateAmount = round2(p * 0.025);
  return {
    price: p,
    vat,
    total: round2(p + vat),
    platformFee,
    vendorAmount: round2(p - platformFee),
    affiliateAmount,
    prosecNet: round2(platformFee - affiliateAmount),
  };
}
