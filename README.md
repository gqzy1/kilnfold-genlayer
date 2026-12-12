# Kilnfold

[Open the studio](https://gqzy1.github.io/kilnfold-genlayer/) · [View a sealed plan](https://gqzy1.github.io/kilnfold-genlayer/?studio=0xf342e54DEbD81F1eF93A3cdDFFb8CF93B6A30b74&id=Flint03#bench) · [Studionet contract](https://explorer-studio.genlayer.com/address/0xaD14B6BE79116b566eb503C11c3b09faCD186DC7)

A studio coordinator collects work from several potters. One person usually interprets the labels and assigns the shared kiln. Kilnfold makes that interpretation, the grouping and the final selections independently inspectable. A member can check exactly which label was used and whether the coordinator changed the plan.

![Kilnfold ceramic studio](public/kiln.png)

### Where the data comes from

Users submit the firing labels. Kilnfold queries no external supplier database. Validators check whether they agree on the interpretation of the submitted text. Their consensus establishes neither source authenticity nor firing safety. On-chain records are public snapshots of the submitted data and selections. They do not refresh continuously when a supplier revises a label.

## Try a firing

1. Select **View live example** for a read-only record. **Firing records** also includes a held batch. The two built-in examples display labeled snapshots if the RPC is unavailable.
2. Use **Edit as new manifest**. Enter distinct names, whole shelf units and a complete firing label for each finished piece. Capacity is a studio-defined estimate. Only plain cones 1–10 and oxidation or reduction are supported. Do not enter personal or confidential data.
3. Connect an injected EIP-1193 wallet or create a temporary test signer. Choose **Arrange on GenLayer** and confirm the consensus deposit. Wait for finalized state. A hold requires corrected labels and a fresh record ID.
4. Review each load, select a shared cone and atmosphere, then **Seal selections** from the same wallet. Share the link or export JSON. A sealed record is immutable. Reloading or disconnecting discards the temporary key, so finish sealing before leaving. Local transaction history stores public identifiers and supports resuming receipt checks.

## How a plan is derived

The [contract](contract.py) stores records under sender and alphanumeric ID. A studio is the single writer. Participants can read its public ledger without a wallet. Each call to arrange freezes 2–8 entries and their submitted notes. GenLayer validators independently extract an ordered vector of minimum cone, maximum cone and atmosphere. The custom validator checks every field against its own extraction. Unknown entries block the entire batch. Disagreement can prevent a record from being created.

For each subset the contract intersects closed cone ranges and atmosphere sets and sums space. A feasible subset has a nonempty intersection on both axes and fits the declared capacity. For each remaining mask M, enumerate feasible submasks S containing the first remaining piece. The cost is the minimum of 1 + cost(M minus S), with zero for an empty mask. Every partition contains exactly one group with that first piece. Ties use lexicographic mask order. This bounded search is exponential and never handles more than eight pieces.

The result is HOLD or READY. Only the sender can move READY to SEALED. The contract verifies all choices against stored intersections in one write. It never accepts client-generated partitions. inspect(owner, name) returns JSON text or an empty string.

## Reproducible examples

| Record | Result | Evidence |
|---|---|---|
| Ember01 | Six units per load. Cone 6 oxidation and cone 9 reduction. | [Before sealing](state-arrange.json) · [After sealing](state-seal.json) |
| Mist02 | One unknown label blocks all assignments. | [Held state](state-hold.json) |
| Flint03 | The browser example reduces capacity to five. The 4-unit jar and 2-unit bowl must separate, giving three loads. | [Browser transactions](browser.json) · [Finalized view](browser-plan.png) |

[Network manifest](network.json) lists the source SHA-256, studio address, transaction hashes and votes. The four receipt files are compact extracts of SDK responses. They retain every recorded vote, including idle entries. Results reflect majority agreement. No unanimous vote is assumed.

### GenLayer Explorer · Stable Studionet

- [Contract deployment](https://explorer-studio.genlayer.com/tx/0xfe0dc4acfbbbaab8f95ce431106709455f0ca283044e1e0bac2f1be0247c2eba)
- [Ember01 · arrange](https://explorer-studio.genlayer.com/tx/0xf4066468aef9ce60d1345e0cc6e8c3885863f4e5498adf7d21f43e3ad6db4144)
- [Ember01 · seal](https://explorer-studio.genlayer.com/tx/0x92f0a7f2b5c613d100b7f1e9fd30de60d39fae713f0165ee8178ec04d9112b5f)
- [Mist02 · arrange](https://explorer-studio.genlayer.com/tx/0xdf2ad211760d401e9c76388fbd24512f79a404239c8d4536cd0f59320e7f600c)
- [Flint03 · arrange](https://explorer-studio.genlayer.com/tx/0xd728b50851b9bd1868657f4b6e432f30f4da243405690b5305ebf4eee64b3826)
- [Flint03 · seal](https://explorer-studio.genlayer.com/tx/0x814b6f5b9b458ee39bf2e633a6515a39295135911dc3f5c5f99ce5a207177411)

## Run locally

Use Node 24, npm and Python 3.12. Run npm ci, then npm run dev. For the GitHub Pages build run npm run build and serve dist under /kilnfold-genlayer/. Tests and verification are independent.

- `python3 test.py` exercises scripted validator agreement, disagreement, permissions, locks, holds and 240 comparisons against an independent partition enumerator.
- `node verify.mjs` checks deployed source, four transaction receipts, call arguments and the latest finalized state of both example records.
- `node browser-check.mjs` checks the additional two browser transaction receipts and the three-load record.

Stable Studionet uses chain 61999 and https://studio.genlayer.com/api. The app uses genlayer-js 2.2.1. Gas price must be zero. The protocol requires a consensus fee deposit in test GEN. Kilnfold neither receives nor holds this deposit. The contract call value remains zero. The temporary signer requests one faucet GEN at zero balance. Injected wallets need their own test funds. Browser writes were exercised with a temporary signer. Injected wallet support requires a compatible extension and network configuration.

## Limits

Consensus cannot authenticate labels, validate material chemistry or guarantee a successful firing. Models may misread ambiguous text or embedded instructions. The examples use illustrative studio labels. Always check original supplier instructions and studio rules. Space units ignore geometry, stacking, heating curves and other operational constraints. This planner does not control equipment. The studio can create other records, so use the exact address and ID when comparing a plan.

The hero is generated artwork. DM Sans and Bodoni Moda licenses are included in public.
