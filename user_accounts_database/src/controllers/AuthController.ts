import type { Request, Response, NextFunction, CookieOptions } from "express";
import AuthService from "../services/AuthService";

// The refresh token lives in this cookie. JavaScript in the browser can't read it (httpOnly),
// and it is only sent to the /api/auth routes, which are the only ones that need it.
const CLEAR_COOKIE_OPTIONS: CookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth",
};

const COOKIE_OPTIONS: CookieOptions = {
    ...CLEAR_COOKIE_OPTIONS,
    maxAge: 24 * 60 * 60 * 1000, // 1 day, the same as REFRESH_TOKEN_EXPIRY
};

const authService = new AuthService();

export default class AuthController {
    private readonly authService: AuthService;
    constructor() {
        this.authService = authService;
    }
    async login(req: Request, res: Response, next: NextFunction) {
        try {
            const { accessToken, refreshToken } = await this.authService.login(req.body);
            res
                .cookie("jwt", refreshToken, COOKIE_OPTIONS)
                .status(200)
                .send({ accessToken });
        } catch (err) {
            next(err);
        }
    }
    async register(req: Request, res: Response, next: NextFunction) {
        try {
            const { accessToken, refreshToken } = await this.authService.register(req.body);
            res
                .cookie("jwt", refreshToken, COOKIE_OPTIONS)
                .status(201)
                .send({ accessToken });
        } catch (err) {
            next(err);
        }
    }
    async refresh(req: Request, res: Response, next: NextFunction) {
        try {
            // Refresh tokens are rotated: send the new one back in the cookie, replacing the old one
            console.log("Refresh cookie:", Boolean(req.cookies?.jwt));
            const { accessToken, refreshToken } = await this.authService.refresh(req.cookies.jwt);
            res
                .cookie("jwt", refreshToken, COOKIE_OPTIONS)
                .status(200)
                .send({ accessToken });
        } catch (err) {
            next(err);
        }
    }
    async logout(req: Request, res: Response, next: NextFunction) {
        try {
            const refreshToken = req.cookies.jwt;
            if (refreshToken) await this.authService.logout(refreshToken);
            res.clearCookie("jwt", CLEAR_COOKIE_OPTIONS).sendStatus(204);
        } catch (err) {
            next(err);
        }
    }
}
