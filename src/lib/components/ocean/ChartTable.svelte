<!--
  A collapsible table of a chart's values, so they can be read without hovering the chart
  (keyboard and screen-reader users, touch). The first cell of each row is its header.
-->
<script lang="ts">
  let { columns, rows, note }: { columns: string[]; rows: (string | number)[][]; note?: string } =
    $props();
</script>

<details class="table-view">
  <summary>Show as a table</summary>
  <div class="table-scroll">
    <table>
      <thead>
        <tr>
          {#each columns as column, i (i)}
            <th scope="col">{column}</th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each rows as [head, ...cells], r (r)}
          <tr>
            <th scope="row">{head}</th>
            {#each cells as cell, c (c)}
              <td>{cell}</td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if note}
    <p class="table-note">{note}</p>
  {/if}
</details>

<style>
  .table-view {
    font-size: 0.8rem;
    color: var(--text-secondary);
  }
  .table-view summary {
    cursor: pointer;
  }
  .table-scroll {
    overflow-x: auto;
    margin-top: 8px;
  }
  table {
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    padding: 4px 8px;
    text-align: right;
    border-bottom: 1px solid var(--gridline);
    white-space: nowrap;
  }
  th[scope="row"] {
    text-align: left;
    font-weight: normal;
    color: var(--text-primary);
  }
  .table-note {
    margin: 6px 0 0;
    color: var(--text-muted);
  }
</style>
