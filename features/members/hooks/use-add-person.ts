"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { reasonOf } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { nameSchema, usernameSchema } from "@/features/admin-shared/validation";
import { toast } from "@/lib/toast";

import { type LookupStatus, lookupMemberSchema } from "../schema";
import type { MemberScope } from "../scope";
import { useCanAssignAccess } from "./use-can-assign-access";
import { useAddMember, useLookupMember } from "./use-members";

type AddPersonFields = { email: string; name: string; username: string };

const emailStepSchema = lookupMemberSchema.extend({ name: z.string(), username: z.string() });
const newAccountSchema = emailStepSchema.extend({
  name: nameSchema,
  username: usernameSchema,
});

export type AddPersonOptions = {
  scope: MemberScope;
  onDone: (result: { created: boolean }) => void;
  /** Gets a new account's temporary password; keep it in component state only. */
  onSecret: (temporaryPassword: string) => void;
  /** Shows a person who is already a member; without it the form only says so. */
  onShowMember?: (email: string) => void;
  submitLabel?: string;
};

/**
 * "Tambah orang": look the email up, then ask only for what is missing. The
 * answer belongs to the email it was asked for, so editing the email is enough
 * to go back to the first step.
 */
export function useAddPerson({
  scope,
  onDone,
  onSecret,
  onShowMember,
  submitLabel = "Tambahkan",
}: AddPersonOptions) {
  const canAssign = useCanAssignAccess();
  const [found, setFound] = useState<{ email: string; status: LookupStatus } | null>(null);
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const lookup = useLookupMember(scope);
  const add = useAddMember(scope, onSecret);

  const form = useForm<AddPersonFields>({
    mode: "onChange",
    defaultValues: { email: "", name: "", username: "" },
    resolver: (values, context, options) => {
      const isNew = found?.email === values.email && found.status === "new";
      return zodResolver(isNew ? newAccountSchema : emailStepSchema)(values, context, options);
    },
  });
  const email = form.watch("email");
  const status = found?.email === email ? found.status : null;
  const canChooseAccess = canAssign && (status === "new" || status === "existing");

  const submit = form.handleSubmit(async (values) => {
    if (status === null) {
      try {
        setFound({ email: values.email, status: await lookup.mutateAsync(values.email) });
      } catch (error) {
        form.setError("email", { message: getErrorMessage(error) });
      }
      return;
    }
    if (status === "member") {
      onShowMember?.(values.email);
      return;
    }
    try {
      const { created } = await add.mutateAsync({
        email: values.email,
        ...(status === "new" ? { name: values.name, username: values.username } : {}),
        roleIds: canChooseAccess ? roleIds : [],
      });
      if (!created) toast.success("Orang ditambahkan ke organisasi.");
      onDone({ created });
    } catch (error) {
      // Anything else was toasted by the mutation.
      const reason = reasonOf(error);
      if (reason === "username_taken") {
        form.setError("username", { message: getErrorMessage(error) });
      } else if (reason === "member_exists") {
        setFound({ email: values.email, status: "member" });
      }
    }
  });

  const pending = lookup.isPending || add.isPending;
  const label = status === null ? "Lanjut" : status === "member" ? "Lihat di daftar" : submitLabel;
  return {
    form,
    scope,
    status,
    roleIds,
    setRoleIds,
    canChooseAccess,
    submit: () => void submit(),
    /** The form's one button; null when there is nothing left to do. */
    primary: status === "member" && !onShowMember ? null : { label, pending },
  };
}

export type AddPerson = ReturnType<typeof useAddPerson>;
