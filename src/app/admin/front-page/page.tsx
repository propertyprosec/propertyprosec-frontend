import React, { Suspense } from "react";
import { adminGuard } from "@/lib/admin";
import {
  fetchAllProductsAdmin,
  fetchAllPropertiesAdmin,
} from "@/services/admin.service";
import FrontPageMerchandisingManager from "@/components/admin/FrontPageMerchandisingManager";
import Spinner from "@/components/misc/Spinner";

export const metadata = {
  title: "Front-Page Merchandising | Admin",
};

async function FrontPageContent() {
  const { token } = await adminGuard();

  const [propertiesRes, productsRes] = await Promise.all([
    fetchAllPropertiesAdmin(
      token,
      { status: "published", limit: 40 },
      { cache: "no-store" }
    ).catch(() => null),
    fetchAllProductsAdmin(
      token,
      { status: "published", limit: 40 },
      { cache: "no-store" }
    ).catch(() => null),
  ]);

  const properties = propertiesRes?.data?.data || [];
  const products = productsRes?.data?.data || [];

  return (
    <FrontPageMerchandisingManager
      properties={properties}
      products={products}
    />
  );
}

export default function AdminFrontPage() {
  return (
    <Suspense
      fallback={
        <Spinner
          fullScreen={false}
          size="md"
          message="Loading front-page merchandising..."
        />
      }
    >
      <FrontPageContent />
    </Suspense>
  );
}
