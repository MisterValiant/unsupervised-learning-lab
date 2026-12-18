(async () => {
  "use strict";
  const { $, on } = Lesson,
    C = ExtendedCore;
  let D;
  try {
    D = await C.data("recommendations");
  } catch (e) {
    Lesson.fail(e);
    return;
  }
  let ratings = D.ratings.map((r) => r.slice()),
    order = ["A", "B", "C", "D", "E", "F", "G"],
    relevant = new Set(["B", "D", "F", "G"]);
  const cosine = (a, b) => {
    const norm = Math.sqrt(
      a.reduce((s, v) => s + v * v, 0) * b.reduce((s, v) => s + v * v, 0),
    );
    return norm ? a.reduce((s, v, i) => s + v * b[i], 0) / norm : 0;
  };
  function userSimilar(u, v) {
    const a = ratings[u],
      b = ratings[v],
      ids = a.map((_, i) => i).filter((i) => a[i] !== null && b[i] !== null);
    if (ids.length < 2) return 0;
    const ma = C.mean(a.filter((x) => x !== null)),
      mb = C.mean(b.filter((x) => x !== null));
    return cosine(
      ids.map((i) => a[i] - ma),
      ids.map((i) => b[i] - mb),
    );
  }
  function itemSimilar(i, j) {
    const ids = ratings
      .map((_, u) => u)
      .filter((u) => ratings[u][i] !== null && ratings[u][j] !== null);
    if (ids.length < 2) return 0;
    return cosine(
      ids.map(
        (u) => ratings[u][i] - C.mean(ratings[u].filter((v) => v !== null)),
      ),
      ids.map(
        (u) => ratings[u][j] - C.mean(ratings[u].filter((v) => v !== null)),
      ),
    );
  }
  function fit(rank) {
    const r = C.random(41),
      p = ratings.map(() =>
        Array.from({ length: rank }, () => C.normal(r) * 0.15),
      ),
      q = D.items.map(() =>
        Array.from({ length: rank }, () => C.normal(r) * 0.15),
      ),
      entries = ratings.flatMap((row, u) =>
        row.flatMap((v, i) => (v === null ? [] : [[u, i, v]])),
      ),
      mean = entries.length ? C.mean(entries.map((e) => e[2])) : 3,
      bu = ratings.map(() => 0),
      bi = D.items.map(() => 0);
    for (let epoch = 0; epoch < 600; epoch++) {
      for (const [u, i, v] of entries) {
        const error =
            v -
            mean -
            bu[u] -
            bi[i] -
            p[u].reduce((s, x, j) => s + x * q[i][j], 0),
          old = p[u].slice();
        bu[u] += 0.015 * (error - 0.05 * bu[u]);
        bi[i] += 0.015 * (error - 0.05 * bi[i]);
        for (let j = 0; j < rank; j++) {
          p[u][j] += 0.015 * (error * q[i][j] - 0.05 * p[u][j]);
          q[i][j] += 0.015 * (error * old[j] - 0.05 * q[i][j]);
        }
      }
    }
    const prediction = ratings.map((_, u) =>
        D.items.map(
          (_, i) =>
            mean + bu[u] + bi[i] + p[u].reduce((s, v, j) => s + v * q[i][j], 0),
        ),
      ),
      rmse = entries.length
        ? Math.sqrt(
            C.mean(entries.map(([u, i, v]) => (v - prediction[u][i]) ** 2)),
          )
        : NaN;
    return { p, q, mean, bu, bi, prediction, rmse };
  }
  function render() {
    const u = Number($("recUser").value),
      row = ratings[u],
      known = row.map((v, i) => (v === null ? -1 : i)).filter((i) => i >= 0),
      unseen = row.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0),
      userMean = known.length ? C.mean(known.map((i) => row[i])) : 3;
    $("interactionTable").innerHTML =
      "<table><caption>Fictional ratings · activate a cell to cycle missing, 1, 2, 3, 4, 5. Changes stay in this session.</caption><thead><tr><th>User</th>" +
      D.items.map((v) => "<th>" + v + "</th>").join("") +
      "</tr></thead><tbody>" +
      ratings
        .map(
          (a, j) =>
            "<tr><th>User " +
            (j + 1) +
            "</th>" +
            a
              .map(
                (v, i) =>
                  `<td><button type="button" data-rating="${j},${i}" aria-label="User ${j + 1}, ${D.items[i]}, ${v === null ? "missing" : v + " stars"}">${v ?? "—"}</button></td>`,
              )
              .join("") +
            "</tr>",
        )
        .join("") +
      "</tbody></table>";
    $("interactionTable")
      .querySelectorAll("[data-rating]")
      .forEach(
        (b) =>
          (b.onclick = () => {
            const [v, i] = b.dataset.rating.split(",").map(Number),
              old = ratings[v][i];
            ratings[v][i] = old === null ? 1 : old === 5 ? null : old + 1;
            render();
            $("interactionTable")
              .querySelector(`[data-rating="${v},${i}"]`)
              ?.focus();
          }),
      );
    $("interactionResult").textContent =
      `User ${u + 1}: ${known.length} rated item(s), ${unseen.length} candidates without a rating. Missing entries do not contribute to model fitting.`;
    const weights = known.map((i) => Math.max(0, row[i] - 2)),
      sum = weights.reduce((a, b) => a + b, 0),
      profile = D.features[0].map((_, j) =>
        sum
          ? known.reduce((s, i, k) => s + D.features[i][j] * weights[k], 0) /
            sum
          : 0,
      ),
      content = unseen
        .map((i) => [
          D.items[i],
          cosine(profile, D.features[i]),
          D.features[i].join(", "),
        ])
        .sort((a, b) => b[1] - a[1]);
    $("contentRecommendations").innerHTML = C.table(
      "Content profile · three fictional item attributes",
      ["Candidate", "Cosine similarity", "Attribute vector"],
      content.map((a) => [a[0], C.fmt(a[1]), a[2]]),
    );
    $("contentResult").textContent =
      `Profile = [${profile.map((v) => C.fmt(v, 2)).join(", ")}]. Ratings above 2 supply positive weights. With no positive preference evidence, similarities are 0 and the profile is uninformative.`;
    const method = $("collabMethod").value,
      rows = unseen
        .map((i) => {
          let num = 0,
            den = 0,
            sources = [];
          if (method === "user") {
            ratings.forEach((a, v) => {
              if (v === u || a[i] === null) return;
              const similarity = Math.max(0, userSimilar(u, v));
              if (similarity) {
                num +=
                  similarity * (a[i] - C.mean(a.filter((x) => x !== null)));
                den += similarity;
                sources.push(
                  "User " + (v + 1) + " (" + C.fmt(similarity, 2) + ")",
                );
              }
            });
          } else {
            known.forEach((j) => {
              const similarity = Math.max(0, itemSimilar(i, j));
              if (similarity) {
                num += similarity * (row[j] - userMean);
                den += similarity;
                sources.push(D.items[j] + " (" + C.fmt(similarity, 2) + ")");
              }
            });
          }
          return [
            D.items[i],
            den ? userMean + num / den : NaN,
            sources.join(", ") || "No positive overlap evidence",
          ];
        })
        .sort(
          (a, b) =>
            (Number.isFinite(b[1]) ? b[1] : -99) -
            (Number.isFinite(a[1]) ? a[1] : -99),
        );
    $("collaborativeRecommendations").innerHTML = C.table(
      "Mean-centred prediction · at least two co-rated entries for similarity",
      ["Candidate", "Estimated preference", "Supporting neighbours"],
      rows.map(([name, score, sources]) => [name, C.fmt(score), sources]),
    );
    $("collaborativeResult").textContent =
      "Scores are estimates, can extend beyond the observed rating range, and require held-out evaluation. A candidate with no positive neighbour evidence is shown as unavailable.";
    const f = fit(Number($("recRank").value));
    $("factorTable").innerHTML = C.table(
      "Fitted user vector and candidate item vectors",
      ["Candidate", "User factors", "Item factors", "Estimated rating"],
      unseen.map((i) => [
        D.items[i],
        f.p[u].map((v) => C.fmt(v, 2)).join(", "),
        f.q[i].map((v) => C.fmt(v, 2)).join(", "),
        C.fmt(f.prediction[u][i]),
      ]),
    );
    $("factorResult").textContent =
      `${$("recRank").value} factor(s). Prediction = overall mean + user bias + item bias + user-vector dot item-vector. RMSE on observed training ratings = ${C.fmt(f.rmse)}. This is training fit, not held-out recommendation quality. Local SGD fits observed ratings for 600 epochs with regularisation 0.05.`;
    Lesson.menus.sync();
  }
  function ap(list, truth, k) {
    let hits = 0,
      sum = 0;
    list.slice(0, k).forEach((v, i) => {
      if (truth.has(v)) {
        hits++;
        sum += hits / (i + 1);
      }
    });
    const denom = Math.min(truth.size, k);
    return {
      precision: hits / k,
      recall: truth.size ? hits / truth.size : NaN,
      ap: denom ? sum / denom : NaN,
      hits,
    };
  }
  function ranking() {
    const k = Number($("rankingK").value),
      node = $("rankingEditor");
    node.innerHTML = "";
    order.forEach((item, i) => {
      const a = document.createElement("article"),
        label = document.createElement("label"),
        check = document.createElement("input");
      check.type = "checkbox";
      check.checked = relevant.has(item);
      check.onchange = () => {
        check.checked ? relevant.add(item) : relevant.delete(item);
        ranking();
      };
      label.append(check, document.createTextNode("Relevant"));
      const name = document.createElement("strong");
      name.textContent = i + 1 + " · " + item + (i < k ? " · returned" : "");
      const up = document.createElement("button"),
        down = document.createElement("button");
      up.textContent = "Move earlier";
      down.textContent = "Move later";
      up.disabled = i === 0;
      down.disabled = i === order.length - 1;
      up.onclick = () => {
        [order[i - 1], order[i]] = [order[i], order[i - 1]];
        ranking();
      };
      down.onclick = () => {
        [order[i + 1], order[i]] = [order[i], order[i + 1]];
        ranking();
      };
      a.append(name, label, up, down);
      node.append(a);
    });
    const s = ap(order, relevant, k),
      second = ap(
        ["A", "C", "B", "D", "E", "F", "G"],
        new Set(["A", "C", "G"]),
        k,
      );
    $("rankingMetrics").innerHTML =
      C.metric(
        "Precision@" + k,
        C.fmt(s.precision),
        `${s.hits} relevant / ${k} returned`,
      ) +
      C.metric(
        "Recall@" + k,
        C.fmt(s.recall),
        `${s.hits} retrieved / ${relevant.size} relevant`,
      ) +
      C.metric(
        "AP@" + k,
        C.fmt(s.ap),
        "Sum of precision at relevant ranks / min(relevant count, K)",
      ) +
      C.metric(
        "Two-user MAP@" + k,
        C.fmt((s.ap + second.ap) / 2),
        "Mean AP for the editable user and a fixed second user",
      );
    $("rankingResult").textContent =
      `AP convention uses min(total relevant, K) as denominator. Fixed second user ranking A,C,B,D,E,F,G; relevant set A,C,G; AP@${k} = ${C.fmt(second.ap)}. When the editable user has no relevant items, recall and AP are undefined, so the two-user MAP is also unavailable.`;
  }
  on(["recUser", "collabMethod"], render, "change");
  on(["recRank"], render);
  on(["rankingK"], ranking);
  render();
  ranking();
})();
