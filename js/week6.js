(async () => {
  "use strict";
  const { $, on } = Lesson,
    C = ExtendedCore;
  let E, R;
  try {
    [E, R] = await Promise.all([C.data("embeddings"), C.data("manifold")]);
  } catch (e) {
    Lesson.fail(e);
    return;
  }
  let selected = 0;
  function manifold() {
    const a = (Number($("manifoldTurn").value) * Math.PI) / 180;
    const p = R.X.map((v) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1]]);
    $("manifoldPlot").innerHTML = C.scatter(
      p,
      R.t.map((t) => Math.floor(t) % 10),
      { axes: ["Rotated horizontal coordinate", "Height"] },
    );
    $("manifoldResult").textContent =
      "These are the same 150 observations on a rolled sheet viewed at " +
      $("manifoldTurn").value +
      "°. Rotation changes the projection, not their identities or distances along the surface.";
  }
  function render() {
    const d = E[$("embeddingDataset").value],
      f = d.fits[$("embeddingSetting").value + "_" + $("embeddingSeed").value];
    selected = Math.min(selected, d.X.length - 1);
    const neighbours = C.nearest(d.X, selected),
      shared = {
        selected,
        neighbours,
        interactive: true,
        axes: ["Embedding coordinate 1", "Embedding coordinate 2"],
      };
    const views = {
      neighbourOriginal: d.pca,
      neighbourEmbedding: f.umap,
      tsnePlot: f.tsne,
      umapPlot: f.umap,
      comparePca: d.pca,
      compareTsne: f.tsne,
      compareUmap: f.umap,
    };
    for (const [id, p] of Object.entries(views)) {
      $(id).innerHTML = C.scatter(p, d.y, shared);
      C.pointEvents(id, (i) => {
        selected = i;
        render();
      });
    }
    const overlap = (p) =>
      C.nearest(p, selected).filter((i) => neighbours.includes(i)).length;
    $("neighbourResult").textContent =
      `Observation ${selected + 1}. Its original ten nearest neighbours are outlined in white. Among the map’s ten nearest neighbours, ${overlap(d.pca)} match in PCA, ${overlap(f.tsne)} in t-SNE and ${overlap(f.umap)} in UMAP. Colour uses reference labels after fitting.`;
    $("tsneResult").textContent =
      `Complete stored t-SNE fit · perplexity ${f.perplexity} · seed ${f.seed} · 700 iterations · random initialisation. Original-space highlighted neighbours remain fixed across the views.`;
    $("umapResult").textContent =
      `Complete stored UMAP fit · n_neighbors ${f.neighbours} · min_dist ${f.min_dist} · seed ${f.seed}. Coordinate scales differ across methods; axes have no original feature units.`;
    $("embeddingReport").innerHTML = C.table(
      "Trustworthiness at 10 neighbours · 1 means no unexpected neighbours in this measure",
      ["Method", "Trustworthiness"],
      [
        ["PCA", C.fmt(d.pca_trust)],
        ["t-SNE", C.fmt(f.tsne_trust)],
        ["UMAP", C.fmt(f.umap_trust)],
        ["Sample size", d.X.length],
        ["Provenance", d.provenance],
      ],
    );
    Lesson.menus.sync();
  }
  on(["manifoldTurn"], manifold);
  on(
    ["embeddingDataset", "embeddingSetting", "embeddingSeed"],
    () => {
      selected = 0;
      render();
    },
    "change",
  );
  manifold();
  render();
})();
