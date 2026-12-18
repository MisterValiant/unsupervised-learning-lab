(() => {
  "use strict";
  const { $, on } = Lesson,
    C = ExtendedCore,
    items = ["Milk", "Bread", "Eggs", "Butter"];
  const defaults = [
    ["Milk", "Bread"],
    ["Milk", "Eggs"],
    ["Bread", "Butter"],
    ["Milk", "Bread", "Eggs"],
    ["Bread"],
    ["Milk", "Bread", "Butter"],
    ["Eggs", "Butter"],
    ["Bread", "Eggs"],
  ];
  let baskets = defaults.map((a) => new Set(a)),
    level = 1;
  const key = (a) => [...a].sort().join(" + "),
    count = (a) => baskets.filter((b) => a.every((v) => b.has(v))).length;
  function combinations(values, k) {
    if (k === 0) return [[]];
    return values.flatMap((v, i) =>
      combinations(values.slice(i + 1), k - 1).map((a) => [v, ...a]),
    );
  }
  function apriori(min) {
    let previous = items.map((v) => [v]),
      levels = [],
      all = [];
    for (let k = 1; previous.length && k <= items.length; k++) {
      const candidates =
        k === 1
          ? previous
          : combinations(items, k).filter((a) =>
              combinations(a, k - 1).every((sub) =>
                previous.some((p) => key(p) === key(sub)),
              ),
            );
      const rows = candidates.map((a) => ({
        items: a,
        count: count(a),
        keep: count(a) >= min,
      }));
      levels.push(rows);
      previous = rows.filter((r) => r.keep).map((r) => r.items);
      all.push(...rows.filter((r) => r.keep));
    }
    return { levels, all };
  }
  function fpMine(transactions, min) {
    const patterns = [];
    function mine(paths, suffix) {
      const counts = new Map();
      paths.forEach(([arr, n]) =>
        arr.forEach((x) => counts.set(x, (counts.get(x) || 0) + n)),
      );
      const frequent = [...counts]
        .filter(([, n]) => n >= min)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const order = frequent.map(([v]) => v),
        root = { name: "Root", count: 0, children: new Map() },
        nodes = new Map();
      paths.forEach(([arr, n]) => {
        let node = root;
        order
          .filter((x) => arr.includes(x))
          .forEach((x) => {
            if (!node.children.has(x)) {
              const next = {
                name: x,
                count: 0,
                children: new Map(),
                parent: node,
              };
              node.children.set(x, next);
              if (!nodes.has(x)) nodes.set(x, []);
              nodes.get(x).push(next);
            }
            node = node.children.get(x);
            node.count += n;
          });
      });
      for (const [item, n] of [...frequent].reverse()) {
        patterns.push({ items: [item, ...suffix], count: n });
        const conditional = (nodes.get(item) || [])
          .map((node) => {
            const prefix = [];
            let p = node.parent;
            while (p && p.name !== "Root") {
              prefix.unshift(p.name);
              p = p.parent;
            }
            return [prefix, node.count];
          })
          .filter(([a]) => a.length);
        if (conditional.length) mine(conditional, [item, ...suffix]);
      }
      return { root, nodes };
    }
    const tree = mine(
      transactions.map((a) => [[...a], 1]),
      [],
    );
    return { ...tree, patterns };
  }
  function treeHtml(node) {
    return (
      "<ul>" +
      [...node.children.values()]
        .map(
          (c) =>
            "<li>" + C.escape(c.name) + " · " + c.count + treeHtml(c) + "</li>",
        )
        .join("") +
      "</ul>"
    );
  }
  function editor() {
    const left = $("ruleLeft").value,
      right = $("ruleRight").value,
      node = $("basketEditor");
    node.innerHTML = "";
    baskets.forEach((b, i) => {
      const a = document.createElement("article");
      a.className =
        "ex-basket" + (b.has(left) && b.has(right) ? " is-match" : "");
      const h = document.createElement("strong");
      h.textContent = "Transaction " + (i + 1);
      a.append(h);
      items.forEach((item) => {
        const label = document.createElement("label"),
          input = document.createElement("input");
        input.type = "checkbox";
        input.checked = b.has(item);
        input.onchange = () => {
          input.checked ? b.add(item) : b.delete(item);
          render(false);
        };
        label.append(input, document.createTextNode(item));
        a.append(label);
      });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove basket";
      remove.disabled = baskets.length === 1;
      remove.onclick = () => {
        baskets.splice(i, 1);
        render();
      };
      a.append(remove);
      node.append(a);
    });
  }
  function render(rebuild = true) {
    const left = $("ruleLeft").value,
      right = $("ruleRight").value,
      n = baskets.length,
      a = count([left]),
      b = count([right]),
      joint = count([left, right]),
      min = Math.ceil((Number($("minSupport").value) / 100) * n - 1e-9),
      ap = apriori(min),
      fp = fpMine(baskets, min);
    if (rebuild) editor();
    else
      document
        .querySelectorAll(".ex-basket")
        .forEach((el, i) =>
          el.classList.toggle(
            "is-match",
            baskets[i].has(left) && baskets[i].has(right),
          ),
        );
    $("basketStatus").textContent =
      `${n} transactions. Edit item checkboxes to update all counts, rules and mining outputs. Minimum support count = ${min}.`;
    $("basketCounts").innerHTML = C.table(
      "Direct transaction counts",
      ["Quantity", "Count"],
      [
        [left, a],
        [right, b],
        [left + " and " + right, joint],
        ["All transactions", n],
      ],
    );
    $("basketPlot").innerHTML = C.chart(
      [{ name: "Antecedent, consequent, both", values: [a, b, joint] }],
      {
        xlabel: "0 = antecedent; 1 = consequent; 2 = both",
        ylabel: "Transaction count",
      },
    );
    if (left === right) {
      $("ruleMetrics").innerHTML = "";
      $("ruleInterpretation").textContent =
        "Choose different items. Antecedent and consequent must be disjoint.";
    } else {
      const support = joint / n,
        confidence = a ? joint / a : NaN,
        lift = a && b ? confidence / (b / n) : NaN;
      $("ruleMetrics").innerHTML =
        C.metric("Support", C.fmt(support), `${joint} / ${n}`) +
        C.metric("Confidence", C.fmt(confidence), `${joint} / ${a}`) +
        C.metric("Lift", C.fmt(lift), `confidence / (${b} / ${n})`);
      $("ruleInterpretation").textContent = Number.isFinite(lift)
        ? `${left} → ${right}: ${C.fmt(support * 100, 1)}% of baskets contain both. ${C.fmt(confidence * 100, 1)}% of ${left} baskets contain ${right}. Lift ${C.fmt(lift)} means the consequent is ${C.fmt(lift)} times as prevalent among antecedent baskets as overall. ${lift > 1 ? "Positive co-occurrence." : lift < 1 ? "Negative co-occurrence." : "No difference from the overall rate."} This does not establish causation.`
        : "Confidence or lift is undefined because a required item count is zero.";
    }
    level = Math.min(level, Math.max(1, ap.levels.length));
    const rows = ap.levels[level - 1] || [];
    $("aprioriTable").innerHTML = C.table(
      `Apriori level ${level} · candidate counts`,
      ["Itemset", "Count", "Frequent?"],
      rows.map((r) => [key(r.items), r.count, r.keep ? "Retain" : "Prune"]),
    );
    $("aprioriResult").textContent =
      `Minimum count ${min}. ${rows.length} candidate(s) inspected at this level. Candidates at later levels require all their immediate subsets to be frequent.`;
    $("aprioriNext").disabled = level >= ap.levels.length;
    $("fpTree").innerHTML =
      "<p>Root · frequent items ordered by descending support</p>" +
      treeHtml(fp.root);
    const suffix = $("fpSuffix").value,
      paths = (fp.nodes.get(suffix) || []).map((node) => {
        const prefix = [];
        let p = node.parent;
        while (p && p.name !== "Root") {
          prefix.unshift(p.name);
          p = p.parent;
        }
        return [prefix.join(" → ") || "(empty prefix)", node.count];
      });
    $("fpConditional").innerHTML = C.table(
      "Conditional pattern base for " + suffix,
      ["Prefix path", "Path count"],
      paths.length ? paths : [["No retained paths", 0]],
    );
    const leftSet = ap.all.map((r) => key(r.items) + ":" + r.count).sort(),
      rightSet = fp.patterns.map((r) => key(r.items) + ":" + r.count).sort();
    $("frequentComparison").innerHTML = C.table(
      "Frequent patterns from independent Apriori and FP-Growth implementations",
      ["Itemset", "Apriori count", "FP-Growth count"],
      ap.all
        .map((r) => [
          key(r.items),
          r.count,
          fp.patterns.find((p) => key(p.items) === key(r.items))?.count ??
            "Missing",
        ])
        .concat([
          [
            "Agreement",
            JSON.stringify(leftSet) === JSON.stringify(rightSet)
              ? "Identical frequent patterns"
              : "Mismatch detected",
            "",
          ],
        ]),
    );
    Lesson.menus.sync();
  }
  on(["ruleLeft", "ruleRight", "fpSuffix"], () => render(), "change");
  on(["minSupport"], () => {
    level = 1;
    render();
  });
  $("addTransaction").onclick = () => {
    baskets.push(new Set());
    render();
  };
  $("resetTransactions").onclick = () => {
    baskets = defaults.map((a) => new Set(a));
    level = 1;
    render();
  };
  $("reverseRule").onclick = () => {
    const a = $("ruleLeft").value;
    $("ruleLeft").value = $("ruleRight").value;
    $("ruleRight").value = a;
    render();
  };
  $("aprioriNext").onclick = () => {
    level++;
    render();
  };
  $("aprioriReset").onclick = () => {
    level = 1;
    render();
  };
  render();
  window.BasketLab = { apriori, fpMine };
})();
