import { Response } from "express";
import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email());

// strictObject hylkää ylimääräiset kentät, esim. "role"
export const registerSchema = z.strictObject({
  username: z.string().trim().min(2).max(100),
  email,
  password: z.string().min(8).max(128),
});

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1).max(128),
});

export const createPostSchema = z.strictObject({
  title: z.string().trim().min(1).max(255),
  content: z.string().max(10000).optional(),
  published: z.boolean().optional(),
});

export const updatePostSchema = createPostSchema.partial();

// Palauttaa validoidun datan tai lähettää 400-vastauksen ja palauttaa null
export const parseBody = <T>(
  schema: z.ZodType<T>,
  body: unknown,
  res: Response,
): T | null => {
  const result = schema.safeParse(body);
  if (!result.success) {
    res.status(400).json({
      error: "Validation failed",
      details: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return null;
  }
  return result.data;
};

// Palauttaa id:n vain, jos se on kelvollinen positiivinen kokonaisluku
export const parseId = (value: unknown): number | null => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
};
