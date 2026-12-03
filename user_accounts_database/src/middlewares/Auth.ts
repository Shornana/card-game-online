import type { Request, Response, NextFunction } from "express";
import { HttpException } from "../utils/HttpExceptions";
import type { Role } from "../generated/prisma/client";
import { getPermissionsByRole, type Permission } from "../config/permissions";
import { JwtService } from "../services/JwtService";

// The logged-in user, taken from their access token
export type AuthUser = {
    id: string;
    username: string;
    role: Role;
};

export interface AuthRequest extends Request {
    user?: AuthUser;
}

const jwtService = new JwtService();

export default class Auth {
    // Checks the "Authorization: Bearer <access token>" header and sets req.user
    async verifyToken(req: AuthRequest, _res: Response, next: NextFunction): Promise<void> {
        try {
            const { authorization } = req.headers;
            if (!authorization) throw new HttpException(401, "Unauthorized");
            const [type, token] = authorization.split(" ");
            if (type !== "Bearer" || !token) throw new HttpException(401, "Unauthorized");
            const decoded = await jwtService.verifyAccessToken(token);
            if (!decoded.sub) throw new HttpException(401, "Unauthorized");
            req.user = { id: decoded.sub, username: decoded.username, role: decoded.role };
            next();
        } catch (err) {
            next(err);
        }
    }

    // Only lets the request through if the user has one of the allowed roles
    verifyRoles(allowedRoles: Role[]) {
        return (req: AuthRequest, _res: Response, next: NextFunction): void => {
            if (!req.user) throw new HttpException(403, "Forbidden");
            if (!allowedRoles.includes(req.user.role)) throw new HttpException(403, "Forbidden");
            next();
        };
    }

    // Only lets the request through if the user's role has the given permission
    verifyPermissions(permission: Permission) {
        return (req: AuthRequest, _res: Response, next: NextFunction): void => {
            if (!req.user) throw new HttpException(403, "Forbidden");
            if (!getPermissionsByRole(req.user.role).includes(permission))
                throw new HttpException(403, `You are forbidden to ${permission}`);
            next();
        };
    }
}