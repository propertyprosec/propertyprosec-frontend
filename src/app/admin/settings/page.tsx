import React, { Suspense } from "react";
import { adminGuard } from "@/lib/admin";
import {
  fetchAdminCategories,
  fetchAdminLocations,
  fetchAdminPlatformSettings,
} from "@/services/admin-flexibility.service";
import PlatformSettingsConsole from "@/components/admin/PlatformSettingsConsole";
import ErrorDisplay from "@/components/misc/ErrorDisplay";
import Spinner from "@/components/misc/Spinner";

export const metadata = {
  title: "Platform Settings & Rules | Admin",
};

async function SettingsContent() {
  const { token } = await adminGuard();
  const [settingsRes, catsRes, locationsRes] = await Promise.all([
    fetchAdminPlatformSettings(token, { cache: "no-store" }),
    fetchAdminCategories(token, undefined, { cache: "no-store" }),
    fetchAdminLocations(token, undefined, { cache: "no-store" }),
  ]);

  if (!settingsRes?.success || !settingsRes.data) {
    return (
      <ErrorDisplay
        message={
          settingsRes?.message || "Unable to load platform configuration."
        }
      />
    );
  }

  return (
    <PlatformSettingsConsole
      initialSettings={settingsRes.data.settings}
      categories={catsRes?.data || []}
      states={locationsRes?.data?.states || []}
      countries={locationsRes?.data?.countries || []}
    />
  );
}

export default function AdminPlatformSettingsPage() {
  return (
    <Suspense
      fallback={
        <Spinner
          fullScreen={false}
          size="md"
          message="Loading platform settings..."
        />
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
