const test = require("node:test"),
  assert = require("node:assert/strict"),
  analyze = require("./trace");
const event = (ts, dur, tid = 1) => ({ ph: "X", ts, dur, tid, name: "Task" });
test("nested and partially overlapping work counts once", () => {
  const [r] = analyze({
    traceEvents: [event(40000, 40000), event(0, 50000), event(50, 20)],
  }).threads;
  assert.deepEqual([r.busy, r.long, r.excess], [80, 1, 30]);
});
test("threads and processes stay separate", () => {
  const r = analyze([
    event(0, 3000),
    event(0, 3000, 2),
    { ...event(0, 2000), pid: 42 },
  ]);
  assert.equal(r.threads.length, 3);
});
test("touching intervals, gaps and exactly 50ms", () => {
  const r = analyze([
    event(0, 10000),
    event(10000, 40000),
    event(70000, 5000),
    null,
  ]).threads[0];
  assert.deepEqual([r.busy, r.long, r.spans.length], [55, 0, 2]);
});
test("invalid inputs fail clearly", () => {
  for (const bad of [null, [], [event(1, -1)]])
    assert.throws(() => analyze(bad));
});
test("union agrees with discrete occupancy", () => {
  for (let seed = 1; seed < 100; seed++) {
    const occupied = new Set(),
      events = [];
    for (let j = 1; j < 16; j++) {
      const a = (seed * j) % 47,
        d = (j % 7) + 1;
      events.push(event(a * 1000, d * 1000));
      for (let k = a; k < a + d; k++) occupied.add(k);
    }
    assert.equal(analyze(events).threads[0].busy, occupied.size);
  }
});
