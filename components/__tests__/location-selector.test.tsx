// @vitest-environment jsdom
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { HeaderLocationSelector, LocationSelector } from "../location-selector";

const push = vi.hoisted(() => vi.fn());
const params = vi.hoisted(() => ({ value: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: push, prefetch: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(params.value),
}));

beforeEach(() => {
  push.mockClear();
  params.value = "";
});

describe("LocationSelector progressive enhancement", () => {
  it("renders a native, selected GET control in server HTML and no duplicate listbox", () => {
    const html = renderToStaticMarkup(
      <LocationSelector id="city" name="city" value="lagos" onChange={() => {}} />,
    );

    expect(html).toMatch(/<select[^>]*id="city"[^>]*name="city"/);
    expect(html).toMatch(/<option[^>]*value="lagos"[^>]*selected/);
    expect(html).not.toContain('aria-haspopup="listbox"');
    expect(html).not.toContain('role="listbox"');
  });

  it("replaces the native control with one accessible listbox after hydration", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <LocationSelector name="city" value="lagos" onChange={() => {}} />,
    );

    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    const trigger = screen.getByRole("button", { name: "Supported location" });
    expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(container.querySelector('input[type="hidden"][name="city"]')).toHaveValue("lagos");

    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox", { name: "Supported location" });
    expect(listbox.className).toContain("location-dropdown-in");
    expect(listbox.className).toContain("bg-navy-800");
    expect(listbox.className).not.toMatch(/bg-navy-800\/\d+/);
    expect(listbox.className).toContain("max-w-[calc(100vw-2rem)]");
    expect(listbox.className).toContain("left-0");
    expect(listbox.className).toContain("sm:right-0");
    expect(listbox).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "Lagos" }).id);
    expect(screen.getByRole("option", { name: "Lagos" })).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(listbox);
  });

  it("supports arrow, Home/End, Enter selection and focus restoration", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<LocationSelector value="" onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Supported location" });

    trigger.focus();
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(screen.getByRole("listbox"));

    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: "Lagos" })).toHaveAttribute("data-active", "true");

    await user.keyboard("{End}");
    expect(screen.getByRole("option", { name: "Ibadan" })).toHaveAttribute("data-active", "true");

    await user.keyboard("{Home}");
    expect(screen.getByRole("option", { name: "All Nigeria" })).toHaveAttribute("data-active", "true");

    await user.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("lagos");
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    expect(document.activeElement).toBe(trigger);
  });

  it("dismisses with Escape and outside clicks using the closing animation", async () => {
    const user = userEvent.setup();
    render(<LocationSelector value="" onChange={() => {}} />);
    const trigger = screen.getByRole("button", { name: "Supported location" });

    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.getByRole("listbox").className).toContain("location-dropdown-out");
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    expect(document.activeElement).toBe(trigger);

    await user.click(trigger);
    fireEvent.pointerDown(document.body);
    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
  });

  it("keeps a hidden form value in sync with pointer selection", async () => {
    function Harness() {
      const [value, setValue] = useState("");
      return <LocationSelector name="city" value={value} onChange={setValue} />;
    }

    const user = userEvent.setup();
    const { container } = render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Supported location" }));
    await user.click(screen.getByRole("option", { name: "Ibadan" }));

    expect(container.querySelector('input[type="hidden"][name="city"]')).toHaveValue("ibadan");
  });
});

describe("HeaderLocationSelector", () => {
  it("keeps its no-JS fallback inert so the hero remains the only native selector", () => {
    params.value = "?city=lagos";
    const html = renderToStaticMarkup(<HeaderLocationSelector />);

    expect(html).toContain("Lagos");
    expect(html).not.toContain("<select");
    expect(html).not.toContain('aria-haspopup="listbox"');
  });

  it("navigates immediately from the enhanced header selector", async () => {
    params.value = "?keyword=jazz&city=lagos";
    const user = userEvent.setup();
    render(<HeaderLocationSelector />);

    await user.click(screen.getByRole("button", { name: "Supported location" }));
    await user.click(screen.getByRole("option", { name: "Ibadan" }));

    expect(push).toHaveBeenCalledWith("/?keyword=jazz&city=ibadan");
  });
});
