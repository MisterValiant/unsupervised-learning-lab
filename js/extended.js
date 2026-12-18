/* Shared lesson behaviour. Lesson-specific investigations live in week5–12.js. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id),
    week = Number(document.body.dataset.week);
  LabShared.initSound();
  LabShared.initNavigation();
  const menus = LabShared.initSelectMenus(
    [...document.querySelectorAll("select")].map((n) => n.id),
  );
  let explanationActive = false;
  const guide = LabVesper.createGuide({
    isActivityLocked: () => explanationActive,
    onClose: () => document.dispatchEvent(new Event("vesper-explanation-end")),
    onDisable: () => document.dispatchEvent(new Event("vesper-explanation-end")),
    welcome:
      "Welcome to Week " +
      week +
      ". Read each idea, try its investigation, then explain the evidence.",
  });
  document.querySelectorAll("input[type=range]").forEach((input) =>
    input.addEventListener("input", () => {
      const o = $(input.id + "Value");
      if (o) o.textContent = input.value;
    }),
  );
  const nav = document.querySelector(".w3-section-nav"),
    ribbon = $("sharedRibbon"),
    sections = [...document.querySelectorAll(".w3-section")];
  // A setting appears only where its value changes the investigation.
  const ribbonScopes = {
    5: { pcaDataset: [6], pcaScaling: [6], pcaComponents: [6] },
    6: { embeddingDataset: [2, 3, 4, 5], embeddingSetting: [2, 3, 4, 5], embeddingSeed: [2, 3, 4, 5] },
    8: { aeBottleneck: [2, 3, 4, 5], aeExample: [2, 4], aeNoise: [2] },
    10: { ruleLeft: [1, 2, 3], ruleRight: [1, 2, 3], minSupport: [4, 5] },
  }[week] || {};
  const ribbonFields = Object.entries(ribbonScopes).map(([id, scope]) => ({
    field: $(id)?.closest(".ex-field"), scope,
  })).filter(({field}) => field);
  const ribbonSections = new Set(Object.values(ribbonScopes).flat());
  ribbonSections.forEach(n => sections[n - 1]?.classList.add("ribbon-section"));
  // Use a stable reading boundary: changing the visible fields must not make
  // the current section oscillate, particularly when controls wrap on mobile.
  let ribbonReadingHeight = ribbon?.offsetHeight || 0;
  function measureRibbon() {
    ribbonFields.forEach(({field}) => { field.hidden = false; });
    ribbonReadingHeight = ribbon?.offsetHeight || 0;
    schedule();
  }
  let queued = false;
  function update() {
    queued = false;
    const rect = nav.getBoundingClientRect();
    document.documentElement.style.setProperty(
      "--ex-nav-left",
      rect.left + "px",
    );
    document.documentElement.style.setProperty(
      "--ex-nav-width",
      rect.width + "px",
    );
    const h = rect.height,
      rh = ribbon?.offsetHeight || 0;
    document.documentElement.style.setProperty("--ex-nav-height", h + "px");
    ribbonReadingHeight = Math.max(ribbonReadingHeight, rh);
    document.documentElement.style.setProperty("--ex-ribbon-height", ribbonReadingHeight + "px");
    const readingLine = rect.bottom + ribbonReadingHeight + 36;
    let current = sections[0];
    for (const section of sections) {
      if (
        section.getBoundingClientRect().top <=
        readingLine
      )
        current = section;
      else break;
    }
    if (!current) return;
    const number = current.dataset.sectionNumber,
      name = current.dataset.sectionTitle;
    $("w3CurrentNumber").textContent = number;
    $("w3CurrentName").textContent = name;
    nav.querySelectorAll("a").forEach((a) => {
      if (a.hash === "#" + current.id)
        a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
    if (ribbon) {
      const sectionRect = current.getBoundingClientRect();
      const inSection = rect.top <= 1 && sectionRect.top <= readingLine && sectionRect.bottom > readingLine;
      let focusWasHidden = false;
      let menuWasHidden = false;
      ribbonFields.forEach(({field, scope}) => {
        const show = inSection && scope.includes(Number(number));
        if (!show && !field.hidden) {
          focusWasHidden ||= field.contains(document.activeElement);
          menuWasHidden ||= Boolean(field.querySelector('[aria-expanded="true"]'));
        }
        field.hidden = !show;
      });
      const visible = ribbonFields.some(({field}) => !field.hidden);
      if (menuWasHidden) {
        focusWasHidden = true;
        menus?.close();
      }
      if (focusWasHidden || (!visible && ribbon.contains(document.activeElement)))
        nav.querySelector("[aria-current]")?.focus({ preventScroll: true });
      ribbon.querySelector(".eyebrow").textContent = "Settings for · " + name;
      ribbon.setAttribute("aria-label", "Investigation settings for " + name);
      ribbon.toggleAttribute("inert", !visible);
      ribbon.setAttribute("aria-hidden", String(!visible));
      ribbon.classList.toggle("is-visible", visible);
    }
  }
  function schedule() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  }
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", measureRibbon);
  window.addEventListener("hashchange", schedule);
  if (ribbon) new ResizeObserver(schedule).observe(ribbon);
  update();
  let task = 0;
  const tasks = [...document.querySelectorAll(".ex-task")];
  function taskView(focus) {
    tasks.forEach((el, i) => (el.hidden = i !== task));
    $("taskPrevious").disabled = task === 0;
    $("taskNext").disabled = task === tasks.length - 1;
    $("taskPosition").textContent = `Task ${task + 1} / ${tasks.length}`;
    if (focus) tasks[task].querySelector("h3").focus({ preventScroll: true });
  }
  $("taskPrevious").onclick = () => {
    task = Math.max(0, task - 1);
    taskView(true);
  };
  $("taskNext").onclick = () => {
    task = Math.min(tasks.length - 1, task + 1);
    taskView(true);
  };
  taskView(false);
  document
    .querySelector(".vesper-image")
    ?.addEventListener("pointerenter", (e) => {
      if (LabShared.reducedMotion.matches) return;
      e.target.classList.remove("vesper-greet");
      void e.target.offsetWidth;
      e.target.classList.add("vesper-greet");
    });
  document
    .querySelector(".vesper-image")
    ?.addEventListener("animationend", (e) => {
      if (e.animationName === "vesper-greet")
        e.target.classList.remove("vesper-greet");
    });
  document
    .querySelectorAll(".ex-controls button")
    .forEach((b) =>
      b.addEventListener("click", () => LabShared.playSound("tap")),
    );
  window.Lesson = {
    $,
    guide,
    menus,
    week,
    setExplanationActive(active) { explanationActive = active; },
    on(ids, fn, event = "input") {
      ids.forEach((id) => $(id).addEventListener(event, fn));
    },
    fail(error) {
      const n = document.createElement("p");
      n.className = "ex-result ex-error";
      n.setAttribute("role", "alert");
      n.textContent =
        "The investigation data could not load. Reload this page to try again. The explanations and downloadable practical remain available.";
      document.querySelector(".w3-section").append(n);
      console.error(error);
    },
  };
})();
/* Walkthrough navigation stays with Vesper while the lesson scrolls. */
(() => {
  const { guide } = Lesson;
  const bubble = document.getElementById("botBubble");
  if (!guide || !bubble) return;
  const actions = document.createElement("div");
  actions.className = "ex-chat-actions bot-buttons";
  actions.hidden = true;
  const previous = document.createElement("button"),
    next = document.createElement("button"),
    skip = document.createElement("button");
  previous.textContent = "Previous";
  next.textContent = "Next";
  next.className = "primary";
  skip.textContent = "Skip";
  [previous, next, skip].forEach(button => button.type = "button");
  actions.append(previous, next, skip);
  bubble.append(actions);
  let active = null, step = 0;
  function end(announce = false) {
    const hadFocus = actions.contains(document.activeElement);
    const start = active?.start;
    active = null;
    actions.hidden = true;
    Lesson.setExplanationActive(false);
    if (announce) guide.say("Continue investigating at your own pace. Use the results to explain what you found.");
    // Do not jump back to an offscreen section when finishing the chat.
    if (hadFocus) document.getElementById("botHandle").focus({preventScroll: true});
    if (start) start.setAttribute("aria-expanded", "false");
    guide.positionBubble();
  }
  function show() {
    previous.disabled = step === 0;
    next.textContent = step === active.steps.length - 1 ? "Finish" : "Next";
    guide.say("Explanation " + (step + 1) + " of " + active.steps.length + ". " + active.steps[step], true);
  }
  previous.onclick = () => { step = Math.max(0, step - 1); show(); };
  next.onclick = () => {
    if (step === active.steps.length - 1) return end(true);
    step += 1;
    show();
  };
  skip.onclick = () => end(true);
  document.addEventListener("vesper-explanation-end", () => end());
  document.querySelectorAll(".w3-section").forEach(section => {
    const title = section.querySelector("h2").textContent;
    const explanation = section.querySelector(":scope > p")?.textContent || "Follow the practical tasks in order and record your evidence.";
    const companion = section.querySelector(".ex-understand");
    // Use the lesson's actual explanation in chat, in short readable steps.
    const steps = companion
      ? [explanation, ...Array.from(companion.querySelectorAll("p"), p => p.textContent)]
      : [
          "This practical connects the week's ideas into one investigation. The notebook keeps your code, outputs and explanations together.",
          "A result becomes evidence when you can explain why it changed. Record your settings so you can distinguish a method's effect from changes in data or preparation.",
          "The seven practice tasks build towards a justified conclusion. They are guided learning; assessed requirements and deadlines are issued separately on Google Classroom.",
        ];
    const controls = document.createElement("div");
    controls.className = "ex-tour-controls";
    const start = document.createElement("button");
    start.type = "button";
    start.textContent = "Let Vesper explain";
    start.setAttribute("aria-controls", "botBubble");
    start.setAttribute("aria-expanded", "false");
    start.onclick = () => {
      end();
      guide.setEnabled(true);
      active = {start, steps};
      step = 0;
      Lesson.setExplanationActive(true);
      actions.hidden = false;
      start.setAttribute("aria-expanded", "true");
      show();
      next.focus({preventScroll: true});
    };
    controls.append(start);
    section.querySelector(".w3-section-titlebar").after(controls);
  });
})();

