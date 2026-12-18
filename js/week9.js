(async () => {
  "use strict";
  const { $, on } = Lesson,
    C = ExtendedCore;
  let D;
  try {
    D = await C.data("selfsupervised");
  } catch (e) {
    Lesson.fail(e);
    return;
  }
  let mask = new Set([18, 19, 26, 27, 34, 35, 42, 43]),
    contrast = 0;
  function signal() {
    const mode = $("learningSignal").value,
      flow = {
        supervised: [
          ["Input", "Digit image"],
          ["Target", "Human-provided digit identity"],
          ["Objective", "Predict identity"],
        ],
        masked: [
          ["Input", "Image with hidden pixels"],
          ["Target", "Original hidden pixel values"],
          ["Objective", "Predict the hidden values"],
        ],
        cluster: [
          ["Input", "Image features or learned code"],
          ["Target", "No supplied reference class"],
          ["Objective", "Group according to a clustering criterion"],
        ],
      }[mode];
    $("signalFlow").innerHTML = flow
      .map(([a, b]) => `<article><strong>${a}</strong><p>${b}</p></article>`)
      .join("");
    $("learningSignalResult").textContent =
      mode === "masked"
        ? "The clean observation supplies a target for every hidden pixel. Human digit names are not needed for this pretext task."
        : "A learned representation can later be used in another task, whose evaluation must match that task.";
  }
  function masked() {
    const original = D.examples[0],
      inp = original.map((v, i) => (mask.has(i) ? 0 : v)),
      pred = C.denseModel(inp, D.masked_model);
    C.imageGrid("maskImages", [
      ["Original clean image", original],
      ["Model reconstruction", pred],
    ]);
    const figure = document.createElement("figure"),
      grid = document.createElement("div"),
      caption = document.createElement("figcaption");
    grid.className = "ex-pixels";
    original.forEach((v, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute(
        "aria-label",
        `Pixel row ${Math.floor(i / 8) + 1}, column ${(i % 8) + 1}; ${mask.has(i) ? "masked" : "visible"}`,
      );
      b.setAttribute("aria-pressed", String(mask.has(i)));
      b.style.background = mask.has(i)
        ? "#c86bae"
        : `rgb(${v * 255},${v * 255},${v * 255})`;
      b.onclick = () => {
        mask.has(i) ? mask.delete(i) : mask.add(i);
        masked();
        $("maskImages").querySelectorAll(".ex-pixels button")[i]?.focus();
      };
      grid.append(b);
    });
    caption.textContent =
      "Select pixels to toggle their mask. Pink cells are set to zero for the model.";
    figure.append(grid, caption);
    $("maskImages").prepend(figure);
    $("maskResult").textContent = mask.size
      ? `${mask.size} hidden pixels; masked-pixel MSE = ${C.fmt(C.mean([...mask].map((i) => (pred[i] - original[i]) ** 2)))}. Output is calculated with the stored trained weights on your current mask.`
      : "No pixels are hidden. Masked-pixel error is undefined. Select at least one pixel.";
  }
  function contrastive() {
    const t = contrast / 4,
      p = [
        [-1 + t * 0.7, 0.4],
        [1 - t * 0.7, 0.5],
        [-1.4, 1.8],
        [1.5, -1.2],
        [0.5, 1.9],
      ];
    $("contrastPlot").innerHTML = C.scatter(p, [0, 0, 1, 2, 3], {
      axes: [
        "Illustrated latent coordinate 1",
        "Illustrated latent coordinate 2",
      ],
    });
    $("contrastResult").textContent =
      `Illustration step ${contrast + 1} / 5. Cyan points represent related views and move closer as the illustrated objective is minimised. Other colours represent unrelated examples. A real model learns transformations across many pairs; this animation shows the intended relationship only.`;
    $("contrastStep").disabled = contrast === 4;
  }
  function augmentation() {
    const kind = $("augmentation").value,
      x = D.examples[1],
      r = C.random(81),
      out =
        kind === "rotate"
          ? [...x].reverse()
          : x.map((v) =>
              Math.max(
                0,
                Math.min(
                  1,
                  kind === "noise" ? v + C.normal(r) * 0.12 : v * 0.8 + 0.1,
                ),
              ),
            );
    C.imageGrid("augmentationImages", [
      ["Original image", x],
      ["Transformed image", out],
    ]);
    $("augmentationResult").textContent =
      kind === "rotate"
        ? "A 180° rotation can alter digit meaning. Decide whether this transformation is valid for your intended task before declaring a positive pair."
        : "This transformation may preserve digit identity at this strength. Check actual examples and the task’s assumptions instead of assuming all augmentations are harmless.";
  }
  function representations() {
    const reps = D.representations;
    for (const [id, key] of [
      ["reprRaw", "raw"],
      ["reprAe", "ae"],
      ["reprMasked", "masked"],
    ])
      $(id).innerHTML = C.scatter(reps[key].plot, D.y, {
        axes: ["Plotting PC1", "Plotting PC2"],
      });
    $("representationReport").innerHTML = C.table(
      "Held-out downstream evaluation · same test observations, k = 10",
      [
        "Representation",
        "ARI against digit identity",
        "Silhouette in its own space",
        "Partition silhouette in common raw space",
      ],
      Object.entries(reps)
        .map(([key, r]) => [
          key,
          C.fmt(r.ari),
          C.fmt(r.silhouette),
          C.fmt(r.raw_silhouette),
        ])
        .concat([["Provenance", D.provenance, "", ""]]),
    );
  }
  on(["learningSignal"], signal, "change");
  $("maskReset").onclick = () => {
    mask = new Set([18, 19, 26, 27, 34, 35, 42, 43]);
    masked();
  };
  $("maskPattern").onclick = () => {
    mask = new Set(Array.from({ length: 16 }, (_, i) => i + 24));
    masked();
  };
  $("contrastStep").onclick = () => {
    contrast = Math.min(4, contrast + 1);
    contrastive();
  };
  $("contrastReset").onclick = () => {
    contrast = 0;
    contrastive();
  };
  on(["augmentation"], augmentation, "change");
  signal();
  masked();
  contrastive();
  augmentation();
  representations();
})();
