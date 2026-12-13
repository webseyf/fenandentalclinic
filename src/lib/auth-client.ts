import {
  ALL_PERMISSIONS,
  ALL_ROLES,
  DEFAULT_ROLE_PERMISSIONS,
  hasDefaultPermission,
  type Permission,
  type UserRole,
} from "./permissions";

export {
  ALL_PERMISSIONS,
  ALL_ROLES,
  DEFAULT_ROLE_PERMISSIONS,
  type Permission,
  type UserRole,
};

export function hasPermission(
  role: string,
  permission: Permission,
  customPermissions?: Permission[]
): boolean {
  if (customPermissions && Array.isArray(customPermissions)) {
    return customPermissions.includes(permission);
  }
  return hasDefaultPermission(role, permission);
}
