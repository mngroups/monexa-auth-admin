"use client";

import { useIsMobile } from "@mono/hooks";
import { useModalParam } from "@mono/hooks/next";
import type { TableColumn } from "@mono/ui";
import {
  Badge,
  CardSummary,
  DataTable,
  ListSearchInput,
  MobileCardList,
  MobileDataCard,
  PageHeader,
  StatusLabel,
  TableSkeleton,
} from "@mono/ui";
import { getErrorMessage } from "@mono/utils";
import { UserPlus } from "lucide-react";
import { useEffect, useState } from "react";

import { ConfirmActionModal } from "@/features/admin-shared/components/confirm-action-modal";
import { OneTimeSecretModal } from "@/features/admin-shared/components/one-time-secret-modal";
import { useCurrentUserId } from "@/features/admin-shared/hooks/use-current-user";

import {
  useCreateUser,
  useResetUserPassword,
  useSetPlatformAdmin,
  useSetUserActive,
  useUsers,
} from "../hooks/use-users";
import type { User } from "../schema";
import { CreateUserModal } from "./create-user-modal";
import { UserDetailModal } from "./user-detail-modal";
import { type UserAction, UserRowActions, userLabel } from "./user-row-actions";

const PAGE_SIZE = 10;
const MODAL_MODES = ["create", "detail"] as const;

type Secret = { title: string; label: string; value: string; note?: string };
type Confirm = {
  kind: "deactivate" | "grant-admin" | "revoke-admin" | "reset-password";
  user: User;
};

const CONFIRM_COPY = {
  deactivate: {
    title: "Nonaktifkan akun?",
    confirmLabel: "Nonaktifkan",
    destructive: true,
    describe: (name: string) => `Nonaktifkan ${name}? Ia tidak bisa masuk sampai diaktifkan lagi.`,
  },
  "grant-admin": {
    title: "Jadikan admin platform?",
    confirmLabel: "Jadikan admin",
    destructive: false,
    describe: (name: string) =>
      `${name} akan mendapat akses penuh ke seluruh platform, termasuk semua organisasi.`,
  },
  "reset-password": {
    title: "Reset password?",
    confirmLabel: "Reset",
    destructive: true,
    describe: (name: string) => `Reset password ${name}? Password lama tidak berlaku lagi.`,
  },
  "revoke-admin": {
    title: "Cabut admin platform?",
    confirmLabel: "Cabut",
    destructive: true,
    describe: (name: string) => `${name} akan kehilangan akses admin platform.`,
  },
} as const;

const dateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" });
const formatDate = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "-" : dateFormat.format(date);
};

const SHOWN_ORGS = 2;

/** Up to two names, then how many more. Older APIs send none. */
function OrgsCell({ user }: { user: User }) {
  if (!user.orgs) return <span className="text-muted-foreground">-</span>;
  if (user.orgs.length === 0) {
    return <span className="text-muted-foreground">Belum tergabung</span>;
  }
  const names = user.orgs.slice(0, SHOWN_ORGS).map((org) => org.name);
  const more = user.orgs.length - names.length;
  return <span>{more > 0 ? `${names.join(", ")} +${more}` : names.join(", ")}</span>;
}

function RoleCell({ user }: { user: User }) {
  if (!user.isPlatformAdmin) return <span className="text-muted-foreground">-</span>;
  return <Badge variant="secondary">Admin platform</Badge>;
}

function StatusCell({ user }: { user: User }) {
  return (
    <StatusLabel tone={user.isActive ? "success" : "default"}>
      {user.isActive ? "Aktif" : "Nonaktif"}
    </StatusLabel>
  );
}

function NameCell({ user, isSelf }: { user: User; isSelf: boolean }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2 font-medium">
        <span className="truncate">{userLabel(user)}</span>
        {isSelf && <Badge variant="info">Anda</Badge>}
      </div>
      <div className="truncate text-xs text-muted-foreground">{user.email}</div>
    </div>
  );
}

