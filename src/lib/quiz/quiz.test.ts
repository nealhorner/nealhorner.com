import { describe, expect, it } from "vitest";
import countries from "#lib/data/countries.geo.json";
import {
  EXCLUDED_COUNTRIES,
  ROUNDS,
  countryCenter,
  countryNames,
  isCorrectGuess,
  pickCountry,
  scorePercent,
  type CountryFeature,
} from "./country-game";
import {
  CANADIAN_CITIES,
  MAX_WRONG,
  QUESTIONS,
  checkAnswer,
  drawQuestion,
  normalize,
} from "./geography-quiz";

const features = countries.features as unknown as CountryFeature[];

describe("country game", () => {
  it("lists each country once and skips the excluded ones", () => {
    const names = countryNames(features);
    expect(new Set(names).size).toBe(names.length);
    for (const excluded of EXCLUDED_COUNTRIES) expect(names).not.toContain(excluded);
    expect(names).toContain("France");
    expect(names.length).toBeGreaterThan(150);
  });

  it("never repeats a country and runs out cleanly", () => {
    const names = ["A", "B", "C"];
    const played: string[] = [];
    for (let i = 0; i < 3; i += 1) played.push(pickCountry(names, played)!);
    expect([...played].sort()).toEqual(names);
    expect(pickCountry(names, played)).toBeUndefined();
  });

  it("picks using the supplied random source", () => {
    expect(pickCountry(["A", "B", "C", "D"], [], () => 0.5)).toBe("C");
  });

  it("accepts any feature that carries the asked-for name", () => {
    expect(isCorrectGuess("France", "France")).toBe(true);
    expect(isCorrectGuess("France", "Spain")).toBe(false);
    expect(isCorrectGuess("France", null)).toBe(false);
  });

  it("scores as a percentage of the rounds", () => {
    expect(ROUNDS).toBe(10);
    expect(scorePercent(0)).toBe(0);
    expect(scorePercent(7)).toBe(70);
    expect(scorePercent(10)).toBe(100);
  });

  it("labels countries over their main landmass, not far-flung parts", () => {
    const named = (name: string) => features.filter((f) => f.properties.name === name);
    const [usLat, usLng] = countryCenter(named("United States of America"));
    // Contiguous US, not Alaska or Hawaii.
    expect(usLat).toBeGreaterThan(30);
    expect(usLat).toBeLessThan(45);
    expect(usLng).toBeGreaterThan(-110);
    expect(usLng).toBeLessThan(-85);
    const [ruLat, ruLng] = countryCenter(named("Russia"));
    expect(ruLat).toBeGreaterThan(50);
    expect(ruLng).toBeGreaterThan(30);
  });

  it("places the label inside the country's outline, even for concave shapes", () => {
    const inside = (lng: number, lat: number, ring: number[][]) => {
      let result = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
          result = !result;
        }
      }
      return result;
    };
    for (const name of ["Norway", "Chile", "Italy", "Japan"]) {
      const matching = features.filter((f) => f.properties.name === name);
      const [lat, lng] = countryCenter(matching);
      const rings = matching.flatMap((f) =>
        f.geometry.type === "Polygon"
          ? [f.geometry.coordinates[0]]
          : f.geometry.coordinates.map((polygon) => polygon[0])
      );
      expect(rings.some((ring) => inside(lng, lat, ring))).toBe(true);
    }
  });

  it("has a center for every country", () => {
    for (const name of countryNames(features)) {
      const [lat, lng] = countryCenter(features.filter((f) => f.properties.name === name));
      expect(Number.isFinite(lat) && Number.isFinite(lng)).toBe(true);
    }
  });
});

describe("geography quiz", () => {
  it("has a question for each of the 13 provinces and territories with a known answer", () => {
    expect(QUESTIONS).toHaveLength(13);
    for (const question of QUESTIONS) {
      expect(CANADIAN_CITIES).toContain(question.answer);
    }
  });

  it("ignores case, spacing and punctuation when checking answers", () => {
    const stJohns = QUESTIONS.find((q) => q.keyword === "Newfoundland and Labrador")!;
    expect(normalize("  St.  John's ")).toBe("st johns");
    expect(normalize("Québec City")).toBe("quebec city");
    expect(checkAnswer(stJohns, "st johns")).toBe(true);
    expect(checkAnswer(stJohns, "ST. JOHN'S")).toBe(true);
    const ontario = QUESTIONS.find((q) => q.keyword === "Ontario")!;
    expect(checkAnswer(ontario, "toronto")).toBe(true);
    expect(checkAnswer(ontario, "Ottawa")).toBe(false);
    expect(checkAnswer(ontario, "   ")).toBe(false);
  });

  it("draws every question exactly once before running out", () => {
    const asked: number[] = [];
    for (let i = 0; i < QUESTIONS.length; i += 1) {
      const question = drawQuestion(QUESTIONS, ["CA"], asked)!;
      expect(asked).not.toContain(question.id);
      asked.push(question.id);
    }
    expect(drawQuestion(QUESTIONS, ["CA"], asked)).toBeUndefined();
  });

  it("only draws from the selected categories", () => {
    expect(drawQuestion(QUESTIONS, [], [])).toBeUndefined();
  });

  it("ends the game after ten wrong answers", () => {
    expect(MAX_WRONG).toBe(10);
  });
});
