"use client";

import { useIsMobile } from "@mono/hooks";
import { useModalParam } from "@mono/hooks/next";
import type { TableColumn } from "@mono/ui";
import {
  Badge,
  Button,
  CardSummary,
  DataTable,
  ListSearchInput,
  MobileCardList,
  MobileDataCard,
  TableSkeleton,
} from "@mono/ui";
import { getErrorMessage } from "@mono/utils";
import { UserPlus } from "lucide-react";
import { useEffect, useState } from "react";

import { ConfirmActionModal } from "@/features/admin-shared/components/confirm-action-modal";
import { OneTimeSecretModal } from "@/features/admin-shared/components/one-time-secret-modal";
import { useCurrentUserId } from "@/features/admin-shared/hooks/use-current-user";

import {
  useMembers,
  useRemoveMember,
  useResetMemberPassword,
  useSetMemberActive,
  useSetMemberRoles,
} from "../hooks/use-members";
import type { Member } from "../schema";
import type { MemberScope } from "../scope";
import { AddPersonModal } from "./add-person-modal";
import { MemberAccess, MemberName, MemberStatus, memberLabel } from "./member-cells";
import { type MemberAction, MemberRowActions } from "./member-row-actions";
import { PersonModal } from "./person-modal";

const PAGE_SIZE = 10;
const MODAL_MODES = ["add", "person"] as const;

type Secret = { title: string; label: string; value: string };
type Confirm = { kind: "remove" | "deactivate" | "reset-password"; member: Member };

const CONFIRM_COPY = {
  remove: {
    title: "Keluarkan anggota",
    confirmLabel: "Keluarkan",
    describe: (name: string) =>
      `Keluarkan ${name} dari organisasi ini? Semua aksesnya di sini hilang; akunnya tetap ada.`,
  },
  deactivate: {
    title: "Nonaktifkan anggota",
    confirmLabel: "Nonaktifkan",
    describe: (name: string) => `Nonaktifkan ${name}? Ia tidak bisa masuk sampai diaktifkan lagi.`,
  },
  "reset-password": {
    title: "Reset password",
    confirmLabel: "Reset",
    describe: (name: string) => `Reset password ${name}? Password lama tidak berlaku lagi.`,
  },
} as const;

/**
 * One organization's members: search, list and every member action. Used on
 * `/members` for the organization signed in to and on `/orgs/[id]` for any.
 */
