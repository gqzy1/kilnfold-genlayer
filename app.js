import net from "./network.json";
import sample from "./example.json";
const $ = (id) => document.getElementById(id),
  q = (s) => document.querySelector(s);
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const short = (x) => x.slice(0, 6) + "…" + x.slice(-4),
  mode = { O: "Oxidation", R: "Reduction", B: "Either", "?": "Unresolved" };
const explorer = "https://explorer-studio.genlayer.com/";
const txLink = (h) =>
  '<a target="_blank" rel="noopener" href="' +
  explorer +
  "tx/" +
  h +
  '">' +
  short(h) +
  " ↗</a>";
const address = net.address,
  initial = () => JSON.parse(sample.arrange.args[2]);
let items = initial(),
  current,
  user,
  provider,
  local,
  busy = false,
  lib,
  chain,
  reader;
const providers = new Map(),
  dialog = q("dialog");
const historyKey = "kilnfold:" + address;
let recent = JSON.parse(localStorage.getItem(historyKey) || "[]");
const valid = (who, id) =>
  /^0x[a-f0-9]{40}$/i.test(who) && /^[A-Za-z0-9]{1,32}$/.test(id);
recent = recent.filter(
  (t) => valid(t.who, t.id) && /^0x[a-f0-9]{64}$/i.test(t.hash),
);
function remember() {
  localStorage.setItem(historyKey, JSON.stringify(recent.slice(0, 20)));
  historyView();
}
function historyView() {
  $("history").innerHTML = recent
    .map(
      (t, i) =>
        '<button data-h="' +
        i +
        '">' +
        t.id +
        " · " +
        t.fn +
        " · " +
        esc(t.status) +
        "</button>" +
        txLink(t.hash),
    )
    .join("<br>");
  $("history")
    .querySelectorAll("button")
    .forEach((b) => (b.onclick = () => run(() => track(recent[b.dataset.h]))));
}
historyView();
$("contract").href = explorer + "address/" + address;
$("proof").innerHTML =
  "Published transactions · " +
  Object.entries(net.transactions)
    .map(([k, v]) => k + " " + txLink(v.hash))
    .join(" ");
$("owner").value = net.owner;
$("record").value = "Ember01";
$("name").value = "Studio" + Date.now().toString().slice(-7);
for (let i = 0; i < 24; i++)
  q(".embers").insertAdjacentHTML(
    "beforeend",
    '<s style="left:' +
      (47 + Math.random() * 52) +
      "%;animation-delay:-" +
      Math.random() * 9 +
      's"></s>',
  );
const shapes = [
  "M22 7H42L41 14C69 22 65 56 45 59H19C-1 56 -5 22 23 14Z",
  "M2 24H62Q59 49 42 51V56H22V51Q5 49 2 24",
  "M18 4H46C33 24 63 26 47 59H17C1 26 31 24 18 4",
  "M10 16H54L49 54H15Z",
];
function draw() {
  $("pieces").innerHTML = items
    .map(
      ([title, size, note], i) => `<div class="row">
 <svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="p${i}"><stop stop-color="#382019"/><stop offset=".38" stop-color="${["#df8b57", "#dfd7c6", "#916650", "#899890"][i % 4]}"/><stop offset="1" stop-color="#37261c"/></linearGradient></defs><path d="${shapes[i % 4]}" fill="url(#p${i})"/></svg>
 <label>Piece ${i + 1}<input maxlength="40" value="${esc(title)}" placeholder="Piece name"></label><label>Units<input type="number" min="1" max="100" value="${size}"></label>
 <button aria-label="Remove piece ${i + 1}">×</button><label>Firing label<input maxlength="200" value="${esc(note)}" placeholder="Cones 5 to 6, oxidation only."></label></div>`,
    )
    .join("");
  document.querySelectorAll(".row").forEach((row, i) => {
    row.querySelectorAll("input").forEach(
      (el, j) =>
        (el.oninput = () => {
          items[i][j] = j === 1 ? Number(el.value) : el.value;
          total();
        }),
    );
    row.querySelector("button").onclick = () => {
      items.splice(i, 1);
      draw();
    };
  });
  total();
}
function total() {
  $("total").textContent = items.reduce((sum, x) => sum + x[1], 0) + " units";
  $("count").textContent = items.length + " / 8";
  $("add").disabled = items.length >= 8;
}
draw();
$("add").onclick = () => {
  if (items.length < 8) {
    items.push(["", 1, ""]);
    draw();
    q(".row:last-child input").focus();
  }
};
$("reset").onclick = () => {
  items = initial();
  $("capacity").value = 6;
  draw();
};
$("clear").onclick = () => {
  items = [
    ["", 1, ""],
    ["", 1, ""],
  ];
  draw();
};
function tab(plan) {
  $("results").classList.toggle("active", plan);
  $("edit").classList.toggle("active", !plan);
  $("draft").hidden = plan;
  $("output").hidden = !plan;
  if (plan && !current) {
    $("output").innerHTML =
      '<p>Arrange a manifest or explore a finalized record.</p><button class="hot">View Ember01 ↗</button>';
    q("#output button").onclick = example;
  }
}
$("edit").onclick = () => tab(false);
$("results").onclick = () => tab(true);
function modal(html) {
  $("modal").innerHTML = html;
  dialog.showModal();
}
$("close").onclick = () => dialog.close();
$("guide").onclick = () =>
  modal(
    "<h3>Four steps</h3><p>01 · List 2–8 pieces with distinct names and estimated shelf units. Use the approved firing label for each finished piece.</p><p>02 · Connect a test wallet and arrange. Validators independently interpret each label. Missing conditions put the record on hold.</p><p>03 · Review the minimum load partition and choose an allowed cone and atmosphere per load.</p><p>04 · Seal once as the original studio. Share the finalized record. These are planning estimates, never equipment instructions.</p>",
  );
