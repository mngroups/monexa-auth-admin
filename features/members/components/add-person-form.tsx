"use client";

import { Button, FloatingInput, Form, InfoNote, PlainButton } from "@mono/ui";

import { type AddPerson, type AddPersonOptions, useAddPerson } from "../hooks/use-add-person";
import { AccessSection } from "./access-section";

const STATUS_NOTE = {
  existing: "Orang ini sudah punya akun Monexa. Password-nya tidak berubah.",
  member: "Sudah menjadi anggota organisasi ini.",
  self: "Ini akun Anda. Akses Anda harus diatur oleh admin lain.",
} as const;

/** The fields alone, for a modal that puts the button in its own footer. */
export function AddPersonFields({ person, appsHref }: { person: AddPerson; appsHref?: string }) {
  const { form, status } = person;
  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          // Enter must not save twice while the first request is on its way.
          if (!person.primary?.pending) person.submit();
        }}
        className="space-y-4"
      >
        <FloatingInput
          control={form.control}
          name="email"
          label="Email"
          type="email"
          autoComplete="off"
        />
        {status !== null && status !== "new" && (
          <InfoNote type="info" description={STATUS_NOTE[status]} />
        )}
        {status === "new" && (
          <>
            <p className="text-sm text-muted-foreground">
              Email ini belum punya akun. Akun baru dibuat dengan password sementara yang
              ditampilkan sekali.
            </p>
            <FloatingInput control={form.control} name="name" label="Nama" autoComplete="off" />
            <FloatingInput
              control={form.control}
              name="username"
              label="Username (opsional)"
              autoComplete="off"
            />
          </>
        )}
        {person.canChooseAccess && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Akses</h3>
            <AccessSection
              scope={person.scope}
              value={person.roleIds}
              onChange={person.setRoleIds}
              appsHref={appsHref}
            />
            {person.roleIds.length === 0 && (
              <InfoNote
                type="warning"
                description="Orang ini belum bisa melakukan apa pun sampai diberi akses."
              />
            )}
          </section>
        )}
        {/* Lets Enter submit from any field; the visible button may sit outside the form. */}
        <PlainButton type="submit" hidden aria-hidden tabIndex={-1} />
      </form>
    </Form>
  );
}

/** The form with its own button, for use inside a page. */
export function AddPersonForm({ appsHref, ...options }: AddPersonOptions & { appsHref?: string }) {
  const person = useAddPerson(options);
  return (
    <div className="space-y-4">
      <AddPersonFields person={person} appsHref={appsHref} />
      {person.primary && (
        <div className="flex justify-end">
          <Button type="button" onClick={person.submit} disabled={person.primary.pending}>
            {person.primary.label}
          </Button>
        </div>
      )}
    </div>
  );
}
