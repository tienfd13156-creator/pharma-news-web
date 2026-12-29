import assert from "node:assert/strict";
import { test } from "node:test";
import { visitStart } from "../lib/visit.ts";

const MIN = 60_000;

test("mốc tin mới chỉ đổi khi ghé lại sau hơn 30 phút", () => {
  const first = visitStart(null, 0);
  assert.equal(first.since, null);
  const reading = visitStart(first, 10 * MIN);
  assert.equal(reading.since, null);
  const back = visitStart(reading, 60 * MIN);
  assert.equal(back.since, 10 * MIN);
  assert.equal(visitStart(back, 70 * MIN).since, 10 * MIN);
});
