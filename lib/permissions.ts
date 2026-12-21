import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { ConnectDB } from "@/app/config/db";
import UserModel from "@/app/modals/userModel";
import RoleModel from "@/app/modals/roleModel";
import AuditLogModel, { AuditAction } from "@/app/modals/auditLogModel";

export interface PermissionDefinition {
  key: string;
  label: string;
  labelAr: string;
  group: string;
  groupAr: string;
  description: string;
}

export const PERMISSION_CATALOG: PermissionDefinition[] = [
  // Push Notifications
  {
    key: "notifications:view",
    label: "View Push Dashboard",
    labelAr: "عرض لوحة الإشعارات",
    group: "Push Notifications",
    groupAr: "إشعارات الدفع",
    description: "View stats, devices, broadcasts, and push activity logs",
  },
  {
    key: "notifications:send",
    label: "Send Push Broadcasts",
    labelAr: "إرسال الإشعارات",
    group: "Push Notifications",
    groupAr: "إشعارات الدفع",
    description: "Send manual push notifications to audiences",
  },
  {
    key: "notifications:manage",
    label: "Manage Devices & Cleanup",
    labelAr: "إدارة الأجهزة وتنظيفها",
    group: "Push Notifications",
    groupAr: "إشعارات الدفع",
    description: "Remove devices and prune unresponsive subscriptions",
  },
  // Finance (Workshops - future reports)
  {
    key: "finance:view",
    label: "View Finance Reports",
    labelAr: "عرض التقارير المالية",
    group: "Finance (Workshops)",
    groupAr: "المالية (الورش)",
    description: "Access workshops financial reports and revenue summaries",
  },
  {
    key: "finance:export",
    label: "Export Finance Reports",
    labelAr: "تصدير التقارير المالية",
    group: "Finance (Workshops)",
    groupAr: "المالية (الورش)",
    description: "Download CSV/PDF exports of finance reports",
  },
  // Articles / Editorial
  {
    key: "articles:view",
    label: "View Articles",
    labelAr: "عرض المقالات",
    group: "Articles",
    groupAr: "المقالات",
    description: "View articles and drafts in the dashboard",
  },
  {
    key: "articles:create",
    label: "Create Drafts",
    labelAr: "إنشاء مسودات",
    group: "Articles",
    groupAr: "المقالات",
    description: "Write new article drafts (guest writers / editors)",
  },
  {
    key: "articles:publish",
    label: "Publish / Edit Articles",
    labelAr: "نشر وتعديل المقالات",
    group: "Articles",
    groupAr: "المقالات",
    description: "Edit and publish articles live on the site",
  },
  // Workshops
  {
    key: "workshops:view",
    label: "View Workshops",
    labelAr: "عرض الورش",
    group: "Workshops",
    groupAr: "الورش",
    description: "View workshops and attendance requests",
  },
  {
    key: "workshops:manage",
    label: "Manage Workshops",
    labelAr: "إدارة الورش",
    group: "Workshops",
    groupAr: "الورش",
    description: "Create, edit, and manage workshop packages and requests",
  },
  // HR
  {
    key: "hr:view",
    label: "View HR Section",
    labelAr: "عرض الموارد البشرية",
    group: "HR",
    groupAr: "الموارد البشرية",
    description: "View team directory and HR tools",
  },
  {
    key: "hr:manage",
    label: "Manage HR",
    labelAr: "إدارة الموارد البشرية",
    group: "HR",
    groupAr: "الموارد البشرية",
    description: "Manage team records and hiring requests",
  },
  // Team & Users
  {
    key: "users:view",
    label: "View Team & Users",
    labelAr: "عرض المستخدمين",
    group: "Team & Access",
    groupAr: "الفريق والصلاحيات",
    description: "View user accounts, assigned roles, and overrides",
  },
  {
    key: "users:manage",
    label: "Manage User Roles & Overrides",
    labelAr: "تعديل أدوار وصلاحيات المستخدمين",
    group: "Team & Access",
    groupAr: "الفريق والصلاحيات",
    description: "Change user roles and assign extra/denied permissions",
  },
  // Roles & Audit
  {
    key: "roles:manage",
    label: "Manage Roles Matrix",
    labelAr: "إدارة مصفوفة الأدوار",
    group: "Governance",
    groupAr: "الحوكمة",
    description: "Create custom roles and toggle tab permissions for any role",
  },
  {
    key: "audit:view",
    label: "View Audit Logs",
    labelAr: "عرض سجل التعديلات",
    group: "Governance",
    groupAr: "الحوكمة",
    description: "Inspect who changed roles, permissions, and access",
  },
];

