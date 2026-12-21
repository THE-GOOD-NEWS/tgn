import { redirect } from "next/navigation";
import { DASHBOARD_TABS, getCurrentUserAccess } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function AdminIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const access = await getCurrentUserAccess();

  if (access) {
    const firstAllowed = DASHBOARD_TABS.find(
      (tab) =>
        access.role === "ceo" ||
        access.permissions.includes(tab.requiredPermission)
    );
    if (firstAllowed) {
      redirect(`/${locale}${firstAllowed.href}`);
    }
  }

  redirect(`/${locale}/admin/notifications`);
}
