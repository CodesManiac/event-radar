// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ActiveFilterSummary } from "../active-filter-summary";
import { CategoryNavigation } from "../category-navigation";
import { DiscoverySearch } from "../discovery-search";
import { makeQuery } from "@/lib/events/__tests__/fixtures";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: push, prefetch: vi.fn(), refresh: vi.fn() }),
}));

beforeEach(() => {
  push.mockClear();
});

describe("DiscoverySearch", () => {
  it("keeps the feed working without JavaScript: plain GET form with hidden filters", () => {
    render(
      <DiscoverySearch
        query={makeQuery({
          city: "lagos",
          category: "music",
          startDate: "2026-12-01",
          endDate: "2026-12-31",
        })}
      />,
    );

    const form = screen.getByRole("search", { name: "Search events" });
    expect(form).toHaveAttribute("action", "/");
    expect(form).toHaveAttribute("method", "get");
    expect(screen.getByRole("searchbox", { name: "Search events" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Supported location" })).toHaveValue("lagos");

    const hidden = Array.from(form.querySelectorAll('input[type="hidden"]')).map((input) => [
      input.getAttribute("name"),
      input.getAttribute("value"),
    ]);
    expect(hidden).toEqual([
      ["category", "music"],
      ["startDate", "2026-12-01"],
      ["endDate", "2026-12-31"],
    ]);
  });

  it("offers only supported locations", () => {
    render(<DiscoverySearch query={makeQuery()} />);
    const select = screen.getByRole("combobox", { name: "Supported location" });
    expect(Array.from(select.querySelectorAll("option")).map((option) => option.textContent)).toEqual([
      "All Nigeria",
      "Lagos",
      "Ibadan",
    ]);
  });

  it("submits a trimmed keyword and selected location, preserving filters and resetting paging", async () => {
    const user = userEvent.setup();
    render(
      <DiscoverySearch
        query={makeQuery({ city: "lagos", category: "music", page: 3, keyword: "old" })}
      />,
    );

    const input = screen.getByRole("searchbox", { name: "Search events" });
    await user.clear(input);
    await user.type(input, "  afrobeat  ");
    await user.selectOptions(screen.getByRole("combobox", { name: "Supported location" }), "ibadan");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(push).toHaveBeenCalledWith("/?keyword=afrobeat&city=ibadan&category=music");
  });

  it("clears the keyword when submitting an empty search", async () => {
    const user = userEvent.setup();
    render(<DiscoverySearch query={makeQuery({ keyword: "old", city: "lagos" })} />);

    await user.clear(screen.getByRole("searchbox", { name: "Search events" }));
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(push).toHaveBeenCalledWith("/?city=lagos");
  });
});

describe("CategoryNavigation", () => {
  it("marks the active canonical category and composes hrefs without unsupported cities", () => {
    render(
      <CategoryNavigation
        query={makeQuery({ city: "ibadan", category: "music", keyword: "jazz" })}
      />,
    );

    expect(screen.getByRole("link", { name: "Music" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "Sports" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Sports" })).toHaveAttribute(
      "href",
      "/?keyword=jazz&city=ibadan&category=sports",
    );
    expect(screen.getByRole("link", { name: "All events" })).toHaveAttribute(
      "href",
      "/?keyword=jazz&city=ibadan",
    );
    expect(screen.queryByText("Port Harcourt")).not.toBeInTheDocument();
  });

  it("marks All events active when no category is selected", () => {
    render(<CategoryNavigation query={makeQuery()} />);
    expect(screen.getByRole("link", { name: "All events" })).toHaveAttribute("aria-current", "true");
  });
});

describe("ActiveFilterSummary", () => {
  it("lets each active filter be removed independently and clears everything", () => {
    render(
      <ActiveFilterSummary
        query={makeQuery({
          keyword: "jazz",
          city: "lagos",
          category: "music",
          startDate: "2026-12-01",
          endDate: "2026-12-31",
        })}
      />,
    );

    expect(screen.getByRole("link", { name: /Remove keyword filter/ })).toHaveAttribute(
      "href",
      "/?city=lagos&category=music&startDate=2026-12-01&endDate=2026-12-31",
    );
    expect(screen.getByRole("link", { name: /Remove city filter/ })).toHaveAttribute(
      "href",
      "/?keyword=jazz&category=music&startDate=2026-12-01&endDate=2026-12-31",
    );
    expect(screen.getByRole("link", { name: /Remove dates filter/ })).toHaveAttribute(
      "href",
      "/?keyword=jazz&city=lagos&category=music",
    );
    expect(screen.getByRole("link", { name: "Clear all" })).toHaveAttribute("href", "/");
  });

  it("renders nothing when there are no active filters", () => {
    const { container } = render(<ActiveFilterSummary query={makeQuery()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
