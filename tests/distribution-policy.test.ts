import { describe, expect, it } from "vitest";
import { previewDistribution } from "../src/core/distribution-policy.js";

const projectId = "example";
function award(id: string, contributorId: string, period: number, pointsDelta: number) {
  return { projectId, id, contributorId, period, pointsDelta };
}
const first = award("a1", "alice", 1, 80);
const last = award("c1", "chris", 10, 3);
const events = [first, award("b1", "bob", 6, 20), award("b2", "bob", 7, 1), last];
const policy = { mode: "split" as const, historicalBps: 6000, recentPeriods: 4 };
const input = { projectId, period: 10, poolCents: 10000, policy, events };

describe("distribution policy preview", () => {
  it("matches the three-person example and preserves the supplied events", () => {
    const ledger = Object.freeze([
      award("alex-1", "Alex", 1, 80), award("blair-1", "Blair", 6, 20),
      award("blair-2", "Blair", 7, 5), award("casey-1", "Casey", 10, 15),
    ].map(row => Object.freeze(row)));
    const example = { ...input, poolCents: 100000, events: ledger, policy: { ...policy, historicalBps: 4000 } };
    const split = previewDistribution(example);
    expect(split.allocations.map(row => row.amountCents)).toEqual([32000, 23000, 45000]);
    expect(previewDistribution({ ...example, policy: { mode: "lifetime" } }).allocations
      .map(row => row.amountCents)).toEqual([66667, 20833, 12500]);
    expect(split).toMatchObject({ fallback: null, hypothetical: true, poolCents: 100000, totalPoints: 120 });
  });

  it("normalizes periods 1–6 and 7–10 separately and combines the same contributor's shares", () => {
    // Historical 80:20 earns 4800:1200. Recent 1:3 earns 1000:3000.
    const result = previewDistribution(input);
    expect(result).toMatchObject({
      mode: "split", historicalThrough: 6, recentFrom: 7,
      historicalCents: 6000, recentCents: 4000, historicalPoints: 100, recentPoints: 4,
      allocations: [
        { contributorId: "alice", points: 80, amountCents: 4800, historicalCents: 4800,
          recentCents: 0, historicalPoints: 80, recentPoints: 0 },
        { contributorId: "bob", points: 21, amountCents: 2200, historicalCents: 1200,
          recentCents: 1000, historicalPoints: 20, recentPoints: 1 },
        { contributorId: "chris", points: 3, amountCents: 3000, historicalCents: 0,
          recentCents: 3000, historicalPoints: 0, recentPoints: 3 },
      ],
    });
    expect(previewDistribution({ ...input, events: [...events].reverse() })).toEqual(result);
  });

  it("moves awards across the cutoff even when the new period is quiet", () => {
    expect(previewDistribution({ ...input, period: 11 })).toMatchObject({
      historicalThrough: 7, recentFrom: 8, historicalPoints: 101, recentPoints: 3,
    });
    expect(previewDistribution({ ...input, policy: { ...policy, recentPeriods: 1 } })).toMatchObject({
      historicalThrough: 9, recentFrom: 10, historicalPoints: 101, recentPoints: 3,
    });
  });

  it("retains the lifetime allocation independently of the split policy", () => {
    expect(previewDistribution({ ...input, poolCents: 10400, policy: { mode: "lifetime" } })).toMatchObject({
      mode: "lifetime", allocations: [
        { contributorId: "alice", points: 80, amountCents: 8000 },
        { contributorId: "bob", points: 21, amountCents: 2100 },
        { contributorId: "chris", points: 3, amountCents: 300 },
      ],
    });
  });

  it("floors the historical budget, breaks ties per window and keeps zero-cent rows", () => {
    const tied = [award("b", "bob", 1, 1), award("a", "alice", 1, 1),
      award("d", "dana", 8, 1), award("c", "chris", 8, 1)];
    expect(previewDistribution({ ...input, events: tied, poolCents: 3 })).toMatchObject({
      historicalCents: 1, recentCents: 2, allocations: [
        { contributorId: "alice", amountCents: 1 }, { contributorId: "bob", amountCents: 0 },
        { contributorId: "chris", amountCents: 1 }, { contributorId: "dana", amountCents: 1 },
      ],
    });
  });

  it("conserves the pool and both budgets at endpoints and near the safe integer limit", () => {
    for (const poolCents of [1, 101, Number.MAX_SAFE_INTEGER]) {
      for (const historicalBps of [0, 1, 7354, 9999, 10000]) {
        const result = previewDistribution({ ...input, poolCents, policy: { ...policy, historicalBps } });
        if (result.mode !== "split") throw new Error("Expected a split preview");
        const historical = BigInt(poolCents) * BigInt(historicalBps) / 10000n;
        expect(result.allocations).toHaveLength(3);
        expect(result.allocations.reduce((sum, row) => sum + BigInt(row.historicalCents), 0n)).toBe(historical);
        expect(result.allocations.reduce((sum, row) => sum + BigInt(row.recentCents), 0n)).toBe(BigInt(poolCents) - historical);
        for (const row of result.allocations) expect(row.amountCents).toBe(row.historicalCents + row.recentCents);
      }
    }
  });

  it("uses the only nonempty window even if its configured weight is zero", () => {
    expect(previewDistribution({ ...input, period: 1, events: [first],
      policy: { ...policy, historicalBps: 10000 } })).toMatchObject({
      historicalThrough: 0, recentFrom: 1, historicalCents: 0, recentCents: 10000,
    });
    expect(previewDistribution({ ...input, events: [first],
      policy: { ...policy, historicalBps: 0 } })).toMatchObject({ historicalCents: 10000, recentCents: 0 });
  });

  const reversal = { ...award("r", "alice", 10, -80), reversalOf: first.id };
  it("removes the original award from its own window when reversed later", () => {
    expect(previewDistribution({ ...input, events: [reversal, ...events] })).toMatchObject({
      historicalPoints: 20, recentPoints: 4, allocations: [
        { contributorId: "bob", amountCents: 7000 }, { contributorId: "chris", amountCents: 3000 },
      ],
    });
    expect(() => previewDistribution({ ...input, events: [first, reversal] })).toThrow();
    expect(() => previewDistribution({ ...input, events: [] })).toThrow();
  });

  it("rejects ambiguous, out-of-scope or invalid ledger events", () => {
    for (const extra of [
      [first], [{ ...last, id: first.id }], [{ ...first, id: "outside", projectId: "other" }],
      [award("bad", "alice", 11, 1)], [award("bad", "alice", 0, 1)], [award("bad", "alice", 1, 0)],
      [award("bad", "alice", 1, 1.5)], [award("bad", "alice", 1, -1)],
      [{ ...reversal, reversalOf: "missing" }], [{ ...reversal, contributorId: "bob" }],
      [{ ...reversal, pointsDelta: -79 }], [reversal, { ...reversal, id: "r2" }],
      [{ ...reversal, reversalOf: last.id, contributorId: last.contributorId, pointsDelta: -3, period: 9 }],
    ]) {
      expect(() => previewDistribution({ ...input, events: [...events, ...extra] })).toThrow();
    }
  });

  it("rejects invalid periods, percentages, window lengths and cent amounts", () => {
    for (const bad of [-1, 0, 1.5, NaN, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => previewDistribution({ ...input, period: bad })).toThrow();
      expect(() => previewDistribution({ ...input, poolCents: bad })).toThrow();
      expect(() => previewDistribution({ ...input, policy: { ...policy, recentPeriods: bad } })).toThrow();
    }
    for (const historicalBps of [-1, 10001, 0.5, NaN]) {
      expect(() => previewDistribution({ ...input, policy: { ...policy, historicalBps } })).toThrow();
    }
  });

  it("rejects unsafe point totals, invalid identity and stale settings", () => {
    expect(() => previewDistribution({ ...input, events: [first, award("big", "bob", 1, Number.MAX_SAFE_INTEGER)] })).toThrow();
    expect(() => previewDistribution({ ...input, projectId: " " })).toThrow();
    expect(() => previewDistribution({ ...input, events: [award("blank", "", 1, 2)] })).toThrow();
    expect(() => previewDistribution({ ...input, events: [{ ...first, reversalOf: "x" }] })).toThrow();
    const stale = { ...policy, mode: "lifetime" as const };
    expect(() => previewDistribution({ ...input, policy: stale })).toThrow();
  });

  it("keeps approved points independent of repository, role, tools and scoring metadata", () => {
    const annotated = events.map((row, i) => ({ ...row, repositoryId: i % 2, role: "author", scoringRevision: i }));
    expect(previewDistribution({ ...input, events: annotated })).toEqual(previewDistribution(input));
  });
});
