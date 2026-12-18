(async () => {
  "use strict";
  const { $, on } = Lesson,
    C = ExtendedCore;
  let dataset;
  try {
    dataset = await C.data("pca");
  } catch (e) {
    Lesson.fail(e);
    return;
  }
  const rng = C.random(41),
    cloud = Array.from({ length: 55 }, () => {
      const x = C.normal(rng);
      return [x, 0.8 * x + C.normal(rng) * 0.35];
    });
  function dimensions() {
    const n = Number($("noiseDims").value),
      r = C.random(9),
      X = cloud.map((p) =>
        p.concat(Array.from({ length: n }, () => C.normal(r))),
      );
    const d = X.slice(1)
      .map((p) => C.distance(p, X[0]))
      .sort((a, b) => a - b);
    $("dimensionPlot").innerHTML = C.chart(
      [{ name: "Sorted distances from observation 1", values: d }],
      { xlabel: "Distance rank", ylabel: "Euclidean distance" },
    );
    $("dimensionResult").textContent =
      `${2 + n} features. Nearest distance ${C.fmt(d[0])}; farthest ${C.fmt(d.at(-1))}; ratio ${C.fmt(d[0] / d.at(-1))}. Extra features are independent seeded noise with comparable scale.`;
  }
  function selection() {
    const d = dataset.iris_standard,
      extract = $("featureMethod").value === "extraction";
    $("featureTable").innerHTML = C.table(
      "First five observations · original columns versus transformed scores",
      extract
        ? ["Observation", "PC1 score", "PC2 score"]
        : ["Observation", d.names[0], d.names[1]],
      d.raw
        .slice(0, 5)
        .map((p, i) => [
          i + 1,
          ...(extract ? d.scores[i] : p).slice(0, 2).map((v) => C.fmt(v)),
        ]),
    );
    $("featureResult").textContent = extract
      ? "Extraction creates component scores from weighted combinations of all four prepared measurements."
      : "Selection retains two original measurement columns; their units and names remain meaningful.";
  }
  function projection() {
    const a = (Number($("projectionAngle").value) * Math.PI) / 180,
      v = [Math.cos(a), Math.sin(a)],
      scores = cloud.map((p) => p[0] * v[0] + p[1] * v[1]),
      m = C.mean(scores),
      variance =
        (C.mean(scores.map((x) => (x - m) ** 2)) * scores.length) /
        (scores.length - 1),
      p = cloud.map((x, i) => [scores[i] * v[0], scores[i] * v[1]]);
    $("projectionPlot").innerHTML = C.scatter(
      cloud.concat(p),
      cloud.map(() => 0).concat(p.map(() => 1)),
      {
        line: [v.map((x) => x * -3), v.map((x) => x * 3)],
        axes: ["Centred feature 1", "Centred feature 2"],
      },
    );
    const curve = Array.from({ length: 181 }, (_, i) => {
      const t = (i * Math.PI) / 180,
        z = cloud.map((p) => p[0] * Math.cos(t) + p[1] * Math.sin(t)),
        mean = C.mean(z);
      return z.reduce((s, x) => s + (x - mean) ** 2, 0) / (z.length - 1);
    });
    $("varianceAngle").innerHTML = C.chart(
      [{ name: "Sample variance for each angle", values: curve }],
      { xlabel: "Projection angle (degrees)", ylabel: "Retained variance" },
    );
    $("projectionResult").textContent =
      `At ${$("projectionAngle").value}°, sample variance is ${C.fmt(variance)}. Cyan points are original centred observations; pink points are their orthogonal projections. The greatest-variance direction is near ${curve.indexOf(Math.max(...curve))}°.`;
  }
  let step = 0;
  const steps = [
    "These observations form the centred data matrix below. Each column mean is zero.",
    "Multiply the transposed centred matrix by the centred matrix, then divide by two to obtain the sample covariance.",
    "The two perpendicular unit directions have eigenvalues two and zero. Only the first direction contains variation.",
    "Project each observation onto the first direction to get its score. One component retains all variance in this collinear example.",
    "SVD gives first singular value two. Squaring it and dividing by n − 1 gives the same first covariance eigenvalue.",
  ];
  function covariance() {
    $("covarianceResult").textContent =
      `Step ${step + 1} / ${steps.length}. ${steps[step]}`;
    $("covarianceResult").append($("mathCovariance" + step).content.cloneNode(true));
    $("covarianceStep").disabled = step === steps.length - 1;
  }
  function variance() {
    const target = Number($("varianceTarget").value),
      ratios = [50, 30, 20],
      cumulative = [50, 80, 100],
      k = cumulative.findIndex((x) => x >= target) + 1;
    $("variancePlot").innerHTML = C.chart(
      [
        { name: "Component variance (%)", values: ratios },
        { name: "Cumulative variance (%)", values: cumulative },
      ],
      {
        xlabel: "Component index (0 = PC1)",
        ylabel: "Explained variance (%)",
        threshold: target,
      },
    );
    $("varianceResult").textContent =
      `Total eigenvalue sum = 10. Ratios = 5/10, 3/10, 2/10. Minimum ${k} component(s) retain at least ${target}%. First two retain 80%.`;
  }
  function pca() {
    const d = dataset[$("pcaDataset").value + "_" + $("pcaScaling").value],
      n = d.names.length,
      input = $("pcaComponents");
    input.max = n;
    if (Number(input.value) > n) input.value = n;
    $("pcaComponentsValue").textContent = input.value;
    const k = Number(input.value),
      variant = d.variants[k - 1],
      retained = d.ratio.slice(0, k).reduce((a, b) => a + b, 0);
    $("pcaPlot").innerHTML = C.scatter(
      d.scores.map((p) => [p[0], k > 1 ? p[1] : 0]),
      d.y,
      {
        axes: [
          "PC1 score",
          k > 1 ? "PC2 score" : "Second coordinate fixed at 0",
        ],
      },
    );
    $("pcaReconstruction").innerHTML = C.scatter(
      d.prepared.map((p) => p.slice(0, 2)).concat(variant.reconstructed),
      d.y.map(() => 0).concat(d.y.map(() => 1)),
      { axes: ["Prepared feature 1", "Prepared feature 2"] },
    );
    $("pcaReport").innerHTML = C.table(
      "Actual PCA and K-means fits · k = 3 · fixed seed 41",
      ["Measure", "Value"],
      [
        ["Retained variance", C.fmt(retained * 100, 1) + "%"],
        ["Reconstruction MSE in prepared space", C.fmt(variant.mse)],
        ["Silhouette in retained component space", C.fmt(variant.silhouette)],
        [
          "Original partition silhouette in original prepared space",
          C.fmt(d.original_silhouette),
        ],
        [
          "Reduced partition silhouette in original prepared space",
          C.fmt(variant.common_silhouette),
        ],
        ["ARI versus original-feature clustering", C.fmt(variant.ari)],
        ["Reconstruction legend", "Cyan = original; pink = reconstructed"],
        ["Provenance", d.provenance],
      ],
    );
    Lesson.menus.sync();
  }
  on(["noiseDims"], dimensions);
  on(["featureMethod"], selection, "change");
  on(["projectionAngle"], projection);
  on(["varianceTarget"], variance);
  on(["pcaDataset", "pcaScaling"], pca, "change");
  on(["pcaComponents"], pca);
  $("covarianceStep").onclick = () => {
    step = Math.min(step + 1, steps.length - 1);
    covariance();
  };
  $("covarianceReset").onclick = () => {
    step = 0;
    covariance();
  };
  dimensions();
  selection();
  projection();
  covariance();
  variance();
  pca();
})();
