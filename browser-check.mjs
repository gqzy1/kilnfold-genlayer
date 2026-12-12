import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const { address } = JSON.parse(readFileSync("network.json"));
const calls = JSON.parse(readFileSync("browser.json"));
const client = createClient({ chain: studionet });
assert.equal(
  BigInt(await client.request({ method: "eth_chainId", params: [] })),
  61999n,
);
assert.deepEqual(
  calls.map((t) => t.fn),
  ["seal", "arrange"],
);
await Promise.all(
  calls.map(async (t) => {
    const tx = await client.getTransaction({ hash: t.hash });
    assert.equal(tx.statusName, "FINALIZED");
    assert.equal(tx.result_name, "MAJORITY_AGREE");
    assert.equal(
      tx.consensus_data.leader_receipt.at(-1).execution_result,
      "SUCCESS",
    );
    assert.equal(tx.leader_only, false);
    assert.equal(tx.to_address.toLowerCase(), address.toLowerCase());
    assert.equal(tx.from_address.toLowerCase(), t.who.toLowerCase());
    console.log(t.fn, t.hash, "verified");
  }),
);
const raw = await client.readContract({
  address,
  functionName: "inspect",
  args: [calls[0].who, calls[0].id],
  transactionHashVariant: "latest-final",
});
const state = JSON.parse(raw);
assert.equal(state.status, "SEALED");
assert.equal(state.capacity, 5);
assert.equal(state.loads.length, 3);
console.log(state);
