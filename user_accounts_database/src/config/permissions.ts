import { Role } from "../generated/prisma/client";

export const permissions = {
    read: "read",
    create: "create",
    update: "update",
    delete: "delete",
} as const;

export type Permission = (typeof permissions)[keyof typeof permissions];

// Players can read; admins can do everything.
const permissionsByRole: Record<Role, Permission[]> = {
    [Role.USER]: [permissions.read],
    [Role.ADMIN]: [permissions.read, permissions.create, permissions.update, permissions.delete],
};

export const getPermissionsByRole = (role: Role): Permission[] => permissionsByRole[role] ?? [];