import { describe, expect, it } from "vitest";
import { createRateLimiter } from "@/server/rateLimit";

describe("速率限制", () => {
  it("同一個人在時間窗內超過次數會被擋，時間窗過後恢復", () => {
    const limiter = createRateLimiter(2, 60_000);
    expect(limiter.tryAcquire("u1", 0)).toBe(true);
    expect(limiter.tryAcquire("u1", 1)).toBe(true);
    expect(limiter.tryAcquire("u1", 2)).toBe(false);
    expect(limiter.tryAcquire("u2", 2)).toBe(true);
    expect(limiter.tryAcquire("u1", 60_001)).toBe(true);
  });
});
