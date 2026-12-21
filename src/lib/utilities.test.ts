import { describe, expect, it, vi, afterEach } from "vitest";
import { clamp, randomChoice, randomInt } from "./utilities";

afterEach(() => vi.restoreAllMocks());

describe("clamp", () => {
  it("returns the value when in range", () => expect(clamp(5, 0, 10)).toBe(5));
  it("clamps below the minimum", () => expect(clamp(-3, 0, 10)).toBe(0));
  it("clamps above the maximum", () => expect(clamp(42, 0, 10)).toBe(10));
  it("is inclusive of the bounds", () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });
});

describe("randomInt", () => {
  it("stays within inclusive bounds", () => {
    for (let i = 0; i < 500; i += 1) {
      const n = randomInt(-2, 3);
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(-2);
      expect(n).toBeLessThanOrEqual(3);
    }
  });
  it("can reach both bounds", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(randomInt(1, 4)).toBe(1);
    vi.spyOn(Math, "random").mockReturnValue(0.999999);
    expect(randomInt(1, 4)).toBe(4);
  });
});

describe("randomChoice", () => {
  it("picks an element of the array", () => {
    const choices = ["a", "b", "c"];
    for (let i = 0; i < 50; i += 1) expect(choices).toContain(randomChoice(choices));
  });
  it("maps the random value onto the index", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    expect(randomChoice(["a", "b", "c", "d"])).toBe("c");
  });
});
