"use client";

import { usePermissions } from "@mono/auth/react";
import { Badge, Button, DataNotAvailable, InfoNote, Input, PageHeader } from "@mono/ui";
import { cn } from "@mono/utils";
import { ArrowUpRight, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { ADMIN_PERMISSIONS } from "@/lib/permissions/admin";

import { HANDBOOK_SECTIONS } from "../content/sections";
import { filterHandbook } from "../helpers/filter-handbook";
import { useActiveSection } from "../hooks/use-active-section";
import type { HandbookSection, HandbookTopic } from "../schema";

function Topic({ topic }: { topic: HandbookTopic }) {
  return (
    <div className="space-y-3">
      <h3 className="text-base font-semibold text-foreground">{topic.title}</h3>
      {topic.description ? (
        <p className="text-sm leading-relaxed text-muted-foreground">{topic.description}</p>
      ) : null}
      {topic.steps?.length ? (
        <ol className="space-y-2">
          {topic.steps.map((step, index) => (
            <li key={step} className="flex gap-3 text-sm leading-relaxed">
              <span
                aria-hidden
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
              >
                {index + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      ) : null}
      {topic.points?.length ? (
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed marker:text-muted-foreground">
          {topic.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      ) : null}
      {topic.note ? <InfoNote type="info" description={topic.note} /> : null}
    </div>
  );
}

function Section({ section, href }: { section: HandbookSection; href?: string }) {
  const Icon = section.icon;
  const titleId = `${section.id}-title`;
  return (
    <section
      id={section.id}
      aria-labelledby={titleId}
      className="scroll-mt-24 space-y-5 rounded-2xl border bg-card p-5 md:p-7"
    >
      <header className="space-y-3">
        <div className="flex flex-wrap items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="size-5" />
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <h2 id={titleId} className="text-lg font-bold tracking-tight md:text-xl">
              {section.title}
            </h2>
            {section.access ? <Badge variant="outline">{section.access}</Badge> : null}
          </div>
          {href ? (
            <Button asChild variant="outline" size="sm" className="min-h-10 max-md:w-full">
              <Link href={href}>
                Buka halaman
                <ArrowUpRight />
              </Link>
            </Button>
          ) : null}
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
          {section.intro}
        </p>
      </header>
      <div className="space-y-6 border-t pt-5">
        {section.topics.map((topic) => (
          <Topic key={topic.title} topic={topic} />
        ))}
      </div>
    </section>
  );
}

function TableOfContents({
  sections,
  active,
  className,
  variant,
}: {
  sections: HandbookSection[];
  active?: string;
  className?: string;
  variant: "list" | "chips";
}) {
  const chips = variant === "chips";
  return (
    <nav aria-label={chips ? "Daftar isi (ringkas)" : "Daftar isi"} className={className}>
      {chips ? null : (
        <p className="mb-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Daftar isi
        </p>
      )}
      <ul className={cn(chips ? "flex gap-2" : "space-y-1")}>
        {sections.map((section) => {
          const current = section.id === active;
          return (
            <li key={section.id} className={cn(chips && "shrink-0")}>
              <a
                href={`#${section.id}`}
                aria-current={current ? "location" : undefined}
                className={cn(
                  "block text-sm transition-colors",
                  chips
                    ? "rounded-full border px-3 py-2"
                    : "rounded-lg border-l-2 border-transparent px-3 py-2 text-muted-foreground hover:text-foreground",
                  current &&
                    (chips
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-primary bg-primary/5 font-medium text-foreground")
                )}
              >
                {section.title}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * The in-app user handbook: one page of sections (one per menu), a sticky
 * table of contents on desktop, chips on mobile and a client-side search.
 */
export function HandbookPage({
  sections = HANDBOOK_SECTIONS,
  subtitle,
  searchHint = "Cari panduan",
}: {
  sections?: HandbookSection[];
  subtitle?: string;
  /** Search placeholder, e.g. with an example query for this app. */
  searchHint?: string;
}) {
  const [query, setQuery] = useState("");
  const { canAccessRoute, has } = usePermissions();
  const isPlatformAdmin = has(ADMIN_PERMISSIONS.platformAll);
  const pageOf = ({ href, platformHref }: HandbookSection) => {
    const page = isPlatformAdmin ? (platformHref ?? href) : href;
    return page && canAccessRoute(page) ? page : undefined;
  };
  const visible = useMemo(() => filterHandbook(sections, query), [sections, query]);
  const active = useActiveSection(visible.map((section) => section.id));

  return (
    <div className="space-y-6">
      <PageHeader title="Handbook" subtitle={subtitle} />
      <div className="relative max-w-xl">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={searchHint}
          aria-label="Cari panduan"
          className="h-11 pl-9"
        />
      </div>

      {visible.length === 0 ? (
        <DataNotAvailable
          icon={<Search className="size-6" />}
          title="Panduan tidak ditemukan"
          description="Coba kata lain, atau kosongkan pencarian untuk melihat semua panduan."
        />
      ) : (
        <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
          <TableOfContents
            sections={visible}
            active={active}
            variant="list"
            className="hidden lg:sticky lg:top-6 lg:block lg:self-start"
          />
          <div className="min-w-0 space-y-6">
            <TableOfContents
              sections={visible}
              active={active}
              variant="chips"
              className="-mx-4 overflow-x-auto px-4 pb-1 md:-mx-8 md:px-8 lg:hidden"
            />
            <div className="max-w-3xl space-y-6">
              {visible.map((section) => (
                <Section key={section.id} section={section} href={pageOf(section)} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
