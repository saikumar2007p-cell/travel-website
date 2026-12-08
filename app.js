(() => {
  /* =========================================================
     0. CONTACT CONFIG (Phone number & email settings)
     ========================================================= */
  const CONTACT_CONFIG = {
    whatsappNumber: "916303736452",
    whatsappDefaultMessage: "Hi, I visited your website and would like to connect.",
    emailAddress: "saikumar2007p@gmail.com",
    emailSubject: "Website Inquiry",
    emailBody: "Hi, I visited your website and would like to connect.",
  };

  function buildWhatsAppUrl(message = CONTACT_CONFIG.whatsappDefaultMessage) {
    return `https://wa.me/${CONTACT_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
  }

  function buildMailtoUrl(
    subject = CONTACT_CONFIG.emailSubject,
    body = CONTACT_CONFIG.emailBody
  ) {
    return `mailto:${CONTACT_CONFIG.emailAddress}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  }

  document.querySelectorAll("[data-whatsapp-link]").forEach((link) => {
    link.setAttribute("href", buildWhatsAppUrl());
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener noreferrer");
    if (!link.getAttribute("aria-label")) {
      link.setAttribute("aria-label", "Chat on WhatsApp");
    }
  });

  document.querySelectorAll("[data-email-link]").forEach((link) => {
    link.setAttribute("href", buildMailtoUrl());
    if (!link.getAttribute("aria-label")) {
      link.setAttribute("aria-label", "Send an email");
    }
  });

  /* =========================================================
     1. LIGHTWEIGHT SCROLL-LINKED CANVAS FRAME ANIMATION
     ========================================================= */
  const FRAME_COUNT = 300;
  const DAMPING = 10;
  const isMobile = window.innerWidth < 768;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const CONCURRENCY = isMobile ? 4 : 6;
  const FRAME_STEP = saveData ? 12 : isMobile ? 6 : 4;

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
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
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

    // Cleanly remove the bottom-right corner sparkle using the clean area directly below it
    const wmX = offsetX + drawW * 0.865;
    const wmY = offsetY + drawH * 0.774;
    const wmW = drawW * 0.082;
    const wmH = drawH * 0.118;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(wmX + wmW * 0.5, wmY + wmH * 0.5, wmW * 0.5, wmH * 0.5, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(
      img,
      imgW * 0.865,
      imgH * 0.892,
      imgW * 0.082,
      imgH * 0.104,
      wmX,
      wmY,
      wmW,
      wmH
    );
    ctx.restore();
  }

  function findLoadedBelow(index) {
    for (let i = Math.floor(index); i >= 0; i--) {
      if (loaded[i]) return i;
    }
    for (let i = Math.ceil(index); i < FRAME_COUNT; i++) {
      if (loaded[i]) return i;
    }
    return -1;
  }

  function findLoadedAbove(index) {
    for (let i = Math.ceil(index); i < FRAME_COUNT; i++) {
      if (loaded[i]) return i;
    }
    return -1;
  }

  function renderFrame(position) {
    const clamped = Math.max(0, Math.min(FRAME_COUNT - 1, position));
    const prevIdx = findLoadedBelow(clamped);
    if (prevIdx === -1) return;

    const nextIdx = findLoadedAbove(clamped);

    ctx.globalAlpha = 1;
    drawCover(frames[prevIdx], 1);

    if (nextIdx > prevIdx) {
      const blend = (clamped - prevIdx) / (nextIdx - prevIdx);
      if (blend > 0.01) {
        drawCover(frames[nextIdx], blend);
      }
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
      if (loaded[index]) {
        resolve();
        return;
      }
      const img = new Image();
      img.decoding = "async";
      img.src = framePath(index);

      const markReady = () => {
        frames[index] = img;
        loaded[index] = 1;
        if (index === 0 || Math.abs(index - currentFrame) < 12) {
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

  async function runQueue(indices) {
    let cursor = 0;
    const workers = Array.from({ length: CONCURRENCY }, async () => {
      while (cursor < indices.length) {
        const idx = indices[cursor++];
        await loadSingleFrame(idx);
      }
    });
    await Promise.all(workers);
  }

  async function preloadFrames() {
    await loadSingleFrame(0);

    // Load coarse keyframes first so full-page scrubbing responds immediately
    const coarse = [];
    for (let i = 16; i < FRAME_COUNT; i += 16) {
      coarse.push(i);
    }
    coarse.push(FRAME_COUNT - 1);
    await runQueue(coarse);

    if (saveData) return;

    // Backfill at adaptive stride (every 4th frame desktop, 6th frame mobile)
    const dense = [];
    for (let i = FRAME_STEP; i < FRAME_COUNT; i += FRAME_STEP) {
      if (!loaded[i]) dense.push(i);
    }
    await runQueue(dense);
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
     2. HERO WINDOW DESTINATION CYCLE & MOUSE PARALLAX
     ========================================================= */
  const destinationsList = Array.isArray(window.DESTINATIONS) ? window.DESTINATIONS : [];
  const windowPortal = document.getElementById("hero-window-portal");
  const windowGlass = document.getElementById("window-glass");
  const windowSlots = [
    document.getElementById("window-img-a"),
    document.getElementById("window-img-b"),
  ].filter(Boolean);
  const windowLabelEl = document.getElementById("window-dest-label");
  const ROTATION_MS = 3000;
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let activeWindowIdx = 0;
  let activeSlotIdx = 0;
  let windowRotationTimer = null;
  let windowLoadToken = 0;
  const preloadedImagePromises = new Map();
  const preloadedImageReady = new Map();

  function preloadImage(src) {
    if (!src) return Promise.resolve(false);
    if (preloadedImagePromises.has(src)) {
      return preloadedImagePromises.get(src);
    }
    const promise = new Promise((resolve) => {
      const loader = new Image();
      loader.onload = () => {
        preloadedImageReady.set(src, true);
        resolve(true);
      };
      loader.onerror = () => {
        preloadedImageReady.set(src, false);
        resolve(false);
      };
      loader.src = src;
      if (loader.complete) {
        const ok = loader.naturalWidth > 0;
        preloadedImageReady.set(src, ok);
        resolve(ok);
      }
    });
    preloadedImagePromises.set(src, promise);
    return promise;
  }

  function preloadDestinationImage(index) {
    if (destinationsList.length === 0) return;
    const safeIdx = ((index % destinationsList.length) + destinationsList.length) % destinationsList.length;
    const nextDest = destinationsList[safeIdx];
    if (!nextDest || !nextDest.image) return;
    preloadImage(nextDest.image);
  }

  function setWindowFallback(isFallback, labelText) {
    if (windowGlass) {
      windowGlass.classList.toggle("is-fallback", isFallback);
    }
    if (isFallback) {
      windowSlots.forEach((slot) => slot.classList.remove("is-active"));
    }
    if (windowLabelEl) {
      windowLabelEl.textContent = labelText;
    }
  }

  function showWindowDestination(index, skippedCount = 0) {
    if (destinationsList.length === 0 || windowSlots.length === 0) {
      console.warn("[Paris Travel] No destinations found in window.DESTINATIONS for hero preview.");
      setWindowFallback(true, "Destinations unavailable");
      return;
    }

    const total = destinationsList.length;
    if (skippedCount >= total) {
      console.warn("[Paris Travel] All hero destination preview images failed to load.");
      setWindowFallback(true, "Preview unavailable");
      return;
    }

    const safeIdx = ((index % total) + total) % total;
    const dest = destinationsList[safeIdx];
    activeWindowIdx = safeIdx;

    if (!dest || !dest.image) {
      console.warn(`[Paris Travel] Missing image path for hero destination "${dest && dest.name ? dest.name : safeIdx}"; skipping.`);
      showWindowDestination(safeIdx + 1, skippedCount + 1);
      return;
    }

    const token = ++windowLoadToken;
    const currentSlot = windowSlots[activeSlotIdx];
    const currentSrc = currentSlot ? currentSlot.getAttribute("src") : "";
    const isAlreadyShowing = Boolean(currentSrc === dest.image && currentSlot.classList.contains("is-active"));
    const nextSlotIdx = isAlreadyShowing
      ? activeSlotIdx
      : windowSlots.length > 1
        ? 1 - activeSlotIdx
        : 0;
    const targetSlot = windowSlots[nextSlotIdx];

    const commitSlide = () => {
      if (token !== windowLoadToken) return;
      targetSlot.onerror = null;
      if (targetSlot.getAttribute("src") !== dest.image) {
        targetSlot.src = dest.image;
      }
      targetSlot.alt = dest.alt || dest.name || "Destination preview";
      setWindowFallback(false, dest.name || "");
      if (currentSlot && currentSlot !== targetSlot) {
        currentSlot.classList.remove("is-active");
      }
      targetSlot.classList.add("is-active");
      activeSlotIdx = nextSlotIdx;
      preloadDestinationImage(safeIdx + 1);
    };

    const skipFailed = () => {
      if (token !== windowLoadToken) return;
      console.warn(`[Paris Travel] Failed to load hero preview image "${dest.image}" for "${dest.name || safeIdx}"; skipping.`);
      showWindowDestination(safeIdx + 1, skippedCount + 1);
    };

    if (isAlreadyShowing && (!currentSlot.complete || currentSlot.naturalWidth > 0)) {
      commitSlide();
      return;
    }

    if (preloadedImageReady.get(dest.image) === true) {
      commitSlide();
      return;
    }

    preloadImage(dest.image).then((ok) => {
      if (ok) {
        commitSlide();
      } else {
        skipFailed();
      }
    });
  }

  function stopWindowRotation() {
    if (windowRotationTimer !== null) {
      window.clearInterval(windowRotationTimer);
      windowRotationTimer = null;
    }
  }

  function startWindowRotation() {
    stopWindowRotation();
    if (destinationsList.length <= 1 || document.visibilityState === "hidden") {
      return;
    }
    windowRotationTimer = window.setInterval(() => {
      if (document.visibilityState !== "hidden") {
        showWindowDestination(activeWindowIdx + 1);
      }
    }, ROTATION_MS);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      stopWindowRotation();
    } else {
      startWindowRotation();
    }
  });

  window.addEventListener("pagehide", stopWindowRotation);
  window.addEventListener("beforeunload", stopWindowRotation);

  showWindowDestination(0);
  startWindowRotation();

  const heroFrame = document.getElementById("hero-frame");
  const parisDisplay = document.getElementById("paris-display");
  const reducedMotion = reducedMotionQuery.matches;
  const supportsHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (heroFrame && parisDisplay && windowPortal && !reducedMotion && supportsHover) {
    heroFrame.addEventListener("mousemove", (event) => {
      const rect = heroFrame.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;

      parisDisplay.style.setProperty("--px", `${(-nx * 22).toFixed(1)}px`);
      parisDisplay.style.setProperty("--py", `${(-ny * 12).toFixed(1)}px`);
      windowPortal.style.setProperty("--wx", `${(nx * 10).toFixed(1)}px`);
      windowPortal.style.setProperty("--wy", `${(ny * 8).toFixed(1)}px`);
    });

    heroFrame.addEventListener("mouseleave", () => {
      parisDisplay.style.setProperty("--px", "0px");
      parisDisplay.style.setProperty("--py", "0px");
      windowPortal.style.setProperty("--wx", "0px");
      windowPortal.style.setProperty("--wy", "0px");
    });
  }

  /* =========================================================
     3. RENDER POPULAR DESTINATIONS & QUOTE PREFILL
     ========================================================= */
  const destinationsGrid = document.getElementById("destinations-grid");
  const inlineDestinationSelect = document.getElementById("inline-destination");
  const inlineNameInput = document.getElementById("inline-name");
  const quoteSection = document.getElementById("quote-section");

  function formatInr(amount) {
    return `₹${Number(amount).toLocaleString("en-IN")}`;
  }

  function createWhatsAppIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "15");
    svg.setAttribute("height", "15");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>';
    return svg;
  }

  if (destinationsGrid && destinationsList.length > 0) {
    destinationsGrid.innerHTML = "";
    const delays = [80, 160, 240];

    destinationsList.forEach((dest, index) => {
      const formattedPrice = formatInr(dest.priceInr);
      const durationText = `${dest.days} Days / ${dest.nights} Nights`;

      const card = document.createElement("article");
      card.className = "dest-card reveal reveal-up";
      card.style.setProperty("--reveal-delay", `${delays[index % 3]}ms`);
      if (index >= 6) {
        card.classList.add("is-extra-dest");
        card.hidden = true;
      }

      const imgWrap = document.createElement("div");
      imgWrap.className = "dest-img-wrap";

      const img = document.createElement("img");
      img.src = dest.image || "";
      img.alt = dest.alt || dest.name;
      img.width = 1200;
      img.height = 900;
      img.loading = "lazy";
      img.addEventListener("error", () => {
        console.warn(`[Paris Travel] Failed to load destination card image "${dest.image}" for "${dest.name}".`);
        img.style.opacity = "0";
      }, { once: true });
      if (!dest.image) {
        console.warn(`[Paris Travel] Missing image path for destination card "${dest.name}".`);
        img.style.opacity = "0";
      }

      const overlay = document.createElement("div");
      overlay.className = "dest-img-overlay";

      const durationEl = document.createElement("div");
      durationEl.className = "dest-duration";
      durationEl.textContent = durationText;

      const fromEl = document.createElement("span");
      fromEl.className = "dest-price-from";
      fromEl.textContent = "From";

      const priceRow = document.createElement("div");
      priceRow.className = "dest-price-row";

      const priceAmt = document.createElement("span");
      priceAmt.className = "dest-price-amount";
      priceAmt.textContent = formattedPrice;

      const priceUnit = document.createElement("span");
      priceUnit.className = "dest-price-unit";
      priceUnit.textContent = "per person";

      priceRow.append(priceAmt, priceUnit);
      overlay.append(durationEl, fromEl, priceRow);
      imgWrap.append(img, overlay);

      const body = document.createElement("div");
      body.className = "dest-card-body";

      const inclusions = document.createElement("p");
      inclusions.className = "dest-inclusions";
      inclusions.textContent =
        "Twin sharing · Hotels, transfers and sightseeing included · Flights extra";

      const nameEl = document.createElement("h3");
      nameEl.className = "dest-name";
      nameEl.textContent = dest.name;

      const descEl = document.createElement("p");
      descEl.className = "dest-desc";
      descEl.textContent = dest.description;

      const waMessage = `Hi Paris Travel, I'd like a quote for ${dest.name} (${durationText}, From ${formattedPrice} per person).`;
      const waLink = document.createElement("a");
      waLink.className = "dest-cta-btn";
      waLink.href = buildWhatsAppUrl(waMessage);
      waLink.target = "_blank";
      waLink.rel = "noopener noreferrer";
      waLink.setAttribute("aria-label", `Get quote on WhatsApp for ${dest.name}`);
      waLink.append(createWhatsAppIcon());
      const waText = document.createElement("span");
      waText.textContent = "Get quote on WhatsApp";
      waLink.appendChild(waText);

      body.append(inclusions, nameEl, descEl, waLink);
      card.append(imgWrap, body);
      destinationsGrid.appendChild(card);
    });
  }

  if (inlineDestinationSelect && destinationsList.length > 0) {
    inlineDestinationSelect.innerHTML = "";
    destinationsList.forEach((dest) => {
      const opt = document.createElement("option");
      opt.value = dest.name;
      opt.textContent = `${dest.name} (From ${formatInr(dest.priceInr)})`;
      inlineDestinationSelect.appendChild(opt);
    });
    const customOpt = document.createElement("option");
    customOpt.value = "Custom Multi-City Europe";
    customOpt.textContent = "Custom Multi-City Europe";
    inlineDestinationSelect.appendChild(customOpt);
  }

  const viewAllDestBtn = document.getElementById("view-all-dest-btn");
  const extraDestCards = document.querySelectorAll(".is-extra-dest");

  if (viewAllDestBtn && extraDestCards.length > 0) {
    viewAllDestBtn.addEventListener("click", () => {
      const expanding = viewAllDestBtn.getAttribute("aria-expanded") !== "true";
      viewAllDestBtn.setAttribute("aria-expanded", String(expanding));
      const labelEl = viewAllDestBtn.querySelector("span");
      if (labelEl) {
        labelEl.textContent = expanding ? "Show fewer destinations" : "View all destinations";
      }

      extraDestCards.forEach((card) => {
        card.hidden = !expanding;
        if (expanding) {
          card.classList.remove("is-visible");
          requestAnimationFrame(() => {
            card.classList.add("is-visible");
          });
        }
      });

      updateTargetFromScroll();
    });
  }

  /* =========================================================
     5. INLINE QUOTE FORM VALIDATION & SUBMISSION
     ========================================================= */
  const inlineQuoteForm = document.getElementById("inline-quote-form");
  const inlineContactInput = document.getElementById("inline-contact");
  const inlineTravelersInput = document.getElementById("inline-travelers");
  const inlineErrorEl = document.getElementById("inline-form-error");
  const inlineSuccessEl = document.getElementById("inline-form-success");

  if (inlineQuoteForm) {
    inlineQuoteForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const nameVal = (inlineNameInput?.value || "").trim();
      const contactVal = (inlineContactInput?.value || "").trim();
      const destVal = inlineDestinationSelect?.value || "Paris & Provence";
      const travelersVal = (inlineTravelersInput?.value || "").trim();

      inlineSuccessEl.hidden = true;

      if (!nameVal) {
        inlineErrorEl.textContent = "Please enter your name.";
        inlineErrorEl.hidden = false;
        return;
      }
      if (!contactVal || contactVal.length < 5) {
        inlineErrorEl.textContent = "Please enter a valid email address or WhatsApp number.";
        inlineErrorEl.hidden = false;
        return;
      }

      inlineErrorEl.hidden = true;
      inlineSuccessEl.textContent = `Thank you, ${nameVal}! Your ${destVal} proposal${
        travelersVal ? ` (${travelersVal})` : ""
      } is queued — our advisor will send your itemized INR quote to ${contactVal} within 2 hours.`;
      inlineSuccessEl.hidden = false;
      inlineQuoteForm.reset();
    });
  }

  /* =========================================================
     6. TRAVELER STORIES INTERACTIVE TABS & METRIC COUNT-UP
     ========================================================= */
  const TRAVELER_STORIES = [
    {
      id: "paris-provence",
      tabLabel: "PARIS & PROVENCE",
      portrait: "assets/destinations/paris.jpg",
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
      portrait: "assets/destinations/swiss-como.jpg",
      portraitAlt: "Colorful lakeside village along Lake Como in Italy",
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
      portrait: "assets/destinations/amalfi-rome.jpg",
      portraitAlt: "Positano coastal village along the Amalfi Coast in Italy",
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
    if (reducedMotion || !metricsEl) return;

    const metricValueEls = metricsEl.querySelectorAll(".metric-value");
    const parsed = Array.from(metricValueEls).map((el) => {
      const targetText = el.dataset.targetValue || el.textContent || "";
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
    img.width = 1200;
    img.height = 900;
    img.loading = "lazy";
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
     7. NAVIGATION & BANNER MODAL
     ========================================================= */
  const HOLIDAY_PACKAGES = [
    {
      name: "Paris & Provence Escape",
      spec: "7 Days · 4-Star Boutique Stays · Private Transfers",
      detail:
        "Curated Eiffel district mornings, Loire chateaux day trips, and local culinary tastings.",
      price: `From ${formatInr(destinationsList[0]?.priceInr ?? 145000)}`,
    },
    {
      name: "Swiss Alps & Como",
      spec: "8 Days · Scenic Rail Passes · Hand-Picked Hotels",
      detail:
        "Panoramic alpine rail routes paired with lakeside villas and flexible daily pacing.",
      price: `From ${formatInr(destinationsList[1]?.priceInr ?? 195000)}`,
    },
    {
      name: "Amalfi Coast & Rome Classics",
      spec: "8 Days · Guided Heritage Walks · Coastal Ferries",
      detail:
        "Private skip-the-line cultural visits in Rome followed by unhurried nights on the coast.",
      price: `From ${formatInr(destinationsList[2]?.priceInr ?? 175000)}`,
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
        "Clear itemized quotes in INR with no hidden agency markups or surprise local fees.",
    },
    {
      title: "03. Door-to-Door Live Support",
      detail:
        "Direct access to your dedicated Paris Travel advisor from your first call until you return home.",
    },
  ];

  const MODAL_TITLES = {
    packages: "Holiday Packages",
    "custom-trips": "Custom Trips",
    about: "About Paris Travel",
    services: "Our Travel Services",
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
    svg.setAttribute("stroke-width", "2.2");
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
    svg.innerHTML = '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>';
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
      section === "whatsapp" ? "+91 98765 43210" : "claire@example.com";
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

      if (section === "whatsapp") {
        const waIntro = `Hi, I visited your website and would like to connect. Name: ${nameVal}${
          destVal ? `, Destination: ${destVal}` : ""
        }, WhatsApp: ${contactVal}.`;
        window.open(buildWhatsAppUrl(waIntro), "_blank", "noopener,noreferrer");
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
      returnBtn.textContent = "Return to Page";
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
        "Paris Travel crafts hand-planned European holidays with transparent INR pricing and dedicated advisor support from your very first call to the day you return home.";

      const grid = document.createElement("div");
      grid.className = "modal-about-grid";

      const box1 = document.createElement("div");
      box1.className = "modal-about-box";
      box1.innerHTML =
        '<div style="font-size:14px;font-weight:600;color:#fff;">Holiday Packages</div><div style="margin-top:4px;font-size:12px;color:#fbbf24;">Your Dream Holiday, Planned for You</div>';

      const box2 = document.createElement("div");
      box2.className = "modal-about-box";
      box2.innerHTML =
        '<div style="font-size:14px;font-weight:600;color:#fff;">Custom Trips</div><div style="margin-top:4px;font-size:12px;color:#fbbf24;">Tell Us Where, We\'ll Plan the Rest</div>';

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

  document.querySelectorAll(".nav-link-anchor").forEach((anchor) => {
    anchor.addEventListener("click", () => {
      const label = anchor.dataset.navLabel;
      if (label) {
        setActiveNav(label);
        setMobileMenu(false);
      }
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
     8. SCROLL-TRIGGERED SECTION & CARD ANIMATIONS (With 1s Safety Net)
     ========================================================= */
  const revealSections = document.querySelectorAll("[data-reveal-section]");
  const revealedSections = new WeakSet();

  function revealSection(section) {
    if (revealedSections.has(section)) return;
    revealedSections.add(section);

    section.querySelectorAll(".reveal").forEach((el) => {
      el.classList.add("is-visible");
    });
    if (section.classList.contains("features-section")) {
      section.classList.add("is-tower-active");
    }
    if (section.classList.contains("testimonials-section")) {
      animateMetrics();
    }
  }

  function revealVisibleOrPassedSections() {
    const triggerY = window.innerHeight * 0.94;
    revealSections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= triggerY) {
        revealSection(section);
      }
    });
  }

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealSections.forEach((section) => revealSection(section));
  } else {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealSection(entry.target);
          }
        });
      },
      {
        threshold: 0.04,
      }
    );

    revealSections.forEach((section) => {
      sectionObserver.observe(section);
    });

    window.addEventListener("scroll", revealVisibleOrPassedSections, { passive: true });
    revealVisibleOrPassedSections();

    // 1.5-second safety fallback: show visible/passed content and reveal all if observer has not triggered
    setTimeout(() => {
      revealVisibleOrPassedSections();
      document.querySelectorAll(".reveal").forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.15 || !revealedSections.size) {
          el.classList.add("is-visible");
        }
      });
      const featuresEl = document.querySelector(".features-section");
      if (featuresEl && featuresEl.getBoundingClientRect().top < window.innerHeight * 1.15) {
        featuresEl.classList.add("is-tower-active");
      }
    }, 1500);
  }
})();
