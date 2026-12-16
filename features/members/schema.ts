import { z } from "zod";

import { pageOf } from "@/features/admin-shared/schema";
import { idSchema } from "@/features/admin-shared/validation";

export const memberRoleSchema = z.object({
  id: z.string(),
  name: z.string(),
  appId: z.string(),
  appName: z.string().optional(),
});

export const memberSchema = z.object({
  userId: z.string(),
  email: z.string(),
  username: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  isActive: z.boolean(),
  /** The account itself, across organizations; `isActive` is this membership only. */
  accountActive: z.boolean().optional(),
  mustChangePassword: z.boolean().optional(),
  roles: z.array(memberRoleSchema),
});

export const membersPageSchema = pageOf(memberSchema);

export const orgRoleSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  appId: z.string(),
  appName: z.string(),
});

export const removedMemberSchema = z.object({ userId: z.string() });

export const lookupStatusSchema = z.enum(["new", "existing", "member", "self"]);
export const lookupResultSchema = z.object({ status: lookupStatusSchema });
export type LookupStatus = z.infer<typeof lookupStatusSchema>;

export const addedMemberSchema = z.object({ member: memberSchema, created: z.boolean() });

const emailSchema = z.string().min(1, "Email wajib diisi").email("Email tidak valid");
export const lookupMemberSchema = z.object({ email: emailSchema });

/** `name` is given only for an account that does not exist yet. */
export const addMemberSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(1, "Nama wajib diisi").optional(),
  username: z.string().optional(),
  roleIds: z.array(idSchema).max(500),
});
export type AddMemberValues = z.infer<typeof addMemberSchema>;

export type Member = z.infer<typeof memberSchema>;
export type MembersPage = z.infer<typeof membersPageSchema>;
export type OrgRole = z.infer<typeof orgRoleSchema>;

export const createMemberSchema = z.object({
  email: z.string().min(1, "Email wajib diisi").email("Email tidak valid"),
  username: z.string(),
  name: z.string().min(1, "Nama wajib diisi"),
});
export type CreateMemberValues = z.infer<typeof createMemberSchema>;

export const existingMemberSchema = z.object({
  email: z.string().min(1, "Email wajib diisi").email("Email tidak valid"),
});
export type ExistingMemberValues = z.infer<typeof existingMemberSchema>;

export const memberRolesSchema = z.object({ roleIds: z.array(z.string()) });
export type MemberRolesValues = z.infer<typeof memberRolesSchema>;
