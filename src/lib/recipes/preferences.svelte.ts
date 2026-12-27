import { tick } from "svelte";
import { browser } from "$app/env";
import type { UnitSystem } from "./types.ts";

const UNITS_KEY = "recipes.unitSystem";
const SCREEN_KEY = "recipes.keepScreenOn";

const isSystem = (value: unknown): value is UnitSystem =>
  value === "imperial" || value === "metric";

/**
 * The visitor's measurement system and whether to keep the screen on, shared by every recipe
 * page and saved in localStorage so they carry across recipes, reloads and other open tabs.
 */
class RecipePreferences {
  unitSystem = $state<UnitSystem>("imperial");
  keepScreenOn = $state(false);
  /** False until the saved choice has been applied, so that first swap is not animated. */
  settled = false;
  #restored = false;

  #read(key: string) {
    try {
      const saved = localStorage.getItem(key);
      if (key === UNITS_KEY && isSystem(saved)) this.unitSystem = saved;
      if (key === SCREEN_KEY) this.keepScreenOn = saved === "true";
    } catch {
      // Storage can be unavailable (private mode, blocked cookies); keep the current choice.
    }
  }

  #save(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Not saved, but the choice still applies for this visit.
    }
  }

  /** Reads the saved choices. Call after hydration (in onMount) so server and client HTML match. */
  restore() {
    if (!browser || this.#restored) return;
    this.#restored = true;
    this.#read(UNITS_KEY);
    this.#read(SCREEN_KEY);
    window.addEventListener("storage", (event) => {
      if (event.key !== UNITS_KEY && event.key !== SCREEN_KEY) return;
      // Read the stored value now rather than event.newValue: events can arrive after a newer
      // write, and applying a queued old value would leave this tab out of step.
      // Only this one: the other choice may be in use here without having been saved.
      this.#read(event.key);
    });
    tick().then(() => (this.settled = true));
  }

  setUnitSystem(system: UnitSystem) {
    this.unitSystem = system;
    this.#save(UNITS_KEY, system);
  }

  setKeepScreenOn(on: boolean) {
    this.keepScreenOn = on;
    this.#save(SCREEN_KEY, String(on));
  }
}

export const preferences = new RecipePreferences();