export function MembersPanel({ scope, appsHref }: { scope: MemberScope; appsHref?: string }) {
  const isMobile = useIsMobile();
  const currentUserId = useCurrentUserId();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");

  // Form modals live in the URL (?modal=add|person&target=<userId>);
  // the confirmation and the one-time secret stay in component state.
  const { modal, openModal, closeModal } = useModalParam(MODAL_MODES);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  // One-time secret: component state only, dropped on close.
  const [secret, setSecret] = useState<Secret | null>(null);

  // Debounce the search so typing doesn't fire one request per key.
  useEffect(() => {
    const next = search.trim();
    // Only a changed search resets the page: on mount (or a whitespace-only edit) this
    // would otherwise undo a page picked within the debounce window.
    if (next === q) return;
    const timer = setTimeout(() => {
      setQ(next);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, q]);

  const members = useMembers(scope, { page, pageSize: PAGE_SIZE, ...(q ? { q } : {}) });
  const items = members.data?.items ?? [];
  // The person deep link never resolves to the signed-in user (self-protection),
  // nor while the current user is unknown (fail closed).
  const personTarget = modal?.mode === "person" ? modal.target : null;
  const person =
    personTarget && currentUserId !== null && personTarget !== currentUserId
      ? (items.find((m) => m.userId === personTarget) ?? null)
      : null;

  // A person link that cannot resolve (not on the loaded page, own id, no target)
  // drops its params instead of leaving a dangling ?modal=.
  const listSettled = members.isSuccess && !members.isPlaceholderData;
  useEffect(() => {
    if (modal?.mode === "person" && listSettled && person === null) closeModal();
  }, [modal?.mode, listSettled, person, closeModal]);

  const reset = useResetMemberPassword(scope, (value) =>
    setSecret({ title: "Password baru", label: "Password sementara", value })
  );
  const remove = useRemoveMember(scope);
  const setActive = useSetMemberActive(scope);
  const setRoles = useSetMemberRoles(scope);

  function showOnly(email: string) {
    setSearch(email);
    setQ(email);
    setPage(1);
  }

  function onAction(action: MemberAction, member: Member) {
    if (action === "person") openModal("person", member.userId);
    else if (action === "activate") setActive.mutate({ userId: member.userId, active: true });
    else setConfirm({ kind: action, member });
  }

  function confirmAction() {
    if (!confirm) return;
    const { kind, member } = confirm;
    const done = { onSuccess: () => setConfirm(null) };
    if (kind === "remove") remove.mutate(member.userId, done);
    else if (kind === "reset-password") reset.mutate(member.userId, done);
    else setActive.mutate({ userId: member.userId, active: false }, done);
  }

  const total = members.data?.total ?? 0;
  const loading = members.isLoading;
  const copy = confirm ? CONFIRM_COPY[confirm.kind] : null;
  const confirmPending = remove.isPending || setActive.isPending || reset.isPending;

  const columns: TableColumn<Member>[] = [
    {
      id: "name",
      header: "Nama / email",
      cell: (m) => <MemberName member={m} isSelf={m.userId === currentUserId} />,
    },
    { id: "roles", header: "Akses", cell: (m) => <MemberAccess member={m} /> },
    { id: "status", header: "Status", cell: (m) => <MemberStatus member={m} /> },
    {
      id: "actions",
      header: "Aksi",
      width: 190,
      horizontalAlign: "right",
      cell: (m) => <MemberRowActions member={m} onAction={onAction} />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-sm">
          <ListSearchInput value={search} onChange={setSearch} label="Cari anggota" />
        </div>
        <Button type="button" onClick={() => openModal("add")}>
          <UserPlus className="size-4" />
          Tambah orang
        </Button>
      </div>

      {members.isError && (
        <p role="alert" className="text-sm text-destructive">
          {getErrorMessage(members.error)}
        </p>
      )}

      {loading ? (
        <div data-testid="members-skeleton">
          {isMobile ? (
            <MobileCardList items={[]} isLoading keyOf={() => ""} renderCard={() => null} />
          ) : (
            <TableSkeleton rows={5} />
          )}
        </div>
      ) : isMobile ? (
        <MobileCardList
          items={items}
          keyOf={(m) => m.userId}
          pagination={{ total, page, pageSize: PAGE_SIZE, onChange: setPage }}
          renderCard={(m) => (
            <MobileDataCard
              header={
                <CardSummary
                  title={memberLabel(m)}
                  subtitle={m.email}
                  badge={
                    m.userId === currentUserId ? <Badge variant="info">Anda</Badge> : undefined
                  }
                />
              }
              collapsible
              rows={[
                { label: "Akses", value: <MemberAccess member={m} /> },
                { label: "Status", value: <MemberStatus member={m} /> },
              ]}
              footer={<MemberRowActions member={m} onAction={onAction} />}
            />
          )}
        />
      ) : (
        <DataTable
          columns={columns}
          data={items}
          freezeRightColCount={1}
          getRowId={(m) => m.userId}
          pagination={{
            total,
            current: page,
            pageSize: PAGE_SIZE,
            onChange: (next) => setPage(next),
          }}
        />
      )}

      <AddPersonModal
        scope={scope}
        appsHref={appsHref}
        open={modal?.mode === "add"}
        onClose={() => closeModal()}
        onDone={() => closeModal()}
        onSecret={(value) =>
          setSecret({ title: "Password sementara", label: "Password sementara", value })
        }
        onShowMember={(email) => {
          closeModal();
          showOnly(email);
        }}
      />
      <PersonModal
        scope={scope}
        appsHref={appsHref}
        member={person}
        pending={setRoles.isPending}
        onClose={() => closeModal()}
        onSave={(member, roleIds) =>
          setRoles.mutate({ userId: member.userId, roleIds }, { onSuccess: () => closeModal() })
        }
      />
      <ConfirmActionModal
        open={confirm !== null}
        title={copy?.title ?? ""}
        description={confirm && copy ? copy.describe(memberLabel(confirm.member)) : ""}
        confirmLabel={copy?.confirmLabel ?? ""}
        destructive
        pending={confirmPending}
        onConfirm={confirmAction}
        onClose={() => setConfirm(null)}
      />
      <OneTimeSecretModal
        open={secret !== null}
        title={secret?.title ?? ""}
        label={secret?.label ?? ""}
        secret={secret?.value ?? ""}
        onClose={() => setSecret(null)}
      />
    </div>
  );
}
