import { z } from "zod";
import {
  isCommercialPropertyType,
  isLandPropertyType,
} from "@/store/data/property";

export const PropertyFormSchema = z.object({
  // Step 1: Basics & Location
  title: z.string().min(3, "Title must be at least 3 characters long."),
  categoryId: z.string().min(1, "Please select the category of the property."),
  type: z.string().min(1, "Please select the type of property."),
  stateId: z.string().min(1, "Please select the state of the property."),
  cityId: z.string().min(1, "Please select the city of the property."),
  address: z.string().min(1, "Please enter the area / address of the property."),
  street: z.string().min(1, "Please enter the street / estate of the property."),

  // Step 2: Specs, Features & Pricing
  bedrooms: z.string().optional(),
  bathrooms: z.string().optional(),
  toilets: z.string().optional(),
  size: z.string().optional(),
  sizeUnit: z
    .enum(["sqm", "plots", "acres", "hectares"])
    .default("sqm"),
  titleDocument: z.string().optional(),
  furnishing: z.string().optional(),
  propertyCondition: z.string().optional(),
  parkingSpaces: z.string().optional(),
  minNights: z.string().optional(),
  maxGuests: z.string().optional(),
  amenities: z.array(z.string()).default([]),
  price: z.string().min(1, "Please enter the price of the property."),
  currency: z.string().min(1, "Please select the currency of the property."),
  append: z.string().optional(),
  negotiable: z.boolean().default(false),
  serviceCharge: z.string().optional(),
  cautionFee: z.string().optional(),

  // Step 3: Description
  description: z
    .string()
    .min(10, "Description must be at least 10 characters long."),
}).superRefine((data, ctx) => {
  for (const issue of getConditionalPropertyErrors(data)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [issue.field],
      message: issue.message,
    });
  }
});

export type PropertyFormData = z.infer<typeof PropertyFormSchema>;

export const PROPERTY_STEP_1_FIELDS: (keyof PropertyFormData)[] = [
  "title",
  "categoryId",
  "type",
  "stateId",
  "cityId",
  "address",
  "street",
];

export const PROPERTY_STEP_2_FIELDS: (keyof PropertyFormData)[] = [
  "bedrooms",
  "bathrooms",
  "toilets",
  "size",
  "price",
  "currency",
];

export const PROPERTY_STEP_3_FIELDS: (keyof PropertyFormData)[] = [
  "description",
];

export function getConditionalPropertyErrors(
  data: Partial<PropertyFormData>
): { field: keyof PropertyFormData; message: string }[] {
  const issues: { field: keyof PropertyFormData; message: string }[] = [];
  const isLand = isLandPropertyType(data.type);
  const isCommercial = isCommercialPropertyType(data.type);

  if (isLand) {
    const sizeNum = Number(data.size);
    if (!data.size?.trim() || Number.isNaN(sizeNum) || sizeNum <= 0) {
      issues.push({
        field: "size",
        message: "Please enter a valid land / plot size.",
      });
    }
  } else if (isCommercial) {
    if (!data.toilets?.trim() || Number(data.toilets) < 0) {
      issues.push({
        field: "toilets",
        message: "Please enter the number of toilets / restrooms.",
      });
    }
  } else {
    if (!data.bedrooms?.trim() || Number(data.bedrooms) < 0) {
      issues.push({
        field: "bedrooms",
        message: "Please enter the number of bedrooms.",
      });
    }
    if (!data.bathrooms?.trim() || Number(data.bathrooms) < 0) {
      issues.push({
        field: "bathrooms",
        message: "Please enter the number of bathrooms.",
      });
    }
    if (!data.toilets?.trim() || Number(data.toilets) < 0) {
      issues.push({
        field: "toilets",
        message: "Please enter the number of toilets.",
      });
    }
  }

  const numericPrice = parseInt(String(data.price || "").replace(/\D/g, ""), 10);
  if (!data.price?.trim() || Number.isNaN(numericPrice) || numericPrice <= 0) {
    issues.push({
      field: "price",
      message: "Please enter a valid price greater than 0.",
    });
  }

  return issues;
}
