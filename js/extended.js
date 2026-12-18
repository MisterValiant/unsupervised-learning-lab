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
  const guide = LabVesper.createGuide({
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
  const ribbonSections =
    { 5: [3, 4, 5, 6], 6: [2, 3, 4, 5], 8: [2, 3, 4], 10: [2, 3, 4, 5] }[
      week
    ] || [];
  ribbonSections.forEach((n) =>
    sections[n - 1]?.classList.add("ribbon-section"),
  );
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
    document.documentElement.style.setProperty("--ex-ribbon-height", rh + "px");
    let current = sections[0];
    for (const section of sections) {
      if (
        section.getBoundingClientRect().top <=
        h + 36 + (section.classList.contains("ribbon-section") ? rh : 0)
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
      const visible = current.classList.contains("ribbon-section");
      if (!visible && ribbon.contains(document.activeElement))
        nav.querySelector("[aria-current]")?.focus({ preventScroll: true });
      ribbon.toggleAttribute("inert", !visible);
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
  window.addEventListener("resize", schedule);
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
/* Optional, section-specific Vesper walkthroughs with a visible exit. */
(() => {
  const { guide } = Lesson;
  document.querySelectorAll(".w3-section").forEach((section) => {
    const title = section.querySelector("h2").textContent,
      explanation =
        section.querySelector(":scope > p")?.textContent ||
        "Follow the practical tasks in order and record your evidence.";
    const controls = document.createElement("div");
    controls.className = "ex-tour-controls";
    const start = document.createElement("button"),
      previous = document.createElement("button"),
      next = document.createElement("button"),
      skip = document.createElement("button");
    start.textContent = "Let Vesper explain";
    previous.textContent = "Previous explanation";
    next.textContent = "Next explanation";
    skip.textContent = "Skip explanation";
    [start, previous, next, skip].forEach((b) => (b.type = "button"));
    [previous, next, skip].forEach((b) => (b.hidden = true));
    const plot = section.querySelector("figcaption")?.textContent,
      control = section.querySelector(".ex-field label")?.textContent;
    const steps = [
      title + ". " + explanation,
      control
        ? "Try the " +
          control.trim() +
          " control. Compare the result with your prediction."
        : plot
          ? "Inspect “" +
            plot +
            "”. Explain which observations or values support your interpretation."
          : "Work through the example and check each assumption before interpreting it.",
      "Read the result below the activity. Explain one finding and one limitation using evidence from your run.",
    ];
    let step = 0;
    function show() {
      previous.disabled = step === 0;
      next.disabled = step === steps.length - 1;
      guide.say(
        "Explanation " +
          (step + 1) +
          " of " +
          steps.length +
          ". " +
          steps[step],
      );
    }
    start.onclick = () => {
      step = 0;
      [previous, next, skip].forEach((b) => (b.hidden = false));
      start.hidden = true;
      show();
    };
    previous.onclick = () => {
      step = Math.max(0, step - 1);
      show();
    };
    next.onclick = () => {
      step = Math.min(steps.length - 1, step + 1);
      show();
    };
    skip.onclick = () => {
      [previous, next, skip].forEach((b) => (b.hidden = true));
      start.hidden = false;
      guide.say(
        "Continue investigating at your own pace. Use the results to explain what you found.",
      );
      start.focus();
    };
    controls.append(start, previous, next, skip);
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
