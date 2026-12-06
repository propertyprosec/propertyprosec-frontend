import React, { Suspense } from "react";
import { adminGuard } from "@/lib/admin";
import {
  fetchAdminCategories,
  fetchAdminPlatformSettings,
} from "@/services/admin-flexibility.service";
import CategoriesCatalogManager from "@/components/admin/CategoriesCatalogManager";
import ErrorDisplay from "@/components/misc/ErrorDisplay";
import Spinner from "@/components/misc/Spinner";
import { DEFAULT_PUBLIC_PLATFORM_CONFIG } from "@/services/platform-config.service";

export const metadata = {
  title: "Categories & Property Catalog | Admin",
};

async function CategoriesContent() {
  const { token } = await adminGuard();
  const [catsRes, settingsRes] = await Promise.all([
    fetchAdminCategories(token, undefined, { cache: "no-store" }),
    fetchAdminPlatformSettings(token, { cache: "no-store" }),
  ]);

  if (!catsRes?.success) {
    return (
      <ErrorDisplay
        message={catsRes?.message || "Failed to load categories and catalog."}
      />
    );
  }

  const catalog =
    settingsRes?.data?.settings?.property_catalog ||
    DEFAULT_PUBLIC_PLATFORM_CONFIG.propertyCatalog;

  return (
    <CategoriesCatalogManager
      categories={catsRes.data || []}
      propertyCatalog={catalog}
    />
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense
      fallback={
        <Spinner
          fullScreen={false}
          size="md"
          message="Loading categories & catalog..."
        />
      }
    >
      <CategoriesContent />
    </Suspense>
  );
}