function notice(text, hash) {
  $("notice").hidden = false;
  $("notice").textContent = text;
  if (hash) $("notice").insertAdjacentHTML("beforeend", " " + txLink(hash));
}
async function sdk() {
  if (!reader) {
    const [m, c] = await Promise.all([
      import("genlayer-js"),
      import("genlayer-js/chains"),
    ]);
    lib = m;
    chain = c.studionet;
    reader = lib.createClient({ chain });
  }
  return reader;
}
async function run(fn) {
  if (busy) return;
  busy = true;
  $("wallet").disabled = true;
  $("plan").disabled = true;
  try {
    await fn();
  } catch (e) {
    notice(e.shortMessage || e.message || String(e));
    $("notice").scrollIntoView({ block: "center" });
  } finally {
    busy = false;
    $("wallet").disabled = false;
    $("plan").disabled = false;
  }
}
window.addEventListener("eip6963:announceProvider", (e) =>
  providers.set(e.detail.provider, e.detail.info.name),
);
window.dispatchEvent(new Event("eip6963:requestProvider"));
function disconnect() {
  user = provider = local = null;
  q("#wallet span").textContent = "Connect wallet";
}
function wallet() {
  if (window.ethereum && !providers.has(window.ethereum))
    providers.set(window.ethereum, "Browser wallet");
  if (window.okxwallet && !providers.has(window.okxwallet))
    providers.set(window.okxwallet, "OKX Wallet");
  const list = [...providers];
  modal(
    "<h3>Studio wallet</h3><p>Stable Studionet · 61999. Only use test GEN.</p>" +
      (user
        ? "<p>" + esc(user) + '</p><button id="off">Disconnect</button>'
        : list
            .map(
              ([p, n], i) =>
                '<button data-p="' + i + '">' + esc(n) + "</button>",
            )
            .join("") +
          '<button id="temp">Create temporary test wallet</button><p>The temporary signer lives in memory until reload or disconnect. It requests free test GEN on first use. Save the record link before leaving. Never send real funds.</p>'),
  );
  if (user) {
    $("off").onclick = () => {
      disconnect();
      dialog.close();
    };
    return;
  }
  $("modal")
    .querySelectorAll("button")
    .forEach(
      (btn) =>
        (btn.onclick = () => {
          dialog.close();
          run(async () => {
            await sdk();
            if (btn.id === "temp") {
              local = lib.createAccount(lib.generatePrivateKey());
              user = local.address;
            } else {
              const p = list[btn.dataset.p][0];
              const [a] = await p.request({ method: "eth_requestAccounts" });
              if (
                BigInt(await p.request({ method: "eth_chainId" })) !== 61999n
              ) {
                try {
                  await p.request({
                    method: "wallet_switchEthereumChain",
                    params: [{ chainId: "0xf22f" }],
                  });
                } catch (e) {
                  if (e.code !== 4902) throw e;
                  await p.request({
                    method: "wallet_addEthereumChain",
                    params: [
                      {
                        chainId: "0xf22f",
                        chainName: "GenLayer Studionet",
                        nativeCurrency: {
                          name: "GEN",
                          symbol: "GEN",
                          decimals: 18,
                        },
                        rpcUrls: ["https://studio.genlayer.com/api"],
                      },
                    ],
                  });
                }
              }
              if (BigInt(await p.request({ method: "eth_chainId" })) !== 61999n)
                throw Error("Switch to Studionet and reconnect.");
              provider = p;
              user = a;
              for (const event of ["accountsChanged", "chainChanged"])
                p.on?.(event, () => {
                  if (provider === p) disconnect();
                });
            }
            q("#wallet span").textContent = short(user);
            notice("Connected. Review your manifest or plan, then submit.");
          });
        }),
    );
}
$("wallet").onclick = wallet;
function show(who, id, s) {
  current = { who, id, s };
  tab(true);
  $("owner").value = who;
  $("record").value = id;
  const options = (arr) =>
    arr
      .map((x) => '<option value="' + x + '">' + (mode[x] || x) + "</option>")
      .join("");
  const row = (i) =>
    `<p><strong>${esc(s.entries[i][0])}</strong> · ${s.entries[i][1]} units<br>${esc(s.entries[i][2])}<br>↳ ${s.rows[i][0] ? "Cone " + s.rows[i][0] + "–" + s.rows[i][1] + " · " : ""}${mode[s.rows[i][2]]}</p>`;
  $("output").innerHTML =
    `<div class="line"><h3>${id} · ${s.status}</h3><a target="_blank" rel="noopener" href="?studio=${who}&id=${id}#bench">Share record ↗</a></div><p>Studio ${short(who)} · ${s.capacity} units per load · ${s.loads.length ? s.loads.length + " loads" : "Incomplete labels. Correct the manifest and use a new ID."}</p>
 <div class="loads">${s.loads.length ? s.loads.map((l, i) => `<article><small>LOAD 0${i + 1} / ${l.space} OF ${s.capacity}</small><progress value="${l.space}" max="${s.capacity}"></progress>${l.items.map(row).join("")}${s.selection ? "<h3>Cone " + s.selection[i][0] + " · " + mode[s.selection[i][1]] + "</h3>" : "<label>Cone<select>" + options(Array.from({ length: l.high - l.low + 1 }, (_, j) => j + l.low)) + "</select></label><label>Atmosphere<select>" + options(l.modes) + "</select></label>"}</article>`).join("") : "<article>" + s.entries.map((_, i) => row(i)).join("") + "</article>"}</div>
 <div class="line">${s.status === "READY" ? '<button id="seal" class="hot">Seal selections ↗</button>' : ""}<button id="reuse">Edit as new manifest ↗</button><button id="save">Download JSON ↓</button></div>`;
  $("reuse").onclick = () => {
    items = structuredClone(s.entries);
    $("capacity").value = s.capacity;
    $("name").value = "Studio" + Date.now().toString().slice(-7);
    draw();
    tab(false);
  };
  $("save").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ address, who, id, state: s }, null, 2)], {
        type: "application/json",
      }),
    );
    a.download = id + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  if ($("seal"))
    $("seal").onclick = () =>
      run(async () => {
        if (!user) return wallet();
        if (user.toLowerCase() !== who.toLowerCase())
          throw Error("Only the original studio can seal this plan.");
        const choices = [...document.querySelectorAll("article")].map((a) => {
          const [x, y] = a.querySelectorAll("select");
          return [+x.value, y.value];
        });
        await send("seal", [id, JSON.stringify(choices)]);
      });
  $("bench").scrollIntoView();
}
async function read(who, id) {
  if (!valid(who, id))
    throw Error("Enter a valid studio address and alphanumeric ID.");
  const raw = await (
    await sdk()
  ).readContract({
    address,
    functionName: "inspect",
    args: [who, id],
    transactionHashVariant: "latest-final",
  });
  if (!raw) throw Error("No finalized record for this address and ID.");
  return JSON.parse(raw);
}
function lookup(who, id, backup) {
  return run(async () => {
    $("bench").scrollIntoView();
    notice("Reading latest finalized state…");
    try {
      show(who, id, await read(who, id));
      notice("Live · Finalized state read from Studionet.");
    } catch (e) {
      if (!backup) {
        tab(false);
        throw e;
      }
      show(who, id, backup);
      notice("RPC unavailable. Showing a saved snapshot, not live data.");
    }
  });
}
import sealedState from "./state-seal.json";
import heldState from "./state-hold.json";
function example() {
  lookup(net.owner, "Ember01", sealedState);
}
$("sample").onclick = $("sealed").onclick = example;
$("hold").onclick = () => lookup(net.owner, "Mist02", heldState);
$("lookup").onsubmit = (e) => {
  e.preventDefault();
  lookup($("owner").value.trim(), $("record").value.trim());
};
async function track(t) {
  await sdk();
  $("notice").hidden = false;
  $("notice").scrollIntoView({ block: "center" });
  for (let i = 0; i < 90; i++) {
    notice(t.fn + " · " + t.status + " · waiting for finality", t.hash);
    const tx = await reader.getTransaction({ hash: t.hash }).catch(() => null);
    if (tx) {
      t.status = tx.statusName;
      remember();
      if (["CANCELED", "UNDETERMINED", "REJECTED"].includes(t.status))
        throw Error("Transaction " + t.status + ". See Firing records.");
      if (t.status === "FINALIZED") {
        const l = tx.consensus_data?.leader_receipt?.at(-1);
        if (
          l?.execution_result !== "SUCCESS" ||
          tx.result_name !== "MAJORITY_AGREE" ||
          tx.leader_only !== false ||
          tx.from_address.toLowerCase() !== t.who.toLowerCase() ||
          tx.to_address.toLowerCase() !== address.toLowerCase()
        )
          throw Error("Finalized without verified success. Check receipt.");
        const state = await read(t.who, t.id);
        if (t.fn === "seal" && state.status !== "SEALED")
          throw Error("Seal not yet reflected. Refresh from Firing records.");
        show(t.who, t.id, state);
        notice(
          "FINALIZED · SUCCESS · MAJORITY_AGREE · State read back",
          t.hash,
        );
        return;
      }
    }
    await new Promise((r) => setTimeout(r, 4000));
  }
  notice(
    "Still pending. Resume from Firing records before resubmitting.",
    t.hash,
  );
}
async function send(fn, args) {
  const who = user,
    p = provider,
    key = local;
  notice("Checking network and consensus fee…");
  $("notice").scrollIntoView({ block: "center" });
  await sdk();
  const c = lib.createClient({
    chain,
    account: key || who,
    provider: p || undefined,
  });
  if (
    BigInt(await c.request({ method: "eth_chainId", params: [] })) !== 61999n ||
    BigInt(await c.request({ method: "eth_gasPrice", params: [] })) !== 0n
  )
    throw Error("Expected zero gas price on 61999.");
  const fees = await c.estimateTransactionFees({});
  const balance = async () =>
    BigInt(
      await c.request({ method: "eth_getBalance", params: [who, "latest"] }),
    );
  if (key && (await balance()) === 0n)
    await c.request({ method: "sim_fundAccount", params: [who, 1e18] });
  if ((await balance()) < fees.feeValue)
    throw Error("Insufficient test GEN. Use the Studio faucet.");
  if (
    user !== who ||
    (p &&
      (BigInt(await p.request({ method: "eth_chainId" })) !== 61999n ||
        (await p.request({ method: "eth_accounts" }))[0]?.toLowerCase() !==
          who.toLowerCase()))
  )
    throw Error("Wallet changed. Reconnect.");
  if (
    !confirm(
      fn +
        " " +
        args[0] +
        " on Studionet? Public record. Consensus deposit: " +
        Number(fees.feeValue) / 1e18 +
        " test GEN.",
    )
  )
    return notice("Submission canceled.");
  notice("Awaiting signature and broadcast…");
  const hash = await c.writeContract({
    address,
    functionName: fn,
    args,
    value: 0n,
    leaderOnly: false,
    fees,
  });
  const t = { hash, who, id: args[0], fn, status: "SUBMITTED" };
  recent.unshift(t);
  remember();
  await track(t);
}
$("plan").onclick = () =>
  run(async () => {
    const id = $("name").value.trim(),
      cap = +$("capacity").value;
    if (
      !/^[A-Za-z0-9]{1,32}$/.test(id) ||
      !Number.isInteger(cap) ||
      cap < 1 ||
      cap > 100
    )
      throw Error("Use an alphanumeric ID and capacity from 1 to 100.");
    const rows = items.map(([n, v, s]) => [n.trim(), v, s.trim()]);
    if (
      rows.length < 2 ||
      rows.some(
        ([n, v, s]) => !n || !s || !Number.isInteger(v) || v < 1 || v > cap,
      ) ||
      new Set(rows.map((x) => x[0].toLowerCase())).size !== rows.length
    )
      throw Error(
        "Use 2–8 unique names, complete labels and whole units within capacity.",
      );
    if (!user) return wallet();
    await send("arrange", [id, cap, JSON.stringify(rows)]);
  });
const params = new URLSearchParams(location.search);
if (params.has("studio")) lookup(params.get("studio"), params.get("id"));
document.getElementById("help").onclick =
  document.getElementById("guide").onclick;