// Decorative banner motion rests while the banner or document is out of view.
(() => {
  const scene = document.querySelector('.ex-hero-art');
  if (!scene) return;
  let inView = true;
  const updateMotion = () => {
    scene.classList.toggle('hero-motion-paused', document.hidden || !inView);
  };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateMotion();
    }, { rootMargin: '60px', threshold: 0 });
    observer.observe(scene);
  }
  document.addEventListener('visibilitychange', updateMotion);
  updateMotion();
})();

/* Match the established Week 1–4 on-demand notebook workspace. */
(() => {
  const { $, week } = Lesson;
  const frame = $("lessonNotebookFrame");
  if (!frame) return;
  let launched = false, loading;
  const tap = () => LabShared.playSound("tap");
  function launch() {
    if (launched) return;
    launched = true;
    frame.hidden = false;
    frame.src = frame.dataset.src;
    $("lessonNotebookPlaceholder").hidden = true;
    $("lessonLaunch").disabled = true;
    $("lessonLaunch").textContent = "Notebook launched ✓";
    $("lessonNotebookStatus").textContent = "Loading the notebook interface. Wait for Python (Pyodide), then run the setup cell with Shift + Enter.";
    loading = setTimeout(() => {
      $("lessonNotebookStatus").textContent = "First launch can take a while. If the notebook has not appeared, try Open notebook in new tab and check your connection.";
    }, 45000);
  }
  $("lessonLaunch").onclick = () => { tap(); launch(); };
  frame.addEventListener("load", () => {
    if (!launched) return;
    clearTimeout(loading);
    $("lessonNotebookStatus").textContent = "Notebook interface loaded. Wait for Python (Pyodide), then run setup with Shift + Enter.";
  });
  frame.addEventListener("error", () => {
    clearTimeout(loading);
    $("lessonNotebookStatus").textContent = "The embedded notebook could not load. Try Open notebook in new tab or check your connection.";
  });
  $("lessonExpand").onclick = () => {
    tap(); launch();
    const expanded = $("lessonNotebookWorkspace").classList.toggle("w3-expanded");
    $("lessonExpand").setAttribute("aria-pressed", String(expanded));
    $("lessonExpand").textContent = expanded ? "Return to split view ↙" : "Expand notebook ↗";
  };
  $("lessonDownloadPdf").onclick = () => {
    tap();
    LabNotebookPdf.download({buttonId: "lessonDownloadPdf", statusId: "lessonPdfStatus", frameId: "lessonNotebookFrame", title: "Lab Week " + week});
  };
})();
