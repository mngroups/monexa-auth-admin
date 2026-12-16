"use client";

import { DynamicModal } from "@mono/ui";
import { useEffect, useState } from "react";

import { type AddPersonOptions, useAddPerson } from "../hooks/use-add-person";
import { AddPersonFields } from "./add-person-form";

type AddPersonModalProps = AddPersonOptions & {
  open: boolean;
  onClose: () => void;
  appsHref?: string;
};

function AddPersonDialog({ open, onClose, appsHref, ...options }: AddPersonModalProps) {
  const person = useAddPerson(options);
  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title="Tambah orang"
      confirmLabel={person.primary?.label}
      cancelLabel={person.primary ? "Batal" : "Tutup"}
      onConfirm={person.primary ? person.submit : undefined}
      onCancel={() => {}}
      loading={person.primary?.pending ?? false}
    >
      <AddPersonFields person={person} appsHref={appsHref} />
    </DynamicModal>
  );
}

/** Starts empty on every opening; keeps its content while the closing animation runs. */
export function AddPersonModal(props: AddPersonModalProps) {
  const [opening, setOpening] = useState(0);
  useEffect(() => {
    if (props.open) setOpening((n) => n + 1);
  }, [props.open]);
  return <AddPersonDialog key={opening} {...props} />;
}
