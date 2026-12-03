import type { Prisma } from "../generated/prisma/client";
import bcrypt from "bcrypt";
import UserRepository from "../repositories/UserRepository";
import { HttpException } from "../utils/HttpExceptions";
import type { CreateUserInput, UpdateUserInput } from "../validations/UserValidations";

const userRepository = new UserRepository();

export default class UserService {
    private userRepository: UserRepository;
    constructor() {
        this.userRepository = userRepository;
    }
    async getAll() {
        return await this.userRepository.getAll();
    }
    async getById(id: string) {
        const user = await this.userRepository.getById(id);
        if (!user) throw new HttpException(404, "User not found");
        return user;
    }
    async getByKey(key: keyof Prisma.UserWhereInput, value: Prisma.UserWhereInput[typeof key]) {
        return await this.userRepository.getByKey(key, value);
    }
    async create(data: CreateUserInput) {
        const { password, ...rest } = data;
        const passwordHash = await bcrypt.hash(password, 10);
        return await this.userRepository.create({ ...rest, passwordHash });
    }
    async update(id: string, data: UpdateUserInput) {
        await this.getById(id);
        const { password, ...rest } = data;
        const updateData: Prisma.UserUpdateInput = { ...rest };
        if (password)
            updateData.passwordHash = await bcrypt.hash(password, 10);
        return await this.userRepository.update(id, updateData);
    }
    // Used by AuthService only: save (or clear, with null) the hash of the user's current refresh token
    async setRefreshTokenHash(id: string, refreshTokenHash: string | null) {
        return await this.userRepository.update(id, { refreshTokenHash });
    }
    // Used by AuthService only: record a successful login
    async recordLogin(id: string, refreshTokenHash: string) {
        return await this.userRepository.update(id, { refreshTokenHash, lastLoginAt: new Date() });
    }
    async delete(id: string) {
        await this.getById(id);
        await this.userRepository.delete(id);
    }
}