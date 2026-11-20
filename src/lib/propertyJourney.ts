export type PropertyJourneyChannel =
  | "house_sale"
  | "land_sale"
  | "rent"
  | "product";

export interface JourneyMilestone {
  title: string;
  description: string;
}

export interface PropertyJourneyConfig {
  channel: PropertyJourneyChannel;
  channelBadge: string;
  channelLabel: string;
  primaryCtaLabel: string;
  modalTitle: string;
  buyerSectionTitle: string;
  submitButtonLabel: string;
  handoverNoun: string;
  counterpartyLabel: string;
  payerLabel: string;
  vendorDeliverButtonLabel: string;
  vendorDeliveredToast: string;
  buyerFeedbackHeading: string;
  buyerFeedbackSubheading: string;
  buyerReceivedQuestion: string;
  buyerReceivedYesLabel: string;
  buyerReceivedNoLabel: string;
  buyerSatisfiedQuestion: string;
  buyerConfirmReleaseLabel: string;
  paymentSteps: string[];
  milestones: [
    JourneyMilestone,
    JourneyMilestone,
    JourneyMilestone,
    JourneyMilestone
  ];
  escrowSteps: [
    JourneyMilestone,
    JourneyMilestone,
    JourneyMilestone,
    JourneyMilestone
  ];
}

export interface JourneyInput {
  itemType?: "property" | "product";
  categoryName?: string | null;
  propertyType?: string | null;
}

export function resolveJourneyChannel(
  input: JourneyInput
): PropertyJourneyChannel {
  if (input.itemType === "product") {
    return "product";
  }

  const category = input.categoryName?.trim().toLowerCase();
  if (category === "rent" || category === "shortlet") {
    return "rent";
  }

  const propType = input.propertyType?.trim().toLowerCase();
  if (propType === "land") {
    return "land_sale";
  }

  return "house_sale";
}

