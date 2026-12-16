import { ApiError } from "@mono/auth";
import { z } from "zod";

/** What every Server Action answers (inside `wrapServerAction`) to arguments that fail their schema. */
export const INVALID_INPUT = "Data tidak valid";

/** A Server Action is a public endpoint: its arguments are untrusted, whatever the TypeScript types say. */
export function parseInput<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new ApiError(INVALID_INPUT, 400, 400);
  return parsed.data;
}

export const idSchema = z.uuid();

/** A person's or an organization's name, as the BE takes it. */
export const nameSchema = z
  .string()
  .trim()
  .min(1, "Nama wajib diisi")
  .max(120, "Nama maksimal 120 karakter");

/** An optional username: empty, or what the BE takes. */
export const usernameSchema = z
  .string()
  .trim()
  .refine((value) => value === "" || value.length >= 3, "Username minimal 3 karakter")
  .refine((value) => value.length <= 50, "Username maksimal 50 karakter")
  .refine(
    (value) => /^[A-Za-z0-9._-]*$/.test(value),
    "Username hanya boleh huruf, angka, titik, garis bawah, dan tanda hubung"
  );

/** Mirrors the BE's `pageQuery` (page >= 1, pageSize 1..100). */
export const pageParamsSchema = z
  .object({
    page: z.number().int().min(1).max(100_000),
    pageSize: z.number().int().min(1).max(100),
    q: z.string().max(200).optional(),
  })
  .strict();
