const fsNode = typeof module !== "undefined";
function analyze(raw) {
  const input = Array.isArray(raw) ? raw : raw?.traceEvents;
  if (!Array.isArray(input))
    throw Error("Expected a traceEvents array or a JSON event list.");
  const tracks = new Map();
  let ignored = 0;
  for (const e of input) {
    if (
      !e ||
      e.ph !== "X" ||
      typeof e.name !== "string" ||
      !Number.isFinite(e.ts) ||
      !Number.isFinite(e.dur) ||
      e.dur <= 0 ||
      !Number.isFinite(e.ts + e.dur)
    ) {
      ignored++;
      continue;
    }
    const id = [e.pid ?? 0, e.tid ?? 0].join("/");
    if (!tracks.has(id)) tracks.set(id, []);
    tracks
      .get(id)
      .push({
        name: e.name,
        start: e.ts / 1000,
        end: (e.ts + e.dur) / 1000,
        duration: e.dur / 1000,
      });
  }
  if (!tracks.size)
    throw Error(
      "No complete duration events found. Export a JSON trace with phase X.",
    );
  return {
    ignored,
    threads: Array.from(tracks, ([id, events]) => {
      events.sort((a, b) => a.start - b.start || b.end - a.end);
      // Fold overlapping or touching spans into occupied intervals on this thread.
      const spans = [];
      for (const e of events) {
        const prev = spans.at(-1);
        if (!prev || e.start > prev.end)
          spans.push({ start: e.start, end: e.end, name: e.name });
        else prev.end = Math.max(prev.end, e.end);
      }
      let busy = 0,
        long = 0,
        excess = 0;
      for (const s of spans) {
        s.duration = s.end - s.start;
        busy += s.duration;
        if (s.duration > 50) {
          long++;
          excess += s.duration - 50;
        }
      }
      return {
        id,
        busy,
        long,
        excess,
        start: spans[0].start,
        end: spans.at(-1).end,
        count: events.length,
        spans,
      };
    }).sort((a, b) => b.busy - a.busy),
  };
}
if (fsNode) {
  module.exports = analyze;
  if (require.main === module) {
    try {
      const raw = JSON.parse(
        require("node:fs").readFileSync(process.argv[2] || 0, "utf8"),
      );
      console.log(JSON.stringify(analyze(raw), null, 2));
    } catch (e) {
      console.error(e instanceof SyntaxError ? "Invalid JSON" : e.message);
      process.exitCode = 1;
    }
  }
}
