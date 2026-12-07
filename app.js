(() => {
  /* =========================================================
     1. SCROLL-LINKED CANVAS FRAME ANIMATION
     ========================================================= */
  const FRAME_COUNT = 300;
  const DAMPING = 10;
  const CONCURRENCY = 12;

  const canvas = document.getElementById("frame-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const scrollProgressEl = document.getElementById("scroll-progress");

  const frames = new Array(FRAME_COUNT);
  const loaded = new Uint8Array(FRAME_COUNT);

  let viewportWidth = 0;
  let viewportHeight = 0;
  let targetFrame = 0;
  let currentFrame = 0;
  let lastDrawnFrame = -1;
  let needsRedraw = true;
  let lastTimestamp = performance.now();

  function framePath(index) {
    const number = String(index + 1).padStart(3, "0");
    return `frames/ezgif-frame-${number}.jpg`;
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewportWidth = window.innerWidth;
    viewportHeight = window.innerHeight;
    canvas.width = Math.round(viewportWidth * dpr);
    canvas.height = Math.round(viewportHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    needsRedraw = true;
  }

  function drawCover(img, alpha) {
    const imgW = img.naturalWidth;
    const imgH = img.naturalHeight;
    if (!imgW || !imgH || !viewportWidth || !viewportHeight) return;

    const scale = Math.max(viewportWidth / imgW, viewportHeight / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const offsetX = (viewportWidth - drawW) * 0.5;
    const offsetY = (viewportHeight - drawH) * 0.5;

    ctx.globalAlpha = alpha;
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  }

  function findNearestLoaded(index) {
    if (loaded[index]) return index;
    for (let offset = 1; offset < FRAME_COUNT; offset++) {
      const prev = index - offset;
      if (prev >= 0 && loaded[prev]) return prev;
      const next = index + offset;
      if (next < FRAME_COUNT && loaded[next]) return next;
    }
    return -1;
  }

  function renderFrame(position) {
    const clamped = Math.max(0, Math.min(FRAME_COUNT - 1, position));
    const lowerIdx = Math.floor(clamped);
    const upperIdx = Math.min(FRAME_COUNT - 1, lowerIdx + 1);
    const blend = clamped - lowerIdx;

    const baseIdx = findNearestLoaded(lowerIdx);
    if (baseIdx === -1) return;

    ctx.globalAlpha = 1;
    drawCover(frames[baseIdx], 1);

    if (
      blend > 0.01 &&
      upperIdx !== lowerIdx &&
      loaded[lowerIdx] &&
      loaded[upperIdx]
    ) {
      drawCover(frames[upperIdx], blend);
    }
    ctx.globalAlpha = 1;
  }

  function updateTargetFromScroll() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (maxScroll <= 0) {
      targetFrame = 0;
      return;
    }
    const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    targetFrame = progress * (FRAME_COUNT - 1);
  }

  function tick(now) {
    const dt = Math.min((now - lastTimestamp) / 1000, 0.1);
    lastTimestamp = now;

    const factor = 1 - Math.exp(-DAMPING * dt);
    currentFrame += (targetFrame - currentFrame) * factor;

    if (Math.abs(targetFrame - currentFrame) < 0.0005) {
      currentFrame = targetFrame;
    }

    if (needsRedraw || Math.abs(currentFrame - lastDrawnFrame) > 0.0005) {
      renderFrame(currentFrame);
      lastDrawnFrame = currentFrame;
      needsRedraw = false;
      if (scrollProgressEl) {
        const smoothProgress = currentFrame / (FRAME_COUNT - 1);
        scrollProgressEl.style.transform = `scaleX(${smoothProgress.toFixed(4)})`;
      }
    }

    requestAnimationFrame(tick);
  }

  function loadSingleFrame(index) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.src = framePath(index);

      const markReady = () => {
        frames[index] = img;
        loaded[index] = 1;
        if (index === 0 || Math.abs(index - currentFrame) < 2) {
          needsRedraw = true;
        }
        resolve();
      };

      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().then(markReady).catch(markReady);
        } else {
          markReady();
        }
      };

      img.onerror = () => resolve();
    });
  }

  async function preloadFrames() {
    await loadSingleFrame(0);

    let cursor = 1;
    const workers = Array.from({ length: CONCURRENCY }, async () => {
      while (cursor < FRAME_COUNT) {
        const index = cursor++;
        await loadSingleFrame(index);
      }
    });

    await Promise.all(workers);
  }

  window.addEventListener("scroll", updateTargetFromScroll, { passive: true });
  window.addEventListener(
    "resize",
    () => {
      resizeCanvas();
      updateTargetFromScroll();
    },
    { passive: true }
  );

  resizeCanvas();
  updateTargetFromScroll();
  currentFrame = targetFrame;
  preloadFrames();
  requestAnimationFrame(tick);

  /* =========================================================
     2. HERO AVATAR FALLBACKS
     ========================================================= */
  document.querySelectorAll(".avatar-circle img").forEach((img) => {
    img.addEventListener("error", () => {
      const initials = img.dataset.initials || "";
      const fallback = document.createElement("span");
      fallback.className = "avatar-fallback";
      fallback.textContent = initials;
      img.replaceWith(fallback);
    });
  });

  /* =========================================================
     3. TRAVELER STORIES INTERACTIVE TABS
     ========================================================= */
  const TRAVELER_STORIES = [
    {
      id: "paris-provence",
      tabLabel: "PARIS & PROVENCE",
      portrait:
        "https://res.cloudinary.com/dkcpmr7a4/image/upload/f_auto/q_auto/Screenshot_2026-12-07_134034.png",
      portraitAlt: "Eiffel Tower illuminated above the clouds at night in Paris",
      initials: "CL",
      quote:
        "“WE WASTED WEEKS ON GENERIC BOOKING SITES, BUT WITH PARIS TRAVEL EVERY BOUTIQUE HOTEL, TRAIN TRANSFER, AND LOCAL EXPERIENCE FELT EFFORTLESS FROM DAY ONE.”",
      metrics: [
        { value: "10 Days", label: "Hand-Planned Route" },
        { value: "22%", label: "Saved vs. Booking Solo" },
        { value: "24/7", label: "Live Trip Support" },
      ],
      author: "CLAIRE LAURENT",
      tripMeta: "Paris & Provence Escape · Lyon",
    },
    {
      id: "swiss-como",
      tabLabel: "SWISS ALPS & COMO",
      portrait: "assets/images/avatar_user_2_1796626792464.jpg",
      portraitAlt: "Priya Sharma portrait",
      initials: "PS",
      quote:
        "“HONEST PRICES WITH ZERO SURPRISES AND FRIENDLY WHATSAPP SUPPORT FROM OUR FIRST CALL TO THE DAY WE FLEW HOME. THE SMOOTHEST FAMILY HOLIDAY WE HAVE TAKEN.”",
      metrics: [
        { value: "4 Cities", label: "Scenic Rail Transfers" },
        { value: "12 Days", label: "Custom Family Trip" },
        { value: "5.0★", label: "Traveler Rating" },
      ],
      author: "PRIYA SHARMA",
      tripMeta: "Swiss Alps & Lake Como · London",
    },
    {
      id: "amalfi-rome",
      tabLabel: "AMALFI & ROME",
      portrait: "assets/images/avatar_user_4_1796626791701.jpg",
      portraitAlt: "Daniel Brooks portrait",
      initials: "DB",
      quote:
        "“WE TOLD PARIS TRAVEL WHERE WE WANTED TO GO AND OUR BUDGET, AND THEY PLANNED A COASTAL ITINERARY WE NEVER COULD HAVE PULLED TOGETHER ON OUR OWN.”",
      metrics: [
        { value: "8 Days", label: "Tailored Itinerary" },
        { value: "3 Stays", label: "Boutique Properties" },
        { value: "15 Min", label: "Avg. WhatsApp Reply" },
      ],
      author: "DANIEL BROOKS",
      tripMeta: "Amalfi Coast & Rome · Toronto",
    },
  ];

  const storyTabButtons = document.querySelectorAll("[data-story-id]");
  const portraitWrap = document.getElementById("story-portrait-wrap");
  const quoteEl = document.getElementById("story-quote");
  const metricsEl = document.getElementById("story-metrics");
  const authorEl = document.getElementById("story-author");
  const metaEl = document.getElementById("story-meta");

  let currentStoryId = TRAVELER_STORIES[0].id;
  let metricAnimRunId = 0;

  function animateMetrics() {
    const runId = ++metricAnimRunId;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const metricValueEls = metricsEl.querySelectorAll(".metric-value");
    if (reducedMotion) return;

    const parsed = Array.from(metricValueEls).map((el) => {
      const targetText = el.dataset.targetValue || el.textContent || "";
      // Match simple leading integer or decimal (avoiding ratios like "24/7")
      const match = targetText.includes("/") ? null : targetText.match(/^(\d+(?:\.\d+)?)(.*)$/);
      return { el, targetText, match };
    });

    const duration = 680;
    const start = performance.now();

    function step(now) {
      if (runId !== metricAnimRunId) return;
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);

      parsed.forEach(({ el, targetText, match }) => {
        if (!match) {
          el.textContent = targetText;
          return;
        }
        const endNum = parseFloat(match[1]);
        const decimals = match[1].includes(".") ? match[1].split(".")[1].length : 0;
        const suffix = match[2] || "";
        const val = endNum * eased;
        el.textContent = (decimals > 0 ? val.toFixed(decimals) : Math.round(val)) + suffix;
        if (t >= 1) {
          el.textContent = targetText;
        }
      });

      if (t < 1) {
        requestAnimationFrame(step);
      }
    }

    requestAnimationFrame(step);
  }

  function renderStory(storyId, animateSwap = false) {
    const story =
      TRAVELER_STORIES.find((item) => item.id === storyId) || TRAVELER_STORIES[0];
    currentStoryId = story.id;

    storyTabButtons.forEach((btn) => {
      const isActive = btn.dataset.storyId === story.id;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    portraitWrap.innerHTML = "";
    const img = document.createElement("img");
    img.src = story.portrait;
    img.alt = story.portraitAlt;
    img.referrerPolicy = "no-referrer";
    if (animateSwap) {
      img.className = "story-animate";
    }
    img.addEventListener("error", () => {
      const fallback = document.createElement("div");
      fallback.className = "portrait-fallback";
      fallback.textContent = story.initials;
      portraitWrap.innerHTML = "";
      portraitWrap.appendChild(fallback);
    });
    portraitWrap.appendChild(img);

    quoteEl.textContent = story.quote;

    metricsEl.innerHTML = "";
    story.metrics.forEach((metric) => {
      const item = document.createElement("div");
      item.className = "metric-item";

      const val = document.createElement("span");
      val.className = "metric-value";
      val.dataset.targetValue = metric.value;
      val.textContent = metric.value;

      const lbl = document.createElement("span");
      lbl.className = "metric-label";
      lbl.textContent = metric.label;

      item.append(val, lbl);
      metricsEl.appendChild(item);
    });

    authorEl.textContent = `— ${story.author}`;
    metaEl.textContent = story.tripMeta;

    if (animateSwap) {
      [quoteEl, metricsEl, authorEl, metaEl].forEach((el) => {
        el.classList.remove("story-animate");
        void el.offsetWidth;
        el.classList.add("story-animate");
      });
      animateMetrics();
    }
  }

  storyTabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.storyId === currentStoryId) return;
      renderStory(btn.dataset.storyId, true);
    });
  });

  renderStory(TRAVELER_STORIES[0].id, false);

  /* =========================================================
     4. NAVIGATION & BANNER MODAL
     ========================================================= */
  const HOLIDAY_PACKAGES = [
    {
      name: "Paris & Provence Escape",
      spec: "7 Days · 4-Star Boutique Stays · Private Transfers",
      detail:
        "Curated Eiffel district mornings, Loire chateaux day trips, and local culinary tastings.",
      price: "$2,450 / guest",
    },
    {
      name: "Swiss Alps & Lake Como",
      spec: "9 Days · Scenic Rail Passes · Hand-Picked Hotels",
      detail:
        "Panoramic alpine rail routes paired with lakeside villas and flexible daily pacing.",
      price: "$3,180 / guest",
    },
    {
      name: "Amalfi Coast & Rome Classics",
      spec: "8 Days · Guided Heritage Walks · Coastal Ferries",
      detail:
        "Private skip-the-line cultural visits in Rome followed by four unhurried nights on the coast.",
      price: "$2,890 / guest",
    },
  ];

  const SERVICES_LIST = [
    {
      title: "01. Personal Itinerary Design",
      detail:
        "Every route, hotel, and transfer is planned around your dates, pace, and budget.",
    },
    {
      title: "02. Honest, Transparent Pricing",
      detail:
        "Clear itemized quotes with no hidden agency markups or surprise local fees.",
    },
    {
      title: "03. Door-to-Door Live Support",
      detail:
        "Direct access to your dedicated Paris Travel advisor from your first call until you return home.",
    },
  ];

  const BLOG_ARTICLES = [
    {
      date: "November 2026",
      readTime: "4 min read",
      title: "How to Choose the Right Paris Arrondissement for Your Stay",
      summary:
        "A practical neighborhood guide comparing walkability, dining, and boutique hotel charm.",
    },
    {
      date: "October 2026",
      readTime: "5 min read",
      title: "Planning a Multi-City European Trip Without Rushing",
      summary:
        "Why three nights per stop and direct morning trains transform the pace of your holiday.",
    },
  ];

  const MODAL_TITLES = {
    packages: "Holiday Packages",
    "custom-trips": "Custom Trips",
    about: "About Paris Travel",
    services: "Our Travel Services",
    blog: "Paris Travel Journal",
    "plan-trip": "Plan My Trip",
    whatsapp: "Chat on WhatsApp",
  };

  let activeModal = null;
  let tripStyle = "Holiday Package";

  const modalBackdrop = document.getElementById("banner-modal");
  const modalPanel = document.getElementById("modal-panel");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const modalCloseBtn = document.getElementById("modal-close-btn");

  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileNav = document.getElementById("mobile-nav");
  const iconMenu = document.getElementById("icon-menu");
  const iconClose = document.getElementById("icon-close");
  const navButtons = document.querySelectorAll("[data-nav-label]");

  function setActiveNav(label) {
    navButtons.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.navLabel === label);
    });
  }

  function setMobileMenu(open) {
    mobileNav.hidden = !open;
    mobileMenuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    iconMenu.style.display = open ? "none" : "block";
    iconClose.style.display = open ? "block" : "none";
  }

  mobileMenuBtn.addEventListener("click", () => {
    setMobileMenu(mobileNav.hidden);
  });

  function closeModal() {
    activeModal = null;
    modalBackdrop.hidden = true;
    modalBody.innerHTML = "";
    setActiveNav("Home");
  }

  function createArrowIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "14");
    svg.setAttribute("height", "14");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>';
    return svg;
  }

  function createMessageIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML =
      '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>';
    return svg;
  }

  function createCheckIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "24");
    svg.setAttribute("height", "24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = '<path d="M20 6 9 17l-5-5"/>';
    return svg;
  }

  function renderFormSection(section) {
    const form = document.createElement("form");
    form.className = "modal-form";
    form.noValidate = true;

    if (section !== "whatsapp") {
      const styleRow = document.createElement("div");
      styleRow.className = "trip-style-row";

      const btnPackage = document.createElement("button");
      btnPackage.type = "button";
      btnPackage.textContent = "Holiday Packages";

      const btnCustom = document.createElement("button");
      btnCustom.type = "button";
      btnCustom.textContent = "Custom Trips";

      const syncStyleButtons = () => {
        btnPackage.className = `trip-style-btn ${
          tripStyle === "Holiday Package" ? "is-selected" : ""
        }`;
        btnCustom.className = `trip-style-btn ${
          tripStyle === "Custom Trip" ? "is-selected" : ""
        }`;
      };

      btnPackage.addEventListener("click", () => {
        tripStyle = "Holiday Package";
        syncStyleButtons();
      });

      btnCustom.addEventListener("click", () => {
        tripStyle = "Custom Trip";
        syncStyleButtons();
      });

      syncStyleButtons();
      styleRow.append(btnPackage, btnCustom);
      form.appendChild(styleRow);
    }

    const nameGroup = document.createElement("div");
    const nameLabel = document.createElement("label");
    nameLabel.className = "form-label";
    nameLabel.htmlFor = "trip-name";
    nameLabel.textContent = "Full Name";
    const nameInput = document.createElement("input");
    nameInput.id = "trip-name";
    nameInput.type = "text";
    nameInput.placeholder = "Claire Laurent";
    nameInput.className = "form-input";
    nameGroup.append(nameLabel, nameInput);

    const contactGroup = document.createElement("div");
    const contactLabel = document.createElement("label");
    contactLabel.className = "form-label";
    contactLabel.htmlFor = "trip-contact";
    contactLabel.textContent =
      section === "whatsapp" ? "WhatsApp Number" : "Email Address";
    const contactInput = document.createElement("input");
    contactInput.id = "trip-contact";
    contactInput.type = section === "whatsapp" ? "tel" : "email";
    contactInput.placeholder =
      section === "whatsapp" ? "+33 6 12 34 56 78" : "claire@example.com";
    contactInput.className = "form-input";
    contactGroup.append(contactLabel, contactInput);

    const destGroup = document.createElement("div");
    const destLabel = document.createElement("label");
    destLabel.className = "form-label";
    destLabel.htmlFor = "trip-destination";
    destLabel.textContent = "Where would you like to travel?";
    const destInput = document.createElement("input");
    destInput.id = "trip-destination";
    destInput.type = "text";
    destInput.placeholder = "Paris, Swiss Alps, Amalfi Coast...";
    destInput.className = "form-input";
    destGroup.append(destLabel, destInput);

    const errorEl = document.createElement("p");
    errorEl.className = "form-error";
    errorEl.hidden = true;

    const actions = document.createElement("div");
    actions.className = "form-actions";

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn-form-cancel";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", closeModal);

    const submitBtn = document.createElement("button");
    submitBtn.type = "submit";
    submitBtn.className = "btn-form-submit";
    if (section === "whatsapp") {
      submitBtn.appendChild(createMessageIcon());
    }
    const submitLabel = document.createElement("span");
    submitLabel.textContent =
      section === "whatsapp" ? "Start WhatsApp Chat" : "Plan My Trip";
    submitBtn.appendChild(submitLabel);

    actions.append(cancelBtn, submitBtn);
    form.append(nameGroup, contactGroup, destGroup, errorEl, actions);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const nameVal = nameInput.value.trim();
      const contactVal = contactInput.value.trim();
      const destVal = destInput.value.trim();

      if (!nameVal) {
        errorEl.textContent = "Please enter your name.";
        errorEl.hidden = false;
        return;
      }
      if (!contactVal) {
        errorEl.textContent =
          section === "whatsapp"
            ? "Please enter your WhatsApp phone number."
            : "Please enter a valid email address.";
        errorEl.hidden = false;
        return;
      }
      if (
        section !== "whatsapp" &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactVal)
      ) {
        errorEl.textContent = "Please enter a valid email address.";
        errorEl.hidden = false;
        return;
      }

      const successBox = document.createElement("div");
      successBox.className = "modal-success-box";

      const iconCircle = document.createElement("div");
      iconCircle.className = "success-icon-circle";
      iconCircle.appendChild(createCheckIcon());

      const heading = document.createElement("h3");
      heading.className = "modal-card-title";
      heading.textContent =
        section === "whatsapp"
          ? "WhatsApp Advisor Connected"
          : "Trip Request Received";

      const message = document.createElement("p");
      message.className = "modal-card-text";
      message.style.maxWidth = "440px";
      message.textContent =
        section === "whatsapp"
          ? `Thank you, ${nameVal}. A Paris Travel specialist is messaging you on WhatsApp at ${contactVal} right now.`
          : `Thank you, ${nameVal}. Our travel team is preparing your ${tripStyle.toLowerCase()} proposal${
              destVal ? ` for ${destVal}` : ""
            } and will reach out to ${contactVal}.`;

      const returnBtn = document.createElement("button");
      returnBtn.type = "button";
      returnBtn.className = "btn-form-submit";
      returnBtn.textContent = "Return to Banner";
      returnBtn.addEventListener("click", closeModal);

      successBox.append(iconCircle, heading, message, returnBtn);
      modalBody.innerHTML = "";
      modalBody.appendChild(successBox);
    });

    modalBody.appendChild(form);
  }

  function openModal(section) {
    if (!section) {
      closeModal();
      return;
    }

    activeModal = section;
    if (section === "custom-trips") {
      tripStyle = "Custom Trip";
    } else if (section === "plan-trip") {
      tripStyle = "Holiday Package";
    }

    modalTitle.textContent = MODAL_TITLES[section] || "";
    modalBody.innerHTML = "";

    if (section === "packages") {
      const stack = document.createElement("div");
      stack.className = "modal-stack";

      HOLIDAY_PACKAGES.forEach((pkg) => {
        const card = document.createElement("div");
        card.className = "modal-card modal-package-card";

        const info = document.createElement("div");
        info.className = "modal-pkg-info";

        const title = document.createElement("h3");
        title.className = "modal-card-title";
        title.textContent = pkg.name;

        const spec = document.createElement("p");
        spec.className = "modal-card-spec";
        spec.textContent = pkg.spec;

        const detail = document.createElement("p");
        detail.className = "modal-card-text";
        detail.textContent = pkg.detail;

        info.append(title, spec, detail);

        const right = document.createElement("div");
        right.className = "modal-pkg-actions";

        const price = document.createElement("span");
        price.className = "modal-pkg-price";
        price.textContent = pkg.price;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "modal-pill-btn";
        const span = document.createElement("span");
        span.textContent = "Plan This Trip";
        btn.append(span, createArrowIcon());
        btn.addEventListener("click", () => openModal("plan-trip"));

        right.append(price, btn);
        card.append(info, right);
        stack.appendChild(card);
      });

      modalBody.appendChild(stack);
    } else if (section === "about") {
      const stack = document.createElement("div");
      stack.className = "modal-stack";

      const p = document.createElement("p");
      p.className = "modal-card-text";
      p.style.fontSize = "15px";
      p.textContent =
        "Paris Travel crafts hand-planned holidays with honest pricing and personal support from your very first call to the day you return home. Whether you choose a curated Holiday Package or a tailor-made Custom Trip, our advisors handle every detail.";

      const grid = document.createElement("div");
      grid.className = "modal-about-grid";

      const box1 = document.createElement("div");
      box1.className = "modal-about-box";
      box1.innerHTML =
        '<div style="font-size:14px;font-weight:600;color:#fff;">Holiday Packages</div><div style="margin-top:4px;font-size:12px;color:#fff;">Your Dream Holiday, Planned for You</div>';

      const box2 = document.createElement("div");
      box2.className = "modal-about-box";
      box2.innerHTML =
        '<div style="font-size:14px;font-weight:600;color:#fff;">Custom Trips</div><div style="margin-top:4px;font-size:12px;color:#fff;">Tell Us Where, We\'ll Plan the Rest</div>';

      grid.append(box1, box2);
      stack.append(p, grid);
      modalBody.appendChild(stack);
    } else if (section === "services") {
      const stack = document.createElement("div");
      stack.className = "modal-stack";

      SERVICES_LIST.forEach((service) => {
        const card = document.createElement("div");
        card.className = "modal-card";

        const title = document.createElement("h3");
        title.className = "modal-card-title";
        title.style.fontSize = "16px";
        title.textContent = service.title;

        const detail = document.createElement("p");
        detail.className = "modal-card-text";
        detail.style.marginTop = "6px";
        detail.textContent = service.detail;

        card.append(title, detail);
        stack.appendChild(card);
      });

      const ctaWrap = document.createElement("div");
      ctaWrap.style.display = "flex";
      ctaWrap.style.justifyContent = "flex-end";
      ctaWrap.style.paddingTop = "8px";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-form-submit";
      const span = document.createElement("span");
      span.textContent = "Plan My Trip";
      btn.append(span, createArrowIcon());
      btn.addEventListener("click", () => openModal("plan-trip"));

      ctaWrap.appendChild(btn);
      stack.appendChild(ctaWrap);
      modalBody.appendChild(stack);
    } else if (section === "blog") {
      const stack = document.createElement("div");
      stack.className = "modal-stack";

      BLOG_ARTICLES.forEach((post) => {
        const article = document.createElement("article");
        article.className = "modal-card";

        const meta = document.createElement("div");
        meta.style.display = "flex";
        meta.style.alignItems = "center";
        meta.style.gap = "8px";
        meta.style.fontSize = "12px";
        meta.style.color = "#fff";
        meta.textContent = `${post.date} · ${post.readTime}`;

        const title = document.createElement("h3");
        title.className = "modal-card-title";
        title.style.marginTop = "8px";
        title.textContent = post.title;

        const summary = document.createElement("p");
        summary.className = "modal-card-text";
        summary.style.marginTop = "6px";
        summary.textContent = post.summary;

        article.append(meta, title, summary);
        stack.appendChild(article);
      });

      modalBody.appendChild(stack);
    } else {
      renderFormSection(section);
    }

    modalBackdrop.hidden = false;
  }

  document.querySelectorAll("[data-modal]").forEach((el) => {
    el.addEventListener("click", (event) => {
      if (el.tagName === "A") {
        event.preventDefault();
      }
      const label = el.dataset.navLabel;
      const modalName = el.dataset.modal;
      if (label) {
        setActiveNav(label);
        setMobileMenu(false);
      }
      openModal(modalName || null);
    });
  });

  modalCloseBtn.addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", closeModal);
  modalPanel.addEventListener("click", (event) => event.stopPropagation());

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && activeModal) {
      closeModal();
    }
  });

  /* =========================================================
     5. SCROLL-TRIGGERED SECTION & CARD ANIMATIONS
     ========================================================= */
  const revealSections = document.querySelectorAll("[data-reveal-section]");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setSectionRevealed(section, visible) {
    const items = section.querySelectorAll(".reveal");
    items.forEach((el) => {
      el.classList.toggle("is-visible", visible);
    });
    if (visible && section.classList.contains("testimonials-section")) {
      animateMetrics();
    }
  }

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealSections.forEach((section) => setSectionRevealed(section, true));
  } else {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setSectionRevealed(entry.target, true);
          } else if (entry.intersectionRatio === 0) {
            setSectionRevealed(entry.target, false);
          }
        });
      },
      {
        threshold: [0, 0.14],
        rootMargin: "0px 0px -40px 0px",
      }
    );

    revealSections.forEach((section) => {
      sectionObserver.observe(section);
      const rect = section.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) {
        setSectionRevealed(section, true);
      }
    });
  }
})();
