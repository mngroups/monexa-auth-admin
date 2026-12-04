import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useActiveSection } from "../use-active-section";

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;

const original = globalThis.IntersectionObserver;

function setObserver(value: unknown) {
  (globalThis as { IntersectionObserver: unknown }).IntersectionObserver = value;
}

afterEach(() => {
  setObserver(original);
  document.body.innerHTML = "";
});

describe("useActiveSection", () => {
  it("falls back to the first id without IntersectionObserver", () => {
    setObserver(undefined);
    const { result } = renderHook(() => useActiveSection(["a", "b"]));
    expect(result.current).toBe("a");
  });

  it("follows the first section crossing the reading band", () => {
    let callback: Callback = () => {};
    const observe = vi.fn();
    const disconnect = vi.fn();
    setObserver(
      vi.fn(function (this: unknown, cb: Callback) {
        callback = cb;
        return { observe, disconnect };
      })
    );
    for (const id of ["a", "b"]) {
      const element = document.createElement("section");
      element.id = id;
      document.body.append(element);
    }
    const a = document.getElementById("a") as HTMLElement;
    const b = document.getElementById("b") as HTMLElement;

    const { result, unmount, rerender } = renderHook(({ ids }) => useActiveSection(ids), {
      initialProps: { ids: ["a", "b", "missing"] },
    });
    expect(observe).toHaveBeenCalledTimes(2);

    act(() => callback([{ target: b, isIntersecting: true }]));
    expect(result.current).toBe("b");
    act(() => callback([{ target: a, isIntersecting: true }]));
    expect(result.current).toBe("a");
    act(() => callback([{ target: a, isIntersecting: false }]));
    expect(result.current).toBe("b");
    act(() => callback([{ target: b, isIntersecting: false }]));
    expect(result.current).toBe("b");

    rerender({ ids: [] });
    expect(result.current).toBeUndefined();
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });
});
