import { tick } from "svelte";
import { browser } from "$app/env";
import type { UnitSystem } from "./types.ts";

const STORAGE_KEY = "recipes.unitSystem";

const isSystem = (value: unknown): value is UnitSystem =>
  value === "imperial" || value === "metric";

/**
 * The visitor's measurement system, shared by every recipe page and saved in localStorage so
 * it carries across recipes, reloads and other open tabs.
 */
class RecipePreferences {
  unitSystem = $state<UnitSystem>("imperial");
  /** False until the saved choice has been applied, so that first swap is not animated. */
  settled = false;
  #restored = false;

  /** Reads the saved choice. Call after hydration (in onMount) so server and client HTML match. */
  restore() {
    if (!browser || this.#restored) return;
    this.#restored = true;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (isSystem(saved)) this.unitSystem = saved;
    } catch {
      // Storage can be unavailable (private mode, blocked cookies); the default still works.
    }
    window.addEventListener("storage", (event) => {
      if (event.key !== STORAGE_KEY) return;
      // Read the stored value now rather than event.newValue: events can arrive after a newer
      // write, and applying a queued old value would leave this tab out of step.
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (isSystem(saved)) this.unitSystem = saved;
      } catch {
        // Keep the current choice when storage is unavailable.
      }
    });
    tick().then(() => (this.settled = true));
  }

  setUnitSystem(system: UnitSystem) {
    this.unitSystem = system;
    try {
      localStorage.setItem(STORAGE_KEY, system);
    } catch {
      // Not saved, but the choice still applies for this visit.
    }
  }
}

export const preferences = new RecipePreferences();
