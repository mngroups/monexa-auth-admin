import { z } from "zod";

import { pageOf } from "@/features/admin-shared/schema";
import { nameSchema, usernameSchema } from "@/features/admin-shared/validation";

export const userOrgSchema = z.object({
  id: z.string(),
  name: z.string(),
  isActive: z.boolean(),
});

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  username: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  isActive: z.boolean(),
  isPlatformAdmin: z.boolean(),
  mustChangePassword: z.boolean().optional(),
  createdAt: z.string(),
  orgs: z.array(userOrgSchema).optional(),
});

export const usersPageSchema = pageOf(userSchema);

export type User = z.infer<typeof userSchema>;
export type UsersPage = z.infer<typeof usersPageSchema>;

export const createUserSchema = z.object({
  email: z.string().min(1, "Email wajib diisi").email("Email tidak valid"),
  username: usernameSchema,
  name: nameSchema,
});
export type CreateUserValues = z.infer<typeof createUserSchema>;
