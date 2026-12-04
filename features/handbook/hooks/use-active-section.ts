"use client";

import { useEffect, useState } from "react";

/**
 * The id of the section currently at the top of the reading area, for the
 * table of contents. Falls back to the first id where IntersectionObserver is
 * missing (tests, very old browsers).
 */
export function useActiveSection(ids: string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  const key = ids.join("|");

  useEffect(() => {
    const sectionIds = key ? key.split("|") : [];
    setActive((current) => (current && sectionIds.includes(current) ? current : sectionIds[0]));
    if (typeof IntersectionObserver === "undefined" || sectionIds.length === 0) return;

    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const first = sectionIds.find((id) => visible.has(id));
        if (first) setActive(first);
      },
      // A band near the top of the viewport: the section crossing it is "current".
      { rootMargin: "-15% 0px -70% 0px" }
    );
    for (const id of sectionIds) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [key]);

  return active;
}
