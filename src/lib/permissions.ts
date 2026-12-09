import { MemberRole } from "@prisma/client";

export type Permission =
  | "org:manage"
  | "properties:read"
  | "properties:write"
  | "tenants:read"
  | "tenants:write"
  | "tenancies:read"
  | "tenancies:write"
  | "rent:read"
  | "rent:write"
  | "payments:read"
  | "payments:write"
  | "payments:reverse"
  | "notifications:read"
  | "notifications:write"
  | "documents:read"
  | "documents:write"
  | "reports:read"
  | "maintenance:read"
  | "maintenance:write"
  | "expenses:read"
  | "expenses:write"
  | "settings:write";

const ROLE_PERMISSIONS: Record<MemberRole, Permission[]> = {
  OWNER: [
    "org:manage",
    "properties:read",
    "properties:write",
    "tenants:read",
    "tenants:write",
    "tenancies:read",
    "tenancies:write",
    "rent:read",
    "rent:write",
    "payments:read",
    "payments:write",
    "payments:reverse",
    "notifications:read",
    "notifications:write",
    "documents:read",
    "documents:write",
    "reports:read",
    "maintenance:read",
    "maintenance:write",
    "expenses:read",
    "expenses:write",
    "settings:write",
  ],
  PROPERTY_MANAGER: [
    "properties:read",
    "properties:write",
    "tenants:read",
    "tenants:write",
    "tenancies:read",
    "tenancies:write",
    "rent:read",
    "rent:write",
    "payments:read",
    "payments:write",
    "notifications:read",
    "notifications:write",
    "documents:read",
    "documents:write",
    "reports:read",
    "maintenance:read",
    "maintenance:write",
    "expenses:read",
    "expenses:write",
  ],
  ACCOUNTANT: [
    "properties:read",
    "tenants:read",
    "tenancies:read",
    "rent:read",
    "rent:write",
    "payments:read",
    "payments:write",
    "payments:reverse",
    "documents:read",
    "reports:read",
    "expenses:read",
    "expenses:write",
  ],
  READ_ONLY: [
    "properties:read",
    "tenants:read",
    "tenancies:read",
    "rent:read",
    "payments:read",
    "notifications:read",
    "documents:read",
    "reports:read",
    "maintenance:read",
    "expenses:read",
  ],
};

export function hasPermission(role: MemberRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
