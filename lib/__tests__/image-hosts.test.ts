import { describe, expect, it } from "vitest";
import { canOptimizeImage, isSafeImageUrl, OPTIMIZED_IMAGE_HOSTS } from "../image-hosts";

describe("canOptimizeImage", () => {
  it("accepts the https CDN hosts the optimizer is configured for", () => {
    for (const host of OPTIMIZED_IMAGE_HOSTS) {
      expect(canOptimizeImage(`https://${host}/photo.webp`)).toBe(true);
    }
  });

  it("rejects arbitrary organizer hosts, plain http, and junk", () => {
    expect(canOptimizeImage("https://eventvibb.com/wp-content/uploads/summit.webp")).toBe(false);
    expect(canOptimizeImage("http://nawhe.com/media/event.webp")).toBe(false);
    expect(canOptimizeImage("not a url")).toBe(false);
    expect(canOptimizeImage("")).toBe(false);
  });
});

describe("isSafeImageUrl", () => {
  it("accepts ordinary absolute HTTPS image URLs on any host", () => {
    expect(isSafeImageUrl("https://nawhe.com/media/event.webp")).toBe(true);
    expect(isSafeImageUrl("https://eventvibb.com/wp-content/uploads/summit.webp")).toBe(true);
  });

  it("rejects non-HTTPS, credentialed, malformed and script schemes", () => {
    expect(isSafeImageUrl("http://nawhe.com/media/event.webp")).toBe(false);
    expect(isSafeImageUrl("//nawhe.com/media/event.webp")).toBe(false);
    expect(isSafeImageUrl("data:image/svg+xml;base64,PHN2Zz4=")).toBe(false);
    expect(isSafeImageUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeImageUrl("https://user:pass@nawhe.com/a.webp")).toBe(false);
    expect(isSafeImageUrl("not a url")).toBe(false);
    expect(isSafeImageUrl("")).toBe(false);
  });
});
