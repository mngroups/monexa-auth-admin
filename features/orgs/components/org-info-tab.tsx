"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, FloatingInput, Form, InfoNote } from "@mono/ui";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { useSetOrgActive, useUpdateOrg } from "../hooks/use-orgs";
import {
  type OrgFormValues,
  type OrgListItem,
  type OrgUpdateValues,
  orgFormSchema,
} from "../schema";
import { DeactivateOrgModal } from "./deactivate-org-modal";

const CARD = "rounded-xl border bg-card p-5 md:p-6";

export function OrgInfoTab({ org }: { org: OrgListItem }) {
  const update = useUpdateOrg();
  const setActive = useSetOrgActive();
  const [deactivating, setDeactivating] = useState(false);
  const form = useForm<OrgFormValues>({
    resolver: zodResolver(orgFormSchema),
    mode: "onChange",
    defaultValues: { name: org.name, slug: org.slug },
  });
  const { isValid, isDirty } = form.formState;
  const codeChanged = form.watch("slug") !== org.slug;

  useEffect(() => {
    form.reset({ name: org.name, slug: org.slug });
  }, [org.name, org.slug, form]);

  // PATCH only what changed.
  const submit = form.handleSubmit((v) => {
    const changed: OrgUpdateValues = {};
    if (v.name !== org.name) changed.name = v.name;
    if (v.slug !== org.slug) changed.slug = v.slug;
    update.mutate({ id: org.id, values: changed });
  });

  return (
    <div className="max-w-2xl space-y-4">
      <Form {...form}>
        <form onSubmit={submit} className={`${CARD} space-y-4`}>
          <FloatingInput control={form.control} name="name" label="Nama" />
          <FloatingInput control={form.control} name="slug" label="Kode organisasi" />
          {codeChanged && (
            <InfoNote
              type="warning"
              description="Aplikasi yang memakai kode lama perlu diperbarui."
            />
          )}
          <p className="text-sm text-muted-foreground">
            Agar halaman login aplikasi langsung memakai tampilan organisasi ini, pasang di
            aplikasinya:{" "}
            <code className="inline-block break-all text-foreground">{`AUTH_ORG_HINT=${org.slug}`}</code>
          </p>
          <div className="flex justify-end">
            <Button type="submit" disabled={!(isValid && isDirty) || update.isPending}>
              Simpan
            </Button>
          </div>
        </form>
      </Form>
      <section
        aria-label="Status organisasi"
        className={`${CARD} flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`}
      >
        <p className="text-sm text-muted-foreground">
          {org.isActive
            ? "Bila dinonaktifkan, anggotanya tidak bisa masuk. Datanya tetap ada."
            : "Aktifkan lagi supaya anggotanya bisa masuk."}
        </p>
        {org.isActive ? (
          <Button
            type="button"
            variant="outline"
            className="shrink-0"
            onClick={() => setDeactivating(true)}
          >
            Nonaktifkan organisasi
          </Button>
        ) : (
          <Button
            type="button"
            className="shrink-0"
            disabled={setActive.isPending}
            onClick={() => setActive.mutate({ id: org.id, active: true })}
          >
            Aktifkan organisasi
          </Button>
        )}
      </section>
      <DeactivateOrgModal org={deactivating ? org : null} onClose={() => setDeactivating(false)} />
    </div>
  );
}