const JOURNEY_CONFIGS: Record<PropertyJourneyChannel, PropertyJourneyConfig> = {
  house_sale: {
    channel: "house_sale",
    channelBadge: "House Purchase • Keys & Title",
    channelLabel: "House Purchase → Key & Title Handover",
    primaryCtaLabel: "Buy Property (Pay into Prosec Escrow)",
    modalTitle: "Escrow-Protected House Purchase",
    buyerSectionTitle: "Buyer Information",
    submitButtonLabel: "Pay into Prosec Escrow",
    handoverNoun: "House Keys & Title Documents",
    counterpartyLabel: "Seller",
    payerLabel: "Buyer",
    vendorDeliverButtonLabel: "Confirm House Keys & Title Handed Over",
    vendorDeliveredToast:
      "House keys & title handover recorded. Buyer has 3 days to confirm collection.",
    buyerFeedbackHeading: "Confirm House Key & Title Document Collection",
    buyerFeedbackSubheading:
      "Confirming that you have collected the house keys and title documents releases the escrow payout to the seller. Reporting an issue freezes the funds for Prosec Admin review.",
    buyerReceivedQuestion:
      "Have you collected the house keys and title documents?",
    buyerReceivedYesLabel: "Keys & Docs Collected",
    buyerReceivedNoLabel: "Not Yet Collected",
    buyerSatisfiedQuestion:
      "Are the house condition and documents as inspected?",
    buyerConfirmReleaseLabel: "Confirm Key Collection & Release Payout",
    paymentSteps: [
      "You pay securely via Paystack into Prosec Escrow — capital never goes directly to the seller upfront.",
      "The property locks exclusively for you while the seller hands over the house keys and title documents.",
      "Once you confirm key & title collection in My Escrow Orders, Prosec releases the payout to the seller.",
    ],
    milestones: [
      {
        title: "1. Physical Inspection",
        description:
          "Book and pay the inspection fee so Prosec schedules your physical viewing.",
      },
      {
        title: "2. Capital in Prosec Escrow",
        description:
          "Pay listed price + 7.5% VAT into Prosec Escrow; the property locks immediately.",
      },
      {
        title: "3. House Key & Title Handover",
        description:
          "Seller completes closing, hands over keys & title documents, and marks handover complete.",
      },
      {
        title: "4. Buyer Confirmation & Seller Paid",
        description:
          "Confirm key collection in your dashboard so Prosec releases 90% to the seller.",
      },
    ],
    escrowSteps: [
      {
        title: "Capital in Prosec Escrow",
        description: "Payment verified and held safely by Prosec.",
      },
      {
        title: "Owner Handover (House Keys & Title Documents)",
        description: "Seller hands over keys and title documents.",
      },
      {
        title: "Buyer Confirmation",
        description: "Buyer confirms key and document collection.",
      },
      {
        title: "Payout Released to Owner",
        description: "Seller and affiliate wallets credited.",
      },
    ],
  },

  land_sale: {
    channel: "land_sale",
    channelBadge: "Land Purchase • Land Docs",
    channelLabel: "Land Purchase → Document & Allocation Handover",
    primaryCtaLabel: "Buy Land (Pay into Prosec Escrow)",
    modalTitle: "Escrow-Protected Land Purchase",
    buyerSectionTitle: "Land Buyer Information",
    submitButtonLabel: "Pay into Prosec Escrow",
    handoverNoun: "Survey, Allocation & Deed Documents",
    counterpartyLabel: "Landowner / Seller",
    payerLabel: "Land Buyer",
    vendorDeliverButtonLabel: "Confirm Land Documents Handed Over",
    vendorDeliveredToast:
      "Land document handover recorded. Buyer has 3 days to verify and confirm.",
    buyerFeedbackHeading: "Confirm Land Document Collection & Verification",
    buyerFeedbackSubheading:
      "Confirming that you have collected and verified the land documents (Survey / Allocation / Deed) releases escrow funds to the seller. Reporting an issue freezes the funds for Prosec Admin review.",
    buyerReceivedQuestion:
      "Have you collected the land documents (Survey / Allocation / Deed)?",
    buyerReceivedYesLabel: "Documents Collected",
    buyerReceivedNoLabel: "Not Yet Collected",
    buyerSatisfiedQuestion:
      "Are the land documents and plot allocation verified?",
    buyerConfirmReleaseLabel: "Confirm Document Collection & Release Payout",
    paymentSteps: [
      "You pay securely via Paystack into Prosec Escrow — capital stays with Prosec until documents are handed over.",
      "The plot locks for you while the seller executes and delivers your Survey Plan, Allocation Letter, and Deed.",
      "Once you verify and confirm your land documents in My Escrow Orders, Prosec releases the payout.",
    ],
    milestones: [
      {
        title: "1. Site Inspection",
        description:
          "Pay the inspection fee so Prosec coordinates site and boundary verification.",
      },
      {
        title: "2. Capital in Prosec Escrow",
        description:
          "Pay land price + 7.5% VAT into Prosec Escrow; land listing locks immediately.",
      },
      {
        title: "3. Land Document Handover",
        description:
          "Seller delivers Survey Plan, Allocation & Deed documents and marks handover complete.",
      },
      {
        title: "4. Document Verification & Seller Paid",
        description:
          "Verify and confirm land documents so Prosec releases 90% to the seller.",
      },
    ],
    escrowSteps: [
      {
        title: "Capital in Prosec Escrow",
        description: "Payment verified and held safely by Prosec.",
      },
      {
        title: "Owner Handover (Survey, Allocation & Deed Documents)",
        description: "Seller executes and delivers land documents.",
      },
      {
        title: "Land Buyer Confirmation",
        description: "Buyer verifies and confirms document collection.",
      },
      {
        title: "Payout Released to Owner",
        description: "Seller and affiliate wallets credited.",
      },
    ],
  },

  rent: {
    channel: "rent",
    channelBadge: "Apartment Rental • Move-In",
    channelLabel: "Apartment Rental → Escrow-Protected Move-In",
    primaryCtaLabel: "Rent Property (Pay into Prosec Escrow)",
    modalTitle: "Escrow-Protected Rent Payment",
    buyerSectionTitle: "Tenant Information",
    submitButtonLabel: "Pay Rent into Prosec Escrow",
    handoverNoun: "Tenancy Agreement, Keys & Move-In Access",
    counterpartyLabel: "Landlord",
    payerLabel: "Tenant",
    vendorDeliverButtonLabel: "Confirm Keys Handed Over (Tenant Move-In)",
    vendorDeliveredToast:
      "Apartment key handover recorded. Tenant has 3 days to confirm move-in.",
    buyerFeedbackHeading: "Confirm Key Collection & Apartment Move-In",
    buyerFeedbackSubheading:
      "Prosec holds 100% of your rent in escrow. Confirming that you have collected the keys and moved into the apartment releases the rent to the landlord.",
    buyerReceivedQuestion:
      "Have you collected the apartment keys and gained move-in access?",
    buyerReceivedYesLabel: "Keys Collected / Moved In",
    buyerReceivedNoLabel: "No Access / Keys Not Given",
    buyerSatisfiedQuestion:
      "Is the apartment ready for occupancy as inspected?",
    buyerConfirmReleaseLabel: "Confirm Move-In & Release Rent to Landlord",
    paymentSteps: [
      "You pay rent via Paystack into Prosec Escrow — tenants never pay rent directly to landlords upfront.",
      "The landlord sees your verified rent in Prosec, issues the tenancy agreement, and hands over the apartment keys.",
      "Once you collect keys and confirm move-in in My Escrow Orders, Prosec releases the rent payout to the landlord.",
    ],
    milestones: [
      {
        title: "1. Apartment Inspection",
        description:
          "Pay the inspection fee to tour the apartment and verify facilities before paying rent.",
      },
      {
        title: "2. Rent Held in Prosec Escrow",
        description:
          "Pay rent + 7.5% VAT into Prosec Escrow (or apply for a Prosec Rent Loan).",
      },
      {
        title: "3. Key Handover & Move-In",
        description:
          "Landlord prepares tenancy agreement, hands over apartment keys, and marks handover.",
      },
      {
        title: "4. Move-In Confirmed & Landlord Paid",
        description:
          "Confirm move-in in your dashboard so Prosec releases 90% to the landlord.",
      },
    ],
    escrowSteps: [
      {
        title: "Capital in Prosec Escrow",
        description: "Rent verified and held safely by Prosec.",
      },
      {
        title: "Owner Handover (Tenancy Agreement, Keys & Move-In Access)",
        description: "Landlord issues tenancy agreement and keys.",
      },
      {
        title: "Tenant Confirmation",
        description: "Tenant confirms keys collected and move-in.",
      },
      {
        title: "Payout Released to Owner",
        description: "Landlord and affiliate wallets credited.",
      },
    ],
  },

  product: {
    channel: "product",
    channelBadge: "Product Delivery",
    channelLabel: "Product Purchase → Escrow Delivery",
    primaryCtaLabel: "Buy Product",
    modalTitle: "Product Purchase",
    buyerSectionTitle: "Buyer Information",
    submitButtonLabel: "Complete Purchase",
    handoverNoun: "Ordered Item",
    counterpartyLabel: "Vendor",
    payerLabel: "Buyer",
    vendorDeliverButtonLabel: "Mark as Delivered",
    vendorDeliveredToast:
      "Buyer feedback window (3 days) has started for this order.",
    buyerFeedbackHeading: "Confirm Delivery & Satisfaction",
    buyerFeedbackSubheading:
      "Confirming received and satisfied immediately releases escrow funds to the vendor. Reporting an issue opens a dispute for admin review.",
    buyerReceivedQuestion: "Have you received this item?",
    buyerReceivedYesLabel: "Received",
    buyerReceivedNoLabel: "Not Received",
    buyerSatisfiedQuestion: "Are you satisfied with it?",
    buyerConfirmReleaseLabel: "Confirm & Release Funds",
    paymentSteps: [
      "You will be taken to Paystack to pay securely into Prosec escrow.",
      "Vendor delivers your order within the delivery window.",
      "Confirm delivery and satisfaction to release funds to the vendor.",
    ],
    milestones: [
      {
        title: "1. Order Checkout",
        description: "Confirm item details and delivery address.",
      },
      {
        title: "2. Capital in Prosec Escrow",
        description: "Payment + 7.5% VAT held safely by Prosec.",
      },
      {
        title: "3. Item Delivery",
        description: "Vendor delivers the item and marks it delivered.",
      },
      {
        title: "4. Confirmed & Vendor Paid",
        description: "Buyer confirms satisfaction to release payout.",
      },
    ],
    escrowSteps: [
      {
        title: "Capital in Prosec Escrow",
        description: "Payment verified and held safely by Prosec.",
      },
      {
        title: "Owner Handover (Ordered Item)",
        description: "Vendor delivers the item to buyer.",
      },
      {
        title: "Buyer Confirmation",
        description: "Buyer confirms receipt and satisfaction.",
      },
      {
        title: "Payout Released to Owner",
        description: "Vendor and affiliate wallets credited.",
      },
    ],
  },
};

export function getJourneyConfig(input: JourneyInput): PropertyJourneyConfig {
  const channel = resolveJourneyChannel(input);
  return JOURNEY_CONFIGS[channel];
}
