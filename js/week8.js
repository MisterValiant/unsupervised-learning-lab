(async () => {
  "use strict";
  const { $, on } = Lesson,
    C = ExtendedCore;
  let D;
  try {
    D = await C.data("autoencoders");
  } catch (e) {
    Lesson.fail(e);
    return;
  }
  let stage = 0;
  const stages = [
    ["Input", "64 normalised image intensities"],
    ["Encoder", "Learned weighted transformation"],
    ["Bottleneck", "A small vector of tanh activations"],
    ["Decoder", "Learned transformation back to 64 intensities"],
    ["Loss", "Compare reconstruction with the clean target"],
  ];
  function architecture() {
    $("aeArchitecture").innerHTML = stages
      .map(
        (s, i) =>
          `<article class="${i === stage ? "is-active" : ""}"><strong>${i + 1} · ${s[0]}</strong><p>${s[1]}</p></article>`,
      )
      .join("");
    $("aeArchitectureResult").textContent =
      stages[stage].join(". ") +
      ". Training backpropagates the loss through both decoder and encoder.";
  }
  function render() {
    const k = $("aeBottleneck").value,
      i = Number($("aeExample").value),
      m = D.models[k],
      noisy = Number($("aeNoise").value) > 0;
    C.imageGrid("aeImages", [
      ["Clean held-out input", D.examples[i]],
      ["Model input", noisy ? m.noisy[i] : D.examples[i]],
      [`${k}-unit reconstruction`, noisy ? m.noisy_vanilla[i] : m.clean[i]],
    ]);
    $("aeImageResult").textContent =
      `Digit ${D.truth[i]} · ${k} bottleneck units. Held-out example ${i + 1}. MSE ${C.fmt(C.mean(D.examples[i].map((v, j) => (v - (noisy ? m.noisy_vanilla[i][j] : m.clean[i][j])) ** 2)))}. ${D.provenance}`;
    C.imageGrid("denoiseImages", [
      ["Clean target", D.examples[i]],
      ["Corrupted input", m.noisy[i]],
      ["Vanilla reconstruction", m.noisy_vanilla[i]],
      ["Denoising reconstruction", m.denoised[i]],
    ]);
    $("denoiseResult").textContent =
      "Both networks use " +
      k +
      " bottleneck units. The denoising model trained on Gaussian-corrupted inputs (σ = 0.3) with clean targets. Displayed model outputs come from completed training; changing settings selects the corresponding model.";
    $("aeLossPlot").innerHTML = C.chart(
      [
        { name: "Training MSE", values: m.loss },
        { name: "Validation MSE", values: m.validation },
      ],
      { xlabel: "Epoch index", ylabel: "Reconstruction MSE" },
    );
    errors();
    Lesson.menus.sync();
  }
  function loss() {
    const x = [0.2, 0.6, 0.9],
      p = [0.3, 0.5, Number($("reconstructValue").value)],
      sq = x.map((v, i) => (v - p[i]) ** 2);
    $("mseResult").textContent =
      `Input [${x.join(", ")}], reconstruction [${p.map((v) => C.fmt(v, 2)).join(", ")}]. Squared differences [${sq.map((v) => C.fmt(v, 4)).join(", ")}]. MSE = ${C.fmt(C.mean(sq), 4)}. Each feature contributes before averaging.`;
  }
  function errors() {
    const m = D.models[$("aeBottleneck").value],
      t = Number($("aeThreshold").value),
      f = m.errors.map((v) => v > t),
      tp = f.filter((v, i) => v && D.eval_truth[i]).length,
      fp = f.filter((v, i) => v && !D.eval_truth[i]).length,
      normal = m.errors.filter((_, i) => !D.eval_truth[i]),
      unseen = m.errors.filter((_, i) => D.eval_truth[i]),
      cal = [...m.calibration_errors].sort((a, b) => a - b),
      cal95 = cal[Math.ceil(0.95 * cal.length) - 1];
    $("aeErrorPlot").innerHTML = C.chart(
      [
        {
          name: "Sorted normal-test reconstruction errors",
          values: normal.sort((a, b) => a - b),
        },
        {
          name: "Sorted unfamiliar-digit reconstruction errors",
          values: unseen.sort((a, b) => a - b),
        },
      ],
      {
        xlabel: "Sorted observation rank within each group",
        ylabel: "MSE",
        threshold: t,
      },
    );
    $("aeErrorResult").textContent =
      `Flag when MSE > ${C.fmt(t)}. ${tp} unfamiliar digit(s) flagged; ${fp} normal-test digit(s) flagged. Calibration-set 95th-percentile threshold is ${C.fmt(cal95)}. Use calibration evidence before choosing a threshold and keep test outcomes for evaluation. This unfamiliar-digit example can reconstruct anomalies well, demonstrating a detector limitation.`;
  }
  $("aeArchitectureNext").onclick = () => {
    stage = (stage + 1) % stages.length;
    architecture();
  };
  on(["aeBottleneck", "aeExample", "aeNoise"], render, "change");
  on(["reconstructValue"], loss);
  on(["aeThreshold"], errors);
  architecture();
  render();
  loss();
})();
