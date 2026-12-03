import { Role } from "../generated/prisma/client";
import { z } from "zod";

// Usernames: 3-20 characters, letters, numbers and underscores only.
// Stored in lowercase so "Jake" and "jake" count as the same name.
const username = z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Must be at least 3 characters long")
    .max(20, "Must be at most 20 characters long")
    .regex(/^[a-z0-9_]+$/, "Can only contain letters, numbers and underscores");

// Emails are trimmed and lowercased before being checked.
const email = z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Must be a valid email address"));

// bcrypt only uses the first 72 bytes of a password, so cap it there.
const password = z
    .string()
    .min(8, "Must be at least 8 characters long")
    .max(72, "Must be at most 72 characters long");

export const createUserSchema = z.object({
    username,
    email,
    password,
    role: z.enum(Role).optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = createUserSchema.partial();

export type UpdateUserInput = z.infer<typeof updateUserSchema>;

// Players registering cannot choose their own role.
export const registerUserSchema = createUserSchema.omit({ role: true });

export type RegisterUserInput = z.infer<typeof registerUserSchema>;

// Log in with either a username or an email, plus a password.
// The refine makes sure at least one of username/email is sent.
export const loginUserSchema = z
    .object({
        username: username.optional(),
        email: email.optional(),
        password: z.string().min(1, "Password is required"),
    })
    .refine((data) => data.username || data.email, {
        message: "Must provide a username or email",
        path: ["username"],
    });

export type LoginUserInput = z.infer<typeof loginUserSchema>;