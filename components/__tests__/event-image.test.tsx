// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { EventImage } from "../event-image";

const FALLBACK = 'svg[viewBox="0 0 120 116"]';
const DIRECT_URL = "https://eventvibb.com/wp-content/uploads/summit.webp";
const OPTIMIZED_URL = "https://img.evbuc.com/abc.jpg";

function artwork(container: HTMLElement) {
  return container.querySelector(FALLBACK);
}

describe("EventImage fallbacks", () => {
  it("keeps category artwork visible until a direct image loads", () => {
    const { container } = render(<EventImage url={DIRECT_URL} category="business" />);

    const img = container.querySelector("img");
    expect(img).toHaveAttribute("src", DIRECT_URL);
    expect(img).toHaveClass("opacity-0");
    expect(artwork(container)).toBeInTheDocument();

    fireEvent.load(img!);
    expect(artwork(container)).not.toBeInTheDocument();
    expect(container.querySelector("img")).toHaveClass("opacity-100");
  });

  it("swaps to category artwork when a runtime image error occurs", () => {
    const { container } = render(<EventImage url={DIRECT_URL} category="music" />);
    const img = container.querySelector("img")!;

    fireEvent.load(img);
    expect(artwork(container)).not.toBeInTheDocument();

    fireEvent.error(img);
    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(artwork(container)).toBeInTheDocument();
  });

  it("swaps to category artwork when optimized image retrieval fails", () => {
    const { container } = render(<EventImage url={OPTIMIZED_URL} category="technology" />);
    const img = container.querySelector("img")!;

    expect(img.getAttribute("src")).toContain("/_next/image");
    fireEvent.error(img);

    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(artwork(container)).toBeInTheDocument();
  });

  it("retries cleanly when the image URL changes after a failure", () => {
    const nextUrl = "https://eventvibb.com/wp-content/uploads/other.webp";
    const { container, rerender } = render(
      <EventImage url={DIRECT_URL} category="community" />,
    );

    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(artwork(container)).toBeInTheDocument();

    rerender(<EventImage url={nextUrl} category="community" />);
    expect(container.querySelector("img")).toHaveAttribute("src", nextUrl);
    expect(artwork(container)).toBeInTheDocument();
  });

  it("uses category artwork for missing, invalid and rejected URLs", () => {
    const { container, rerender } = render(<EventImage url="" category="other" />);
    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(artwork(container)).toBeInTheDocument();

    rerender(<EventImage url="http://eventvibb.com/insecure.jpg" category="other" />);
    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(artwork(container)).toBeInTheDocument();
  });
});
