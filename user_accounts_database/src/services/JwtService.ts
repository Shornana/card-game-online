import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import { HttpException } from "../utils/HttpExceptions";

export type AuthTokens = {
    accessToken: string;
    refreshToken: string;
};

// Read a setting from .env and stop the server straight away if it is missing,
// rather than failing later when someone tries to log in.
function requireEnv(name: string): string {
    const value = process.env[name];
    if (!value) throw new Error(`Missing environment variable: ${name}`);
    return value;
}

const ACCESS_TOKEN_SECRET = requireEnv("ACCESS_TOKEN_SECRET");
const ACCESS_TOKEN_EXPIRY = requireEnv("ACCESS_TOKEN_EXPIRY") as SignOptions["expiresIn"];
const REFRESH_TOKEN_SECRET = requireEnv("REFRESH_TOKEN_SECRET");
const REFRESH_TOKEN_EXPIRY = requireEnv("REFRESH_TOKEN_EXPIRY") as SignOptions["expiresIn"];

export class JwtService {
    genAuthTokens(payload: object): AuthTokens {
        const accessToken = this.sign(payload, ACCESS_TOKEN_SECRET, {
            expiresIn: ACCESS_TOKEN_EXPIRY,
        });
        const refreshToken = this.sign(payload, REFRESH_TOKEN_SECRET, {
            expiresIn: REFRESH_TOKEN_EXPIRY,
        });
        return { accessToken, refreshToken };
    }
    verifyAccessToken(token: string): Promise<jwt.JwtPayload> {
        return this.verify(token, ACCESS_TOKEN_SECRET);
    }
    verifyRefreshToken(token: string): Promise<jwt.JwtPayload> {
        return this.verify(token, REFRESH_TOKEN_SECRET);
    }
    async verify(token: string, secret: string): Promise<jwt.JwtPayload> {
        const decoded: jwt.JwtPayload = await new Promise((resolve, reject) => {
            // Only accept tokens signed with HS256, the algorithm we sign with
            jwt.verify(token, secret, { algorithms: ["HS256"] }, (err, decoded) => {
                if (err) reject(new HttpException(403, "Forbidden"));
                else resolve(decoded as jwt.JwtPayload);
            });
        });
        return decoded;
    }
    sign(payload: object, secret: string, options?: SignOptions): string {
        return jwt.sign(payload, secret, { algorithm: "HS256", ...options });
    }
}