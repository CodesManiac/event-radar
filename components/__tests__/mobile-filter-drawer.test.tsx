// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeQuery } from "@/lib/events/__tests__/fixtures";
import { MobileFilterDrawer } from "../mobile-filter-drawer";

const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  params: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: navigation.push, replace: navigation.push, prefetch: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => navigation.params,
}));

beforeAll(() => {
  // jsdom does not implement the native modal methods; mirror just enough of
  // their observable behaviour for these component regressions.
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    },
  });
});

describe("MobileFilterDrawer", () => {
  it("never applies a display utility to the closed native dialog", () => {
    const { container } = render(<MobileFilterDrawer query={makeQuery()} />);
    const dialog = container.querySelector("dialog");

    expect(dialog).not.toBeNull();
    expect(dialog).not.toHaveAttribute("open");
    expect(dialog!.className.split(/\s+/)).not.toContain("flex");
    expect(dialog!.className.split(/\s+/)).toContain("open:flex");
  });

  it("marks the JS-only trigger so noscript styles can hide it", () => {
    const { container } = render(<MobileFilterDrawer query={makeQuery()} />);
    expect(container.querySelector(".js-filter-control")).not.toBeNull();
    expect(container.querySelector("noscript")?.innerHTML).toContain(
      "js-filter-control{display:none!important}",
    );
  });

  it("opens with the trigger, closes with Done and restores focus", async () => {
    const user = userEvent.setup();
    const { container } = render(<MobileFilterDrawer query={makeQuery()} />);
    const dialog = container.querySelector("dialog")!;
    const trigger = screen.getByRole("button", { name: /Filters/ });

    await user.click(trigger);
    expect(dialog).toHaveAttribute("open");

    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(dialog).not.toHaveAttribute("open");
    expect(document.activeElement).toBe(trigger);
  });

  it("closes a stale dialog when URL-driven navigation changes the query", async () => {
    const user = userEvent.setup();
    navigation.params = new URLSearchParams();
    const { container, rerender } = render(<MobileFilterDrawer query={makeQuery()} />);
    const dialog = container.querySelector("dialog")!;

    await user.click(screen.getByRole("button", { name: /Filters/ }));
    expect(dialog).toHaveAttribute("open");

    navigation.params = new URLSearchParams("city=lagos");
    await act(async () => {
      rerender(<MobileFilterDrawer query={makeQuery({ city: "lagos" })} />);
    });

    expect(dialog).not.toHaveAttribute("open");
  });
});
