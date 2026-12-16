"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError } from "@mono/auth";
import { Button, FloatingInput, Form, PageHeader } from "@mono/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";

import { toSlug } from "../helpers/to-slug";
import { useCreateOrg } from "../hooks/use-orgs";
import { type OrgFormValues, orgFormSchema } from "../schema";
import { SetupSteps } from "./setup-steps";

/** Step 1: the organization exists from here on, so leaving later loses nothing. */
export function OrgCreateStep() {
  const router = useRouter();
  const create = useCreateOrg();
  // A second click can come before the first one's re-render disables the button.
  const submitting = useRef(false);
  const form = useForm<OrgFormValues>({
    resolver: zodResolver(orgFormSchema),
    mode: "onChange",
    defaultValues: { name: "", slug: "" },
  });
  const { isValid, dirtyFields } = form.formState;
  const name = form.watch("name");
  // Only typing marks the field dirty, not the suggestion below; emptying it brings that back.
  const codeEdited = dirtyFields.slug === true;

  useEffect(() => {
    if (!codeEdited) form.setValue("slug", toSlug(name), { shouldValidate: name !== "" });
  }, [name, codeEdited, form]);

  const submit = form.handleSubmit(async (values) => {
    if (submitting.current) return;
    submitting.current = true;
    try {
      const org = await create.mutateAsync(values);
      // Replace: Back must not return to a filled form for an organization that now exists.
      router.replace(`/orgs/${encodeURIComponent(org.id)}/setup?step=aplikasi`);
    } catch (error) {
      submitting.current = false;
      // Anything else was toasted by the mutation.
      if (error instanceof ApiError && error.status === 409) {
        form.setError("slug", { message: error.message });
      }
    }
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Tambah organisasi"
        subtitle="Tiga langkah: nama, aplikasi, lalu orang pertama."
        back={{ href: "/orgs", label: "Organisasi" }}
        linkComponent={Link}
      />
      <SetupSteps current={1} />
      <Form {...form}>
        <form onSubmit={submit} className="space-y-4 rounded-xl border bg-card p-5 md:p-6">
          <FloatingInput
            control={form.control}
            name="name"
            label="Nama organisasi"
            autoComplete="off"
          />
          <div className="space-y-2">
            <FloatingInput
              control={form.control}
              name="slug"
              label="Kode organisasi"
              autoComplete="off"
            />
            <p className="text-xs text-muted-foreground">
              Dipakai aplikasi untuk mengenali organisasi ini. Huruf kecil, angka, dan tanda hubung.
            </p>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={!isValid || create.isPending || create.isSuccess}>
              Lanjut
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