export function UsersPage() {
  const isMobile = useIsMobile();
  const currentUserId = useCurrentUserId();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");

  // The create form lives in the URL (?modal=create); the confirmation and
  // the one-time secret stay in component state.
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

  const users = useUsers({ page, pageSize: PAGE_SIZE, ...(q ? { q } : {}) });
  const items = users.data?.items ?? [];

  const detail =
    modal?.mode === "detail" ? (items.find((u) => u.id === modal.target) ?? null) : null;
  // A detail link to an account that is not on the loaded page drops its params.
  const listSettled = users.isSuccess && !users.isPlaceholderData;
  useEffect(() => {
    if (modal?.mode === "detail" && listSettled && detail === null) closeModal();
  }, [modal?.mode, listSettled, detail, closeModal]);

  const create = useCreateUser((value) =>
    setSecret({
      title: "Password sementara",
      label: "Password sementara",
      value,
      note: "Akun ini belum tergabung di organisasi mana pun. Tambahkan dari halaman organisasinya.",
    })
  );
  const reset = useResetUserPassword((value) =>
    setSecret({ title: "Password baru", label: "Password sementara", value })
  );
  const setActive = useSetUserActive();
  const setAdmin = useSetPlatformAdmin();

  function onAction(action: UserAction, user: User) {
    if (action === "detail") openModal("detail", user.id);
    else if (action === "activate") setActive.mutate({ id: user.id, active: true });
    else setConfirm({ kind: action, user });
  }

  function confirmAction() {
    if (!confirm) return;
    const { kind, user } = confirm;
    const done = { onSuccess: () => setConfirm(null) };
    if (kind === "deactivate") setActive.mutate({ id: user.id, active: false }, done);
    else if (kind === "reset-password") reset.mutate(user.id, done);
    else setAdmin.mutate({ id: user.id, on: kind === "grant-admin" }, done);
  }

  const total = users.data?.total ?? 0;
  const confirmPending = setActive.isPending || setAdmin.isPending || reset.isPending;
  const copy = confirm ? CONFIRM_COPY[confirm.kind] : null;

  const columns: TableColumn<User>[] = [
    {
      id: "name",
      header: "Nama / email",
      cell: (u) => <NameCell user={u} isSelf={u.id === currentUserId} />,
    },
    { id: "orgs", header: "Organisasi", cell: (u) => <OrgsCell user={u} /> },
    { id: "role", header: "Peran platform", cell: (u) => <RoleCell user={u} /> },
    { id: "status", header: "Status", cell: (u) => <StatusCell user={u} /> },
    { id: "createdAt", header: "Dibuat", cell: (u) => formatDate(u.createdAt) },
    {
      id: "actions",
      header: "Aksi",
      width: 190,
      horizontalAlign: "right",
      cell: (u) => <UserRowActions user={u} onAction={onAction} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Semua akun"
        subtitle="Semua akun di Monexa, lintas organisasi. Untuk memberi akses, buka organisasinya."
        actions={[
          {
            label: "Tambah akun",
            variant: "primary",
            icon: <UserPlus className="size-4" />,
            onClick: () => openModal("create"),
          },
        ]}
      />
      <div className="max-w-sm">
        <ListSearchInput value={search} onChange={setSearch} label="Cari akun" />
      </div>

      {users.isError && (
        <p role="alert" className="text-sm text-destructive">
          {getErrorMessage(users.error)}
        </p>
      )}

      {users.isLoading ? (
        <div data-testid="users-skeleton">
          {isMobile ? (
            <MobileCardList items={[]} isLoading keyOf={() => ""} renderCard={() => null} />
          ) : (
            <TableSkeleton rows={5} />
          )}
        </div>
      ) : items.length === 0 && !users.isError ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Belum ada akun.</p>
      ) : isMobile ? (
        <MobileCardList
          items={items}
          keyOf={(u) => u.id}
          pagination={{ total, page, pageSize: PAGE_SIZE, onChange: setPage }}
          renderCard={(u) => (
            <MobileDataCard
              header={
                <CardSummary
                  title={userLabel(u)}
                  subtitle={u.email}
                  badge={u.id === currentUserId ? <Badge variant="info">Anda</Badge> : undefined}
                />
              }
              collapsible
              rows={[
                { label: "Organisasi", value: <OrgsCell user={u} /> },
                { label: "Peran platform", value: <RoleCell user={u} /> },
                { label: "Status", value: <StatusCell user={u} /> },
                { label: "Dibuat", value: formatDate(u.createdAt) },
              ]}
              footer={<UserRowActions user={u} onAction={onAction} />}
            />
          )}
        />
      ) : (
        <DataTable
          columns={columns}
          data={items}
          freezeRightColCount={1}
          getRowId={(u) => u.id}
          pagination={{
            total,
            current: page,
            pageSize: PAGE_SIZE,
            onChange: (next) => setPage(next),
          }}
        />
      )}

      <CreateUserModal
        open={modal?.mode === "create"}
        pending={create.isPending}
        onClose={() => closeModal()}
        onSubmit={(values) => create.mutate(values, { onSuccess: () => closeModal() })}
      />
      <UserDetailModal user={detail} onClose={() => closeModal()} />
      <ConfirmActionModal
        open={confirm !== null}
        title={copy?.title ?? ""}
        description={confirm && copy ? copy.describe(userLabel(confirm.user)) : ""}
        confirmLabel={copy?.confirmLabel ?? ""}
        destructive={copy?.destructive ?? false}
        pending={confirmPending}
        onConfirm={confirmAction}
        onClose={() => setConfirm(null)}
      />
      <OneTimeSecretModal
        open={secret !== null}
        title={secret?.title ?? ""}
        label={secret?.label ?? ""}
        secret={secret?.value ?? ""}
        note={secret?.note}
        onClose={() => setSecret(null)}
      />
    </div>
  );
}
