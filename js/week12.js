(() => {
  "use strict";
  const { $, on } = Lesson,
    C = ExtendedCore;
  const scenarios = {
    segments: [
      ["Prepare", "Inspect and scale customer features"],
      ["Model", "Compare K-means, hierarchy and DBSCAN"],
      ["Evaluate", "Internal scores, coverage and stability"],
      ["Interpret", "Profile segments and audit intended actions"],
    ],
    anomaly: [
      ["Prepare", "Inspect time context and chronological splits"],
      ["Model", "Compare isolation, local density or reconstruction"],
      ["Evaluate", "Calibrate threshold; use held-out labels when available"],
      ["Interpret", "Review flags and investigate false alarms"],
    ],
    rules: [
      ["Prepare", "Define transactions and item encoding"],
      ["Model", "Compare Apriori and FP-Growth"],
      ["Evaluate", "Support, confidence, lift and count reliability"],
      ["Interpret", "Propose a testable action"],
    ],
    representation: [
      ["Prepare", "Split data before fitting transformations"],
      ["Model", "Compare PCA, autoencoders or self-supervised features"],
      ["Evaluate", "Reconstruction, neighbourhoods and downstream use"],
      ["Interpret", "Inspect preserved and lost information"],
    ],
    recommend: [
      ["Prepare", "Hold out interactions appropriately"],
      ["Model", "Compare popularity, content and collaborative methods"],
      ["Evaluate", "Ranking metrics, coverage and subgroup outcomes"],
      ["Interpret", "Check cold start and usefulness"],
    ],
  };
  function map() {
    const s = scenarios[$("researchScenario").value];
    $("methodMap").innerHTML = s
      .map(([a, b]) => `<article><strong>${a}</strong><p>${b}</p></article>`)
      .join("");
    $("methodMapResult").textContent =
      "State the question first. Choose the representation, fitting procedure and evaluation to address that question, then discuss what the evidence cannot establish.";
  }
  function bias() {
    const t = Number($("allocationThreshold").value),
      a = [22, 28, 36, 41, 48, 55, 63, 72, 78, 85],
      b = [15, 20, 25, 31, 37, 43, 49, 56, 65, 74],
      fa = a.filter((v) => v >= t).length,
      fb = b.filter((v) => v >= t).length;
    $("biasTable").innerHTML = C.table(
      "Fictional groups with different score distributions · offers assigned when score ≥ threshold",
      ["Group", "People", "Offers", "Selection rate"],
      [
        ["A", a.length, fa, C.fmt((fa / a.length) * 100, 1) + "%"],
        ["B", b.length, fb, C.fmt((fb / b.length) * 100, 1) + "%"],
      ],
    );
    $("biasResult").textContent =
      `At threshold ${t}, selection-rate gap is ${C.fmt((fa / a.length - fb / b.length) * 100, 1)} percentage points. This disparity is a reason to investigate measurement, sampling, proxies and consequences. Group rates alone do not establish why a difference arose or determine the appropriate fairness criterion.`;
  }
  const cases = {
    privacy: {
      risk: "Detailed customer features can expose sensitive habits.",
      cards: [
        [
          "Minimise data",
          "Collect only features justified by the stated task.",
        ],
        [
          "Protect access",
          "Restrict access and define retention and deletion procedures.",
        ],
        [
          "Inspect permission",
          "Check dataset permissions and communicate intended use.",
        ],
      ],
    },
    exclusion: {
      risk: "Segments used to exclude customers from offers can create unequal treatment.",
      cards: [
        [
          "Audit outcomes",
          "Compare allocation and error patterns across relevant groups.",
        ],
        ["Review features", "Investigate sensitive proxies and sampling gaps."],
        [
          "Provide recourse",
          "Use human review and a route to question consequential decisions.",
        ],
      ],
    },
    generative: {
      risk: "Synthetic outputs may reproduce sensitive information or misrepresent people.",
      cards: [
        [
          "Check provenance",
          "Document data permissions and the model’s intended uses.",
        ],
        [
          "Evaluate outputs",
          "Inspect memorisation, subgroup representation and harmful failures.",
        ],
        [
          "Disclose generation",
          "Label synthetic material and constrain misleading uses.",
        ],
      ],
    },
  };
  function safeguards() {
    const c = cases[$("ethicsCase").value];
    $("safeguardCards").innerHTML = c.cards
      .map(
        ([a, b]) =>
          `<button type="button" aria-pressed="false"><strong>${a}</strong><p>${b}</p></button>`,
      )
      .join("");
    $("safeguardResult").textContent =
      c.risk +
      " Select safeguards you would apply, then explain how each addresses the risk.";
    $("safeguardCards")
      .querySelectorAll("button")
      .forEach(
        (b) =>
          (b.onclick = () => {
            const active = b.getAttribute("aria-pressed") !== "true";
            b.setAttribute("aria-pressed", String(active));
          }),
      );
  }
  const checklist = [
    "Focused problem, research question and objectives",
    "At least 10 relevant academic publications synthesised critically",
    "Dataset source, permissions and preprocessing justified",
    "Meaningful comparative experiments implemented",
    "Appropriate evaluation with leakage controlled",
    "Results match executable code and reported figures",
    "Critical discussion, limitations and practical implications",
    "Consistent citations and declared permitted AI assistance",
    "Paper PDF, implementation and presentation prepared",
    "Every group member can explain the work",
  ];
  let checked = [];
  try {
    checked = JSON.parse(localStorage.getItem("umlt-week12-checklist") || "[]");
    if (!Array.isArray(checked)) checked = [];
  } catch {}
  function checklistView() {
    $("researchChecklist").innerHTML = "";
    checklist.forEach((t, i) => {
      const label = document.createElement("label"),
        input = document.createElement("input");
      input.type = "checkbox";
      input.checked = checked.includes(i);
      input.onchange = () => {
        checked = input.checked
          ? [...checked.filter((v) => v !== i), i]
          : checked.filter((v) => v !== i);
        try {
          localStorage.setItem(
            "umlt-week12-checklist",
            JSON.stringify(checked),
          );
        } catch {}
        $("checklistResult").textContent =
          `${checked.length} / ${checklist.length} preparation checks complete. Stored on this browser when available.`;
      };
      label.append(input, document.createTextNode(t));
      $("researchChecklist").append(label);
    });
    $("checklistResult").textContent =
      `${checked.length} / ${checklist.length} preparation checks complete.`;
  }
  const questions = [
    [
      "Eigenvalues are 8, 5 and 3. What percentage of variance do the first two PCs retain?",
      81.25,
      "Divide the retained eigenvalue sum by the total, then convert to a percentage. To retain 90%, all three components are needed.",
    ],
    [
      "Of 10 baskets, 6 contain tea, 5 contain biscuits, and 4 contain both. What is confidence of tea → biscuits, in percent?",
      66.6667,
      "Confidence uses the six tea baskets as its denominator. Support uses all ten baskets, and lift compares confidence with the overall biscuit frequency.",
    ],
    [
      "A top-four list retrieves 3 relevant items from 6 relevant items. What is Recall@4 as a percentage?",
      50,
      "Recall uses all six relevant items as its denominator; precision uses the four returned items.",
    ],
    [
      "Errors are .03, .12, .24 and .39. With flag rule error > .20, how many observations are flagged?",
      2,
      ".24 and .39 exceed .20. Calibration, drift and unusual observations that reconstruct well can affect this decision.",
    ],
  ];
  $("revisionPractice").innerHTML = questions
    .map(
      ([q, answer, why], i) =>
        `<article class="ex-details"><h3>Practice ${i + 1}</h3><p>${q}</p><div class="ex-check-answer"><label for="practice${i}">Your numerical answer<input id="practice${i}" inputmode="decimal" type="text"></label><button type="button" data-check="${i}">Check answer</button></div><p id="feedback${i}" role="status" aria-live="polite"></p><details><summary>Reveal worked reasoning</summary><p>${why}</p>${$("mathRevision" + i).innerHTML}</details></article>`,
    )
    .join("");
  $("revisionPractice")
    .querySelectorAll("[data-check]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const i = Number(b.dataset.check),
            raw = $("practice" + i).value.trim(),
            v = Number(raw);
          $("feedback" + i).textContent =
            raw !== "" &&
            Number.isFinite(v) &&
            Math.abs(v - questions[i][1]) < 0.06
              ? "Correct. Explain the numerator and denominator as well."
              : "Check the relevant counts and units, then try again or reveal the reasoning.";
        }),
    );
  const prompts = [
    "Why is unsupervised learning appropriate for your question?",
    "What did your baseline establish?",
    "Which preprocessing decision most affected your conclusion?",
    "How did you prevent evaluation leakage?",
    "Why are your metrics appropriate for this task?",
    "What alternative explanation could account for the result?",
    "What evidence supports your main claim?",
    "Which limitation is most consequential?",
    "How would you reproduce the key table?",
    "Who could be affected by deploying your result?",
  ];
  let prompt = 0;
  $("presentationPrompt").onclick = () => {
    $("presentationResult").textContent = prompts[prompt++ % prompts.length];
  };
  $("presentationResult").textContent =
    "Select the button for a rehearsal question. Answer with evidence from your own investigation.";
  on(["researchScenario"], map, "change");
  on(["allocationThreshold"], bias);
  on(["ethicsCase"], safeguards, "change");
  map();
  bias();
  safeguards();
  checklistView();
})();
