"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * The theme bootstrap as an inline `<script>`, rendered only where it can run: in the server
 * HTML and while hydrating it (the server snapshot). A later client render of the root layout
 * (e.g. React recovering from a hydration mismatch an extension caused) renders nothing, so
 * React never warns "Encountered a script tag"; the theme class is already applied by then.
 */
export function ThemeInitScript({ code }: { code: string }) {
  const fromServer = useSyncExternalStore(
    subscribe,
    () => false,
    () => true
  );
  return fromServer ? <script dangerouslySetInnerHTML={{ __html: code }} /> : null;
}
