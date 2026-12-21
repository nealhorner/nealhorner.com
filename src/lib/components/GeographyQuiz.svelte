<script lang="ts">
  import {
    CANADIAN_CITIES,
    CATEGORIES,
    MAX_WRONG,
    POINTS_PER_ANSWER,
    QUESTIONS,
    checkAnswer,
    drawQuestion,
    type Question,
  } from "#lib/quiz/geography-quiz.ts";

  type Phase = "idle" | "asking" | "over";

  let phase = $state<Phase>("idle");
  let question = $state<Question | undefined>();
  let guess = $state("");
  let score = $state(0);
  let wrong = $state(0);
  let feedback = $state("");
  let outOfQuestions = $state(false);
  let asked: number[] = [];

  // Only Canadian provinces & territories have questions so far.
  const regions = [
    "Africa",
    "Antarctica",
    "Asia",
    "Australia & Oceania",
    "Europe",
    "North America",
    "South America",
  ];

  const ask = () => {
    const next = drawQuestion(QUESTIONS, ["CA"], asked);
    if (!next) {
      outOfQuestions = true;
      phase = "over";
      return;
    }
    asked.push(next.id);
    question = next;
    guess = "";
    phase = "asking";
  };

  const start = () => {
    asked = [];
    score = 0;
    wrong = 0;
    feedback = "";
    outOfQuestions = false;
    ask();
  };

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (phase !== "asking" || !question) return;
    if (checkAnswer(question, guess)) {
      score += POINTS_PER_ANSWER;
      feedback = "Correct!";
    } else {
      wrong += 1;
      feedback = `Not quite. The capital of ${question.keyword} is ${question.answer}.`;
      if (wrong >= MAX_WRONG) {
        phase = "over";
        return;
      }
    }
    ask();
  };

  const checkboxClass = "mr-2 align-middle";
</script>

<div
  class="flex min-h-[600px] flex-col overflow-hidden rounded-lg border border-stone-300 md:flex-row dark:border-stone-700"
>
  <div class="relative flex flex-1 flex-col bg-[#1e90ff] p-8 text-stone-900">
    {#if phase === "idle"}
      <div class="m-auto">
        <button
          type="button"
          class="rounded border border-stone-400 bg-white px-8 py-3 text-lg font-medium hover:bg-stone-200"
          onclick={start}>Start Game</button
        >
      </div>
    {:else if phase === "asking" && question}
      <form class="m-auto w-full max-w-xl space-y-4 rounded-lg bg-white/95 p-8" onsubmit={submit}>
        <p class="text-sm text-stone-600">
          {CATEGORIES[question.category]}
        </p>
        <h2 class="text-2xl font-semibold">What is the capital of {question.keyword}?</h2>
        <div class="flex gap-2">
          <label class="sr-only" for="answer">Your answer</label>
          <input
            id="answer"
            list="city-list"
            bind:value={guess}
            autocomplete="off"
            class="min-w-0 flex-1 rounded border border-stone-400 bg-white px-3 py-2"
          />
          <datalist id="city-list">
            {#each CANADIAN_CITIES as city (city)}
              <option value={city}></option>
            {/each}
          </datalist>
          <button
            type="submit"
            class="rounded border border-stone-400 bg-stone-200 px-4 py-2 hover:bg-stone-300"
            >Submit</button
          >
        </div>
        {#if feedback}
          <p class="text-sm text-stone-700" role="status">{feedback}</p>
        {/if}
        <p class="text-sm text-stone-600" data-testid="scoreboard">
          <strong data-testid="score">{score}</strong> pts · Wrong: {wrong}/{MAX_WRONG}
        </p>
      </form>
    {:else}
      <div class="m-auto space-y-4 rounded-lg bg-white/95 p-8 text-center">
        <h2 class="text-4xl font-semibold">{outOfQuestions ? "You did it!" : "Game over"}</h2>
        <p class="text-xl" data-testid="final-score">Your final score was {score}pts</p>
        {#if feedback}
          <p class="text-sm text-stone-700">{feedback}</p>
        {/if}
        <button
          type="button"
          class="rounded border border-stone-400 bg-white px-8 py-3 text-lg font-medium hover:bg-stone-200"
          onclick={start}>Play Again</button
        >
      </div>
    {/if}
  </div>

  <aside
    class="border-t border-stone-300 bg-white p-5 text-stone-900 md:w-72 md:border-t-0 md:border-l dark:border-stone-700"
  >
    <h2 class="mb-3 text-center text-xl font-semibold">Options</h2>
    <label class="block"
      ><input type="checkbox" checked disabled class={checkboxClass} />All Regions</label
    >
    <div class="my-2 space-y-1 pl-8">
      {#each regions as region (region)}
        <label class="block"
          ><input type="checkbox" checked disabled class={checkboxClass} />{region}</label
        >
      {/each}
    </div>
    <label class="block"
      ><input type="checkbox" checked disabled class={checkboxClass} />Canadian Provinces &amp;
      Territories</label
    >
    <label class="block text-stone-500"
      ><input type="checkbox" disabled class={checkboxClass} />Mexican States</label
    >
    <label class="block text-stone-500"
      ><input type="checkbox" disabled class={checkboxClass} />US States &amp; Territories</label
    >
    <p class="mt-4 text-xs text-stone-500">More question sets are coming.</p>
  </aside>
</div>
