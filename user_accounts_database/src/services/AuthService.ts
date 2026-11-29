import crypto from "crypto";
import bcrypt from "bcrypt";
import UserService from "./UserService";
import { JwtService, type AuthTokens } from "./JwtService";
import type { LoginUserInput, RegisterUserInput } from "../validations/UserValidations";
import { HttpException } from "../utils/HttpExceptions";

const userService = new UserService();
const jwtService = new JwtService();

// Refresh tokens are stored as a SHA-256 hash, so a leaked database can't be used to log in.
const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

export default class AuthService {
    private readonly userService: UserService;
    private readonly jwtService: JwtService;
    constructor() {
        this.userService = userService;
        this.jwtService = jwtService;
    }

    // What goes inside the tokens: the user's id (sub), username and role. No email or password.
    private issueTokens(user: { id: string; username: string; role: string }): AuthTokens {
        return this.jwtService.genAuthTokens({ sub: user.id, username: user.username, role: user.role });
    }

    async login(data: LoginUserInput): Promise<AuthTokens> {
        let user = null;
        if (data.username) user = await this.userService.getByKey("username", data.username);
        else if (data.email) user = await this.userService.getByKey("email", data.email);
        if (!user || !(await bcrypt.compare(data.password, user.passwordHash)))
            throw new HttpException(400, "Wrong credentials");
        const tokens = this.issueTokens(user);
        await this.userService.recordLogin(user.id, hashToken(tokens.refreshToken));
        return tokens;
    }

    async register(data: RegisterUserInput): Promise<AuthTokens> {
        if (await this.userService.getByKey("username", data.username))
            throw new HttpException(409, "Username is already taken");
        if (await this.userService.getByKey("email", data.email))
            throw new HttpException(409, "Email is already registered");
        const newUser = await this.userService.create(data);
        const tokens = this.issueTokens(newUser);
        await this.userService.recordLogin(newUser.id, hashToken(tokens.refreshToken));
        return tokens;
    }

    // Swap a valid refresh token for a new pair of tokens. The old refresh token stops working.
    async refresh(refreshToken: string | undefined): Promise<AuthTokens> {
        if (!refreshToken) throw new HttpException(401, "Unauthorized");
        const decoded = await this.jwtService.verifyRefreshToken(refreshToken);
        const user = decoded.sub ? await this.userService.getByKey("id", decoded.sub) : null;
        if (!user) throw new HttpException(403, "Forbidden");
        if (user.refreshTokenHash !== hashToken(refreshToken)) {
            // A valid but old token was reused: it may have been stolen, so log this user out everywhere.
            await this.userService.setRefreshTokenHash(user.id, null);
            throw new HttpException(403, "Forbidden");
        }
        const tokens = this.issueTokens(user);
        await this.userService.setRefreshTokenHash(user.id, hashToken(tokens.refreshToken));
        return tokens;
    }

    async logout(refreshToken: string) {
        const user = await this.userService.getByKey("refreshTokenHash", hashToken(refreshToken));
        if (user) return await this.userService.setRefreshTokenHash(user.id, null);
    }
}