export const ALL_PERMISSION_KEYS = PERMISSION_CATALOG.map((p) => p.key);

export const VALID_PERMISSION_SET = new Set(ALL_PERMISSION_KEYS);

export interface DefaultRoleSeed {
  key: string;
  label: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
  isLocked: boolean;
}

export const DEFAULT_ROLES: DefaultRoleSeed[] = [
  {
    key: "ceo",
    label: "CEO",
    description: "Full unrestricted access to every tab, role, and audit log.",
    permissions: ALL_PERMISSION_KEYS,
    isSystem: true,
    isLocked: true,
  },
  {
    key: "admin",
    label: "Admin",
    description: "Operations administrator with push, articles, workshops, and user visibility.",
    permissions: [
      "notifications:view",
      "notifications:send",
      "notifications:manage",
      "articles:view",
      "articles:create",
      "articles:publish",
      "workshops:view",
      "workshops:manage",
      "users:view",
      "audit:view",
    ],
    isSystem: true,
    isLocked: false,
  },
  {
    key: "hr",
    label: "HR",
    description: "Human Resources access for team management and user directory.",
    permissions: ["hr:view", "hr:manage", "users:view"],
    isSystem: true,
    isLocked: false,
  },
  {
    key: "guest_writer",
    label: "Guest Writer",
    description: "Can view articles and create drafts without publishing.",
    permissions: ["articles:view", "articles:create"],
    isSystem: true,
    isLocked: false,
  },
];

export interface DashboardTabConfig {
  id: string;
  href: string;
  labelEn: string;
  labelAr: string;
  requiredPermission: string;
}

export const DASHBOARD_TABS: DashboardTabConfig[] = [
  {
    id: "notifications",
    href: "/admin/notifications",
    labelEn: "Push Notifications",
    labelAr: "إشعارات الدفع",
    requiredPermission: "notifications:view",
  },
  {
    id: "finance",
    href: "/admin/finance",
    labelEn: "Finance (Workshops)",
    labelAr: "المالية (الورش)",
    requiredPermission: "finance:view",
  },
  {
    id: "roles",
    href: "/admin/roles",
    labelEn: "Roles & Permissions",
    labelAr: "الأدوار والصلاحيات",
    requiredPermission: "roles:manage",
  },
  {
    id: "users",
    href: "/admin/users",
    labelEn: "Team & Access",
    labelAr: "الفريق والصلاحيات",
    requiredPermission: "users:view",
  },
  {
    id: "logs",
    href: "/admin/logs",
    labelEn: "Audit Logs",
    labelAr: "سجل التعديلات",
    requiredPermission: "audit:view",
  },
];

export async function ensureDefaultRoles(): Promise<void> {
  await ConnectDB();
  for (const seed of DEFAULT_ROLES) {
    await RoleModel.updateOne(
      { key: seed.key },
      {
        $setOnInsert: {
          key: seed.key,
          label: seed.label,
          description: seed.description,
          permissions: seed.permissions,
          isSystem: seed.isSystem,
          isLocked: seed.isLocked,
        },
      },
      { upsert: true }
    );
  }
}

export function sanitizePermissions(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const unique = new Set<string>();
  for (const item of input) {
    if (typeof item === "string" && VALID_PERMISSION_SET.has(item.trim())) {
      unique.add(item.trim());
    }
  }
  return Array.from(unique);
}

