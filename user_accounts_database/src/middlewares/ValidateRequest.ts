import type { Request, Response, NextFunction } from "express";
import { type z, ZodError } from "zod";
import { HttpValidationExceptions } from "../utils/HttpExceptions";

const ValidateRequest = (validationSchema: z.ZodType) => {
    return (req: Request, _res: Response, next: NextFunction) => {
        try {
            // Replace the body with the cleaned-up version (trimmed, lowercased, unknown fields removed)
            req.body = validationSchema.parse(req.body);
            next();
        } catch (err) {
            if (err instanceof ZodError) {
                const errorMessages = err.issues.map((issue) =>
                    issue.path.length ? `${issue.path.join(".")}: ${issue.message}` : issue.message
                );
                next(new HttpValidationExceptions(errorMessages));
                return;
            }
            // Not a validation error, so pass it on to the error handler
            next(err);
        }
    };
};

export default ValidateRequest;