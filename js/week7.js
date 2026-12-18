(async () => {
  "use strict";
  const { $, on } = Lesson,
    C = ExtendedCore;
  let D;
  try {
    D = await C.data("anomalies");
  } catch (e) {
    Lesson.fail(e);
    return;
  }
  let selected = 140,
    split = 0;
  function type() {
    const kind = $("anomalyType").value,
      r = C.random(2),
      v = Array.from(
        { length: 60 },
        (_, i) => 2 + Math.sin(i / 5) + C.normal(r) * 0.1,
      );
    if (kind === "point") v[30] = 6;
    if (kind === "context") v[23] = 3.3;
    if (kind === "collective") for (let i = 25; i < 38; i++) v[i] = 2;
    $("anomalyTypePlot").innerHTML = C.chart(
      [
        { name: "Observed readings", values: v },
        {
          name: "Expected seasonal pattern",
          values: v.map((_, i) => 2 + Math.sin(i / 5)),
        },
      ],
      { xlabel: "Time", ylabel: "Reading" },
    );
    $("anomalyTypeResult").textContent = {
      point: "One extreme reading is unusual individually.",
      context:
        "The marked deviation has an ordinary overall magnitude, but appears when the expected seasonal baseline is low.",
      collective:
        "A long flat run can be unusual as a sequence even though each value is within the ordinary range.",
    }[kind];
  }
  function isolation() {
    const r = C.random(91);
    let ids = D.X.map((_, i) => i),
      bounds = [];
    for (let s = 0; s < split && ids.length > 1; s++) {
      const feature = Math.floor(r() * 2),
        values = ids.map((i) => D.X[i][feature]),
        lo = Math.min(...values),
        hi = Math.max(...values);
      if (hi - lo < 1e-10) continue;
      const cut = lo + r() * (hi - lo),
        side = D.X[140][feature] <= cut;
      ids = ids.filter((i) => D.X[i][feature] <= cut === side);
      bounds.push(
        `feature ${feature + 1} ${side ? "≤" : ">"} ${C.fmt(cut, 2)}`,
      );
    }
    $("isolationPlot").innerHTML = C.scatter(
      D.X,
      D.X.map((_, i) => (ids.includes(i) ? 0 : 1)),
      { selected: 140, neighbours: ids },
    );
    $("isolationResult").textContent =
      `${bounds.length} random split(s). ${ids.length} observation(s) remain with observation 141. ${bounds.join("; ")}. The highlighted cell membership is one path, not an Isolation Forest score.`;
    $("isolationNext").disabled = ids.length <= 1 || split >= 20;
  }
  function lof() {
    const k = Number($("lofNeighbours").value),
      neighbours = C.nearest(D.X, selected, k);
    $("lofPlot").innerHTML = C.scatter(D.X, D.y, {
      selected,
      neighbours,
      interactive: true,
    });
    C.pointEvents("lofPlot", (i) => {
      selected = i;
      lof();
    });
    $("lofResult").textContent =
      `Observation ${selected + 1}, LOF ${C.fmt(D.lof[k][selected])} at ${k} neighbours. Its ${k} nearest neighbours are outlined. LOF compares reachability densities, so this diagram alone is not the full score calculation.`;
    detection();
  }
  function detection() {
    const k = Number($("lofNeighbours").value),
      scores = $("anomalyDetector").value === "lof" ? D.lof[k] : D.iforest,
      budget = Number($("reviewBudget").value),
      sorted = [...scores].sort((a, b) => a - b),
      t =
        sorted[Math.max(0, Math.ceil((1 - budget / 100) * scores.length) - 1)],
      flags = scores.map((s) => (s > t ? 1 : 0)),
      tp = flags.filter((v, i) => v && D.y[i]).length,
      fp = flags.filter((v, i) => v && !D.y[i]).length,
      fn = D.y.filter((v, i) => v && !flags[i]).length;
    $("anomalyPlot").innerHTML = C.scatter(D.X, flags);
    $("anomalyMetrics").innerHTML = C.table(
      "Synthetic evaluation reference · pink = flagged",
      ["Measure", "Value"],
      [
        ["Threshold; flag when score > threshold", C.fmt(t)],
        [
          "True positive / false positive / false negative",
          `${tp} / ${fp} / ${fn}`,
        ],
        ["Precision", tp + fp ? C.fmt(tp / (tp + fp)) : "Undefined: no flags"],
        ["Recall", C.fmt(tp / (tp + fn))],
        ["Provenance", D.provenance],
      ],
    );
    $("anomalyResult").textContent =
      `${flags.reduce((a, b) => a + b, 0)} / ${scores.length} observations flagged. Ties can change the exact review percentage. An injected point may overlap normal data. Without trustworthy labels, investigate stability, expert review and the workload associated with flags.`;
  }
  function signal() {
    const r = C.random(7),
      expected = Array.from({ length: 90 }, (_, i) => 3 + Math.sin(i / 5)),
      observed = expected.map(
        (v, i) =>
          v + C.normal(r) * 0.2 + (i === 30 ? 3.8 : 0) + (i > 64 ? 1.9 : 0),
      ),
      residual = observed.map((v, i) => Math.abs(v - expected[i])),
      threshold = Number($("signalThreshold").value);
    $("signalPlot").innerHTML = C.chart(
      [{ name: "Absolute deviation from seasonal baseline", values: residual }],
      { xlabel: "Time", ylabel: "Absolute deviation", threshold },
    );
    $("signalResult").textContent =
      `${residual.filter((x) => x > threshold).length} readings exceed ${threshold}. A single spike and a later level shift can both trigger flags. Here the seasonal baseline is known from the generator; a deployed model must estimate it from past training data.`;
  }
  on(["anomalyType"], type, "change");
  $("isolationNext").onclick = () => {
    split++;
    isolation();
  };
  $("isolationReset").onclick = () => {
    split = 0;
    isolation();
  };
  on(["lofNeighbours"], lof);
  on(["anomalyDetector"], detection, "change");
  on(["reviewBudget"], detection);
  on(["signalThreshold"], signal);
  type();
  isolation();
  lof();
  signal();
})();