export function computeEffectivePermissions(
  roleKey: string,
  rolePermissions: string[] = [],
  extraPermissions: string[] = [],
  deniedPermissions: string[] = []
): string[] {
  const normalizedRole = (roleKey || "customer").toLowerCase().trim();
  if (normalizedRole === "ceo") {
    return [...ALL_PERMISSION_KEYS];
  }

  const effective = new Set<string>();
  for (const p of rolePermissions) {
    if (VALID_PERMISSION_SET.has(p)) effective.add(p);
  }
  for (const p of extraPermissions) {
    if (VALID_PERMISSION_SET.has(p)) effective.add(p);
  }
  for (const p of deniedPermissions) {
    effective.delete(p);
  }
  return Array.from(effective);
}

export interface CurrentUserAccess {
  authenticated: boolean;
  userId: string | null;
  email: string;
  name: string;
  role: string;
  roleLabel: string;
  permissions: string[];
  extraPermissions: string[];
  deniedPermissions: string[];
  hasAnyDashboardAccess: boolean;
}

export async function getCurrentUserAccess(): Promise<CurrentUserAccess | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return null;
  }

  await ensureDefaultRoles();

  const dbUser = await UserModel.findById(session.user.id)
    .select("_id email firstName lastName username role extraPermissions deniedPermissions")
    .lean<{
      _id: any;
      email?: string;
      firstName?: string;
      lastName?: string;
      username?: string;
      role?: string;
      extraPermissions?: string[];
      deniedPermissions?: string[];
    }>();

  if (!dbUser) return null;

  const roleKey = (dbUser.role || "customer").toLowerCase().trim();
  const roleDoc = await RoleModel.findOne({ key: roleKey })
    .select("key label permissions")
    .lean<{ key: string; label: string; permissions: string[] }>();

  const extraPermissions = sanitizePermissions(dbUser.extraPermissions);
  const deniedPermissions = sanitizePermissions(dbUser.deniedPermissions);

  const permissions = computeEffectivePermissions(
    roleKey,
    roleDoc?.permissions || [],
    extraPermissions,
    deniedPermissions
  );

  const fullName =
    [dbUser.firstName, dbUser.lastName].filter(Boolean).join(" ").trim() ||
    dbUser.username ||
    dbUser.email ||
    "User";

  const hasAnyDashboardAccess =
    roleKey === "ceo" ||
    DASHBOARD_TABS.some((tab) => permissions.includes(tab.requiredPermission)) ||
    permissions.length > 0;

  return {
    authenticated: true,
    userId: dbUser._id.toString(),
    email: dbUser.email || "",
    name: fullName,
    role: roleKey,
    roleLabel: roleDoc?.label || roleKey.toUpperCase(),
    permissions,
    extraPermissions,
    deniedPermissions,
    hasAnyDashboardAccess,
  };
}

export async function requirePermission(permission: string) {
  const access = await getCurrentUserAccess();
  if (!access) {
    return {
      authorized: false as const,
      status: 401,
      error: "Unauthorized",
      access: null,
    };
  }

  if (access.role === "ceo" || access.permissions.includes(permission)) {
    return {
      authorized: true as const,
      status: 200,
      error: null,
      access,
    };
  }

  return {
    authorized: false as const,
    status: 403,
    error: `Forbidden: missing permission '${permission}'`,
    access,
  };
}

export async function writeAuditLog(params: {
  actor: CurrentUserAccess;
  action: AuditAction;
  targetType: "role" | "user" | "system";
  targetId?: string | null;
  targetLabel?: string | null;
  details: string;
  metadata?: Record<string, any>;
}) {
  try {
    await ConnectDB();
    await AuditLogModel.create({
      actorId: params.actor.userId || null,
      actorEmail: params.actor.email || "unknown",
      actorRole: params.actor.role || "unknown",
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId || null,
      targetLabel: params.targetLabel || null,
      details: params.details,
      metadata: params.metadata || {},
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}
