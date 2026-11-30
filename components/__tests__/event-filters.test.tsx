// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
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
    // Server output is the no-JS experience: the native select is functional
    // there, while hydration replaces it with exactly one custom control.
    const html = renderToStaticMarkup(
      <DiscoverySearch
        query={makeQuery({
          city: "lagos",
          category: "music",
          startDate: "2026-12-01",
          endDate: "2026-12-31",
        })}
      />,
    );

    expect(html).toContain('action="/"');
    expect(html).toContain('method="get"');
    expect(html).toContain('name="keyword"');
    expect(html).toMatch(/<select[^>]*name="city"/);
    expect(html).toMatch(/<option[^>]*value="lagos"[^>]*selected/);
    expect(html).toContain('name="category" value="music"');
    expect(html).toContain('name="startDate" value="2026-12-01"');
    expect(html).toContain('name="endDate" value="2026-12-31"');
    expect(html).not.toContain('aria-haspopup="listbox"');
  });

  it("offers only supported locations in the enhanced listbox", async () => {
    const user = userEvent.setup();
    render(<DiscoverySearch query={makeQuery()} />);

    await user.click(screen.getByRole("button", { name: "Supported location" }));
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "All Nigeria",
      "Lagos",
      "Ibadan",
    ]);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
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
    await user.click(screen.getByRole("button", { name: "Supported location" }));
    await user.click(screen.getByRole("option", { name: "Ibadan" }));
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
