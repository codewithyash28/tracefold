# Tracefold

A local inspector for Chrome trace JSON. Find the threads with the most recorded activity, then inspect their ten longest uninterrupted spans. Works from a browser tab or a terminal.

![Sample trace with five long spans across 91 events](preview.png)

## Try it

Download the repository as a ZIP, extract it and open **index.html**. The built-in synthetic trace has two threads. On thread 7, 91 events occupy 2,333 ms. Switch to thread 8 and filter to spans over 50 ms to see an empty result.

Drop an uncompressed JSON trace onto the page. The browser reads up to 25 MB locally. No file upload, storage or remote scripts. Traces can contain sensitive metadata. Keep real recordings out of public repositories.

### Terminal

With Node.js 20 or newer, run these commands from the extracted folder.

~~~sh
node trace.js recording.json > summary.json
node --test trace.test.js
~~~

The CLI also reads stdin and has no browser size check. Both paths parse the whole file in memory. Invalid JSON or an empty set of supported events returns a nonzero CLI exit code.

## Why merging matters

A 70 ms event containing a 40 ms child occupies 70 ms. Summing both would report 110 ms. Tracefold groups events by process and thread, sorts by start time, then extends the current span while intervals touch or overlap. The merge is linear after sorting. A 100-bin histogram splits spans at bin boundaries.

Only complete events with phase X, a string name, a numeric timestamp and positive duration are counted. Input units are microseconds. Output units are milliseconds. Each thread has its own time origin in the chart. Missing process or thread IDs default to zero.

**Interpretation matters.** Occupied time measures the union of recorded intervals. It does not establish CPU utilization or why an event took so long. Excess sums the time past 50 ms in each merged span. This differs from browser Total Blocking Time. Begin/end pairs and compressed files are unsupported.

Tests cover nesting, thread isolation, the 50 ms boundary, malformed input and 99 comparisons with an independent occupancy model.

Built with OpenAI Codex assistance for implementation, testing and documentation.
