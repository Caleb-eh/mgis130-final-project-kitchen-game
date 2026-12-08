/* ==========================================================================
   Kitchen Safety & Culinary Simulator - Core Engine (2_script/script.js)
   Complete Gameplay Loop: Dynamic Tickets, Stocked Pantry/Fridge, Interactive
   Drag-to-Clean Sink, Interactive Prep Counter, Stove & Oven, Safety Station,
   and Plating Window.
   ========================================================================== */

(function () {
  "use strict";

  // --- DOM REFERENCES ---
  const canvas = document.getElementById("kitchen-canvas");
  const ctx = canvas.getContext("2d");

  const orderBadgeEl = document.getElementById("order-badge");
  const recipeTitleEl = document.getElementById("recipe-title");
  const recipeStepsEl = document.getElementById("recipe-steps");
  const changeRecipeBtn = document.getElementById("btn-change-recipe");

  const timerEl = document.getElementById("shift-timer");
  const safetyTextEl = document.getElementById("safety-score-text");
  const safetyFillEl = document.getElementById("safety-meter-fill");
  const toastEl = document.getElementById("feedback-toast");
  const interactPromptEl = document.getElementById("interact-prompt");
  const interactTextEl = document.getElementById("interact-text");

  const heldIconEl = document.getElementById("held-icon");
  const heldNameEl = document.getElementById("held-name");
  const ppeIconEl = document.getElementById("ppe-icon");
  const ppeNameEl = document.getElementById("ppe-name");
  const handsStatusEl = document.getElementById("hands-status");
  const mobileInteractBtn = document.getElementById("btn-mobile-interact");

  const recipePickerOverlay = document.getElementById("recipe-picker-overlay");
  const recipeCardsGrid = document.getElementById("recipe-cards-grid");
  const stationOverlay = document.getElementById("station-overlay");
  const stationModalTitle = document.getElementById("station-modal-title");
  const stationModalBody = document.getElementById("station-modal-body");
  const closeStationBtn = document.getElementById("btn-close-station");

  // --- GAME STATE ---
  const state = {
    ticketBoard: [],
    activeRecipe: null,
    orderCount: 0,
    completedOrders: 0,
    safetyScore: 100,
    timeRemaining: 0,
    overtimeSeconds: 0,
    basket: [],
    platedZones: { top: null, left: null, right: null },
    hasExtinguisher: false,
    wearingOvenMitts: false,
    stoveOnFire: false,
    contaminatedHands: false,
    handCleanProgress: 100,
    tapOn: false,
    tapWasteTimer: 0,
    activeSinkTarget: "hands",
    clawGripActive: false,
    handInjured: false,
    activePrepItemId: null,
    knifePos: 16,
    knifeDir: 1,
    nearbyStation: null,
    activeMinigame: null,
    targetPoint: null,
    animTime: 0,
    chef: {
      x: 400,
      y: 260,
      radius: 20,
      speed: 225
    }
  };

  // --- INPUT TRACKING ---
  const keys = { up: false, down: false, left: false, right: false };
  let toastTimeout = null;

  function formatSeconds(totalSec) {
    const abs = Math.floor(Math.abs(totalSec));
    const mins = Math.floor(abs / 60);
    const secs = abs % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function showToast(message, durationMs = 3000) {
    toastEl.textContent = message;
    toastEl.classList.remove("hidden");
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, durationMs);
  }

  // --- HELPER: APPLY SAFETY PENALTY ---
  function applySafetyPenalty(ruleKey, customMessage) {
    if (customMessage) {
      state.safetyScore = Math.max(0, state.safetyScore - 10);
      showToast(`-10% ${customMessage}`, 3600);
      updateHUD();
      return;
    }
    const rule = SAFETY_RULES[ruleKey];
    if (!rule) return;
    state.safetyScore = Math.max(0, state.safetyScore - rule.penalty);
    showToast(`-${rule.penalty}% ${rule.message}`, 3600);
    updateHUD();
  }

  // --- BUILD DYNAMIC TICKETS (WITH OCCASIONAL CUSTOMER SWAPS) ---
  function buildTicketFromBase(baseRecipe, forceSwap) {
    const hasSubs = Array.isArray(baseRecipe.substitutions) && baseRecipe.substitutions.length > 0;
    const applySwap = hasSubs && forceSwap;
    const chosenSub = applySwap
      ? baseRecipe.substitutions[Math.floor(Math.random() * baseRecipe.substitutions.length)]
      : null;

    const ingredients = baseRecipe.baseIngredients.map((slot) => {
      const finalCatalogId =
        chosenSub && slot.catalogId === chosenSub.swapOutId ? chosenSub.swapInId : slot.catalogId;
      const itemData = INGREDIENT_CATALOG[finalCatalogId];
      return {
        ...itemData,
        plateZone: slot.plateZone
      };
    });

    const ingNames = ingredients.map((i) => i.name).join(", ");
    const steps = [
      `1. Ticket Items: ${ingNames}`,
      `2. Sink: Turn tap on, scrub hands & produce clean, turn tap off`,
      `3. Prep & Stove: Claw Grip to chop on lines, Oven Mitts to cook to 165°F+`,
      `4. Plating Window: Plate all 3 items & ring bell`
    ];

    return {
      id: `${baseRecipe.id}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: chosenSub ? chosenSub.newName : baseRecipe.baseName,
      difficulty: chosenSub ? "SPECIAL ORDER" : baseRecipe.difficulty,
      recommendedTime: baseRecipe.recommendedTime,
      description: baseRecipe.description,
      customerNote: chosenSub ? chosenSub.customerNote : null,
      ingredients,
      steps
    };
  }

  function generateTicketBoard() {
    const shuffled = [...BASE_RECIPES].sort(() => Math.random() - 0.5).slice(0, 3);
    state.ticketBoard = shuffled.map((base, idx) => {
      const shouldSwap = idx === 1 || Math.random() < 0.45;
      return buildTicketFromBase(base, shouldSwap);
    });
  }

  // --- RENDER RECIPE PICKER CARDS ---
  function renderRecipePicker() {
    if (state.ticketBoard.length === 0) {
      generateTicketBoard();
    }

    recipeCardsGrid.innerHTML = "";
    state.ticketBoard.forEach((ticket) => {
      const card = document.createElement("div");
      card.className = `ticket-card ${ticket.customerNote ? "special-ticket" : ""}`;
      const iconsStr = ticket.ingredients.map((i) => i.icon).join(" ");
      const ingListStr = ticket.ingredients.map((i) => i.name).join(" • ");

      card.innerHTML = `
        <div class="ticket-top">
          <span class="${ticket.customerNote ? "swap-badge" : ""}">${ticket.difficulty.toUpperCase()}</span>
          <span class="ticket-time">⏱ ${formatSeconds(ticket.recommendedTime)}</span>
        </div>
        <div class="ticket-title">${ticket.name}</div>
        ${
          ticket.customerNote
            ? `<div class="customer-note-box">📝 ${ticket.customerNote}</div>`
            : `<div class="ticket-desc">${ticket.description}</div>`
        }
        <div class="ticket-icons">${iconsStr}</div>
        <div class="ticket-ing-list">${ingListStr}</div>
        <button type="button" class="start-ticket-btn">Cook This Order</button>
      `;
      card.querySelector(".start-ticket-btn").addEventListener("click", () => {
        selectRecipe(ticket);
      });
      recipeCardsGrid.appendChild(card);
    });
  }

  function selectRecipe(ticket) {
    state.activeRecipe = ticket;
    state.orderCount += 1;
    state.timeRemaining = ticket.recommendedTime;
    state.overtimeSeconds = 0;
    state.basket = [];
    state.platedZones = { top: null, left: null, right: null };
    state.hasExtinguisher = false;
    state.wearingOvenMitts = false;
    state.stoveOnFire = false;
    state.contaminatedHands = false;
    state.handCleanProgress = 100;
    state.tapOn = false;
    state.tapWasteTimer = 0;
    state.activeSinkTarget = "hands";
    state.clawGripActive = false;
    state.handInjured = false;
    state.activePrepItemId = null;
    state.knifePos = 16;
    state.knifeDir = 1;
    state.targetPoint = null;
    state.chef.x = 400;
    state.chef.y = 260;

    orderBadgeEl.textContent = ticket.customerNote ? `SWAP #${state.orderCount}` : `ORDER #${state.orderCount}`;
    recipeTitleEl.textContent = ticket.name;
    changeRecipeBtn.classList.remove("hidden");

    const listHTML = [];
    if (ticket.customerNote) {
      listHTML.push(`<li class="step-item swap-alert">📝 ${ticket.customerNote}</li>`);
    }
    ticket.steps.forEach((step, idx) => {
      listHTML.push(`<li class="step-item ${idx === 0 ? "active" : ""}">${step}</li>`);
    });
    recipeStepsEl.innerHTML = listHTML.join("");

    recipePickerOverlay.classList.add("hidden");
    updateHUD();
    showToast(`Order #${state.orderCount}: ${ticket.name}! Check the ticket carefully at the Fridge & Pantry.`);
  }

  // --- UPDATE HUD ---
  function updateHUD() {
    if (!state.activeRecipe) {
      timerEl.textContent = "--:--";
      timerEl.classList.remove("overtime");
    } else if (state.timeRemaining > 0) {
      timerEl.textContent = formatSeconds(state.timeRemaining);
      timerEl.classList.remove("overtime");
    } else {
      timerEl.textContent = `+${formatSeconds(state.overtimeSeconds)}`;
      timerEl.classList.add("overtime");
    }

    safetyTextEl.textContent = `${state.safetyScore}%`;
    safetyFillEl.style.width = `${state.safetyScore}%`;
    if (state.safetyScore > 70) {
      safetyFillEl.style.backgroundColor = "#16a34a";
    } else if (state.safetyScore > 40) {
      safetyFillEl.style.backgroundColor = "#d97706";
    } else {
      safetyFillEl.style.backgroundColor = "#dc2626";
    }

    if (state.basket.length > 0) {
      heldIconEl.textContent = state.basket.map((i) => i.icon).join("");
      heldNameEl.textContent = `${state.basket.length} / 3 Items`;
    } else {
      heldIconEl.textContent = "🧺";
      heldNameEl.textContent = "Empty";
    }

    if (state.hasExtinguisher) {
      ppeIconEl.textContent = "🧯";
      ppeNameEl.textContent = "Extinguisher";
    } else if (state.wearingOvenMitts) {
      ppeIconEl.textContent = "🧤";
      ppeNameEl.textContent = "Oven Mitts";
    } else {
      ppeIconEl.textContent = "🧯";
      ppeNameEl.textContent = "None";
    }

    if (state.contaminatedHands) {
      handsStatusEl.innerHTML = `<span class="status-dot dirty"></span><span>Hands: <strong>Wash Needed!</strong></span>`;
    } else if (state.handInjured) {
      handsStatusEl.innerHTML = `<span class="status-dot dirty"></span><span>Hands: <strong>Needs Band-Aid!</strong></span>`;
    } else {
      handsStatusEl.innerHTML = `<span class="status-dot clean"></span><span>Hands: <strong>Clean</strong></span>`;
    }
  }

  // --- MINIGAME 1: STOCKED PANTRY & REFRIGERATOR + CHEF'S BASKET ---
  function renderFridgeMinigame() {
    const recipe = state.activeRecipe;
    const allCatalogItems = Object.values(INGREDIENT_CATALOG);
    const pantryStock = allCatalogItems.filter((i) => i.category === "pantry");
    const fridgeStock = allCatalogItems.filter((i) => i.category === "fridge");

    const fridgeMainItems = fridgeStock.slice(0, 5);
    const fridgeDoorItems = fridgeStock.slice(5);

    const buildShelfCell = (item, containerType) => {
      const inBasket = state.basket.some((b) => b.id === item.id);
      const artSVG = INGREDIENT_ART[item.id] || `<span class="stock-emoji">${item.icon}</span>`;
      const vesselClass = containerType === "pantry" ? "wooden-crate" : "fridge-tray";

      return `
        <button
          type="button"
          class="illustrated-slot ${vesselClass} ${inBasket ? "in-basket" : ""}"
          data-catalog-id="${item.id}"
          ${inBasket ? "disabled" : ""}
          title="${item.name}${item.isRawProtein ? " (Raw Protein — Wash Hands After!)" : ""}"
        >
          <div class="art-wrap">${artSVG}</div>
          <span class="slot-caption">${item.name}</span>
          ${inBasket ? `<span class="stock-check">✓</span>` : ""}
        </button>
      `;
    };

    const basketSlotsHTML = [0, 1, 2]
      .map((slotIdx) => {
        const picked = state.basket[slotIdx];
        if (!picked) {
          return `<div class="woven-slot empty"><span>Empty</span></div>`;
        }
        const artSVG = INGREDIENT_ART[picked.id] || `<span>${picked.icon}</span>`;
        return `
          <div class="woven-slot filled">
            <div class="basket-art-wrap">${artSVG}</div>
            <span class="basket-slot-name">${picked.name}</span>
          </div>
        `;
      })
      .join("");

    stationModalBody.innerHTML = `
      <div class="ticket-reminder-bar">
        <div class="reminder-title">ORDER TICKET: <strong>${recipe.name}</strong></div>
        ${
          recipe.customerNote
            ? `<div class="reminder-swap">${recipe.customerNote}</div>`
            : `<div class="reminder-hint">Click the <strong>3 required ingredients</strong> in the Pantry &amp; Fridge to place them in your basket.</div>`
        }
      </div>

      <div class="illustrated-kitchen-scene">
        <!-- LEFT: OPEN WOODEN PANTRY CABINET -->
        <div class="wood-pantry-unit">
          <div class="pantry-door-left"></div>
          <div class="pantry-interior">
            <div class="unit-banner wood-banner">PANTRY &amp; PRODUCE</div>
            <div class="pantry-crates-grid">
              ${pantryStock.map((item) => buildShelfCell(item, "pantry")).join("")}
            </div>
          </div>
          <div class="pantry-door-right"></div>
        </div>

        <!-- RIGHT: OPEN STAINLESS REFRIGERATOR + DOOR -->
        <div class="steel-fridge-unit">
          <div class="fridge-interior">
            <div class="unit-banner steel-banner">REFRIGERATOR (38°F)</div>
            <div class="fridge-shelves-grid">
              ${fridgeMainItems.map((item) => buildShelfCell(item, "fridge")).join("")}
            </div>
          </div>
          <div class="fridge-open-door">
            <div class="door-label">DOOR</div>
            <div class="fridge-door-shelves">
              ${fridgeDoorItems.map((item) => buildShelfCell(item, "fridge")).join("")}
            </div>
          </div>
        </div>
      </div>

      <!-- BOTTOM: WOODEN COUNTERTOP & WOVEN CHEF'S BASKET -->
      <div class="wood-countertop">
        <div class="woven-basket-frame">
          <div class="basket-header">
            <span><strong>CHEF'S BASKET</strong> (${state.basket.length} / ${recipe.ingredients.length})</span>
            <span class="basket-tip">${
              state.basket.length === recipe.ingredients.length
                ? "Basket Ready — Head to the Sink!"
                : "Click required ingredients from shelves"
            }</span>
          </div>
          <div class="basket-slots-row">
            ${basketSlotsHTML}
          </div>
        </div>
      </div>
    `;

    stationModalBody.querySelectorAll(".illustrated-slot").forEach((btn) => {
      btn.addEventListener("click", () => {
        const catalogId = btn.dataset.catalogId;
        const chosenItem = INGREDIENT_CATALOG[catalogId];
        if (!chosenItem || state.basket.some((b) => b.id === catalogId)) return;

        const matchingSlot = recipe.ingredients.find((req) => req.id === catalogId);
        if (!matchingSlot) {
          applySafetyPenalty("WRONG_INGREDIENT");
          return;
        }

        state.basket.push({
          ...matchingSlot,
          washed: !matchingSlot.needsWash,
          washProgress: matchingSlot.needsWash ? 0 : 100,
          chopped: !matchingSlot.needsChop,
          chopCutsDone: [false, false, false],
          sloppyCuts: 0,
          cooked: !matchingSlot.needsCook,
          cooking: false,
          cookProgress: 0
        });

        if (matchingSlot.isRawProtein) {
          state.contaminatedHands = true;
          state.handCleanProgress = 0;
          showToast(`Put ${matchingSlot.name} in basket! Wash your hands at the Sink before touching produce.`);
        } else {
          showToast(`Added ${matchingSlot.name} to your basket!`);
        }

        updateHUD();
        renderFridgeMinigame();
      });
    });
  }

  // --- MINIGAME 2: INTERACTIVE DRAG-TO-CLEAN SINK ---
  function renderSinkMinigame() {
    const washableItems = state.basket.filter((item) => item.needsWash);

    if (state.activeSinkTarget !== "hands") {
      const targetExists = washableItems.some((item) => item.id === state.activeSinkTarget);
      if (!targetExists) {
        state.activeSinkTarget = "hands";
      }
    }

    const activeFood =
      state.activeSinkTarget !== "hands"
        ? washableItems.find((item) => item.id === state.activeSinkTarget)
        : null;

    const currentProgress = activeFood
      ? Math.min(100, Math.round(activeFood.washProgress || 0))
      : Math.min(100, Math.round(state.handCleanProgress));

    const isTargetClean = currentProgress >= 100;
    const dirtOpacity = Math.max(0, (100 - currentProgress) / 100);
    const soapOpacity = state.tapOn && !isTargetClean ? Math.min(0.95, currentProgress / 65) : 0;

    let bannerMessage = "";
    let bannerClass = "info";
    if (!state.tapOn && (state.contaminatedHands || washableItems.some((i) => !i.washed))) {
      bannerMessage = "Step 1: Click the Chrome Faucet Lever to turn ON the running water!";
      bannerClass = "warn";
    } else if (state.tapOn && state.contaminatedHands) {
      bannerMessage = "Step 2: Drag your hands back and forth under the water stream until all germs & grime disappear!";
      bannerClass = "active";
    } else if (state.tapOn && washableItems.some((i) => !i.washed)) {
      const nextDirty = washableItems.find((i) => !i.washed);
      bannerMessage = `Step 3: Select ${nextDirty.name} below and drag it under the stream to scrub off all dirt!`;
      bannerClass = "active";
    } else if (state.tapOn) {
      bannerMessage = "Step 4: Everything is sparkling clean! Turn OFF the tap before leaving the sink!";
      bannerClass = "warn";
    } else {
      bannerMessage = "✅ Hands and produce are clean, and the tap is safely turned OFF!";
      bannerClass = "done";
    }

    const handsVisualHTML = `
      <svg viewBox="0 0 180 120" class="sink-hands-svg">
        <g stroke="#7c4a2d" stroke-width="2.5" stroke-linejoin="round">
          <path d="M34 96 L34 62 C34 57 41 57 41 62 L41 72 L43 44 C43 39 50 39 50 44 L50 68 L52 38 C52 33 59 33 59 38 L59 68 L61 43 C61 38 68 38 68 43 L68 72 L70 50 C70 45 77 45 77 50 L77 86 C77 98 66 106 54 106 C42 106 34 99 34 96 Z" fill="#f4c29f"/>
          <path d="M146 96 L146 62 C146 57 139 57 139 62 L139 72 L137 44 C137 39 130 39 130 44 L130 68 L128 38 C128 33 121 33 121 38 L121 68 L119 43 C119 38 112 38 112 43 L112 72 L110 50 C110 45 103 45 103 50 L103 86 C103 98 114 106 126 106 C138 106 146 99 146 96 Z" fill="#eab38f"/>
        </g>
        <g style="opacity: ${dirtOpacity.toFixed(2)};">
          <circle cx="52" cy="76" r="6" fill="#991b1b" opacity="0.75"/>
          <circle cx="64" cy="88" r="5" fill="#78350f" opacity="0.8"/>
          <circle cx="48" cy="56" r="4" fill="#b91c1c" opacity="0.75"/>
          <circle cx="62" cy="60" r="4.5" fill="#78350f" opacity="0.7"/>
          <circle cx="126" cy="76" r="6" fill="#991b1b" opacity="0.75"/>
          <circle cx="115" cy="87" r="5.5" fill="#78350f" opacity="0.8"/>
          <circle cx="131" cy="55" r="4" fill="#b91c1c" opacity="0.75"/>
          <circle cx="118" cy="62" r="4.5" fill="#78350f" opacity="0.7"/>
        </g>
        <g style="opacity: ${soapOpacity.toFixed(2)};" fill="#ffffff" stroke="#7dd3fc" stroke-width="1.5">
          <circle cx="56" cy="72" r="7"/>
          <circle cx="68" cy="80" r="5"/>
          <circle cx="47" cy="83" r="6"/>
          <circle cx="122" cy="72" r="7"/>
          <circle cx="112" cy="81" r="5"/>
          <circle cx="132" cy="83" r="6"/>
          <circle cx="90" cy="78" r="6"/>
        </g>
      </svg>
    `;

    const foodVisualHTML = activeFood
      ? `
      <div class="sink-food-wrapper">
        ${INGREDIENT_ART[activeFood.id] || `<span style="font-size:3rem;">${activeFood.icon}</span>`}
        <svg viewBox="0 0 120 90" class="dirt-overlay-svg" style="opacity: ${dirtOpacity.toFixed(2)};">
          <ellipse cx="44" cy="52" rx="9" ry="6" fill="#5c3a21"/>
          <ellipse cx="72" cy="46" rx="10" ry="6" fill="#4a2c18"/>
          <circle cx="58" cy="62" r="6" fill="#6f4518"/>
          <circle cx="38" cy="38" r="4.5" fill="#5c3a21"/>
          <circle cx="80" cy="60" r="5" fill="#4a2c18"/>
          <circle cx="60" cy="34" r="4" fill="#6f4518"/>
        </svg>
        <svg viewBox="0 0 120 90" class="suds-overlay-svg" style="opacity: ${soapOpacity.toFixed(2)};">
          <circle cx="45" cy="45" r="7" fill="#ffffff" stroke="#7dd3fc" stroke-width="1.5"/>
          <circle cx="72" cy="42" r="6" fill="#ffffff" stroke="#7dd3fc" stroke-width="1.5"/>
          <circle cx="58" cy="58" r="8" fill="#ffffff" stroke="#7dd3fc" stroke-width="1.5"/>
        </svg>
      </div>
    `
      : "";

    stationModalBody.innerHTML = `
      <div class="sink-guide-banner ${bannerClass}">
        ${bannerMessage}
      </div>

      <div class="interactive-sink-unit">
        <div class="sink-backsplash">
          <div class="soap-dispenser" title="Antibacterial Kitchen Soap">
            <div class="soap-pump"></div>
            <div class="soap-bottle">SOAP</div>
          </div>

          <div class="faucet-assembly">
            <div class="faucet-spout"></div>
            <button
              type="button"
              id="btn-toggle-tap"
              class="tap-lever-btn ${state.tapOn ? "on" : "off"}"
              title="Click to turn water ON or OFF"
            >
              <span class="lever-handle"></span>
              <span class="lever-text">${state.tapOn ? "🚰 TAP: ON (Turn Off)" : "🚰 TAP: OFF (Turn On)"}</span>
            </button>
          </div>

          <div class="water-meter-pill ${state.tapOn ? "flowing" : ""}">
            ${state.tapOn ? "💧 Water Flowing" : "🛑 Water Off"}
          </div>
        </div>

        <div id="sink-basin-arena" class="sink-basin-arena ${state.tapOn ? "water-active" : ""}">
          <div class="water-stream ${state.tapOn ? "flowing" : ""}"></div>
          <div class="sink-drain"></div>

          <div
            id="draggable-wash-target"
            class="draggable-wash-target ${isTargetClean ? "sparkling" : ""}"
            style="left: 50%; top: 58%;"
          >
            ${activeFood ? foodVisualHTML : handsVisualHTML}
            <div class="drag-hint-tag">
              ${
                isTargetClean
                  ? `✨ ${activeFood ? activeFood.name : "Hands"} — 100% Clean!`
                  : `↔ Drag ${activeFood ? activeFood.name : "Hands"} under water (${currentProgress}%)`
              }
            </div>
          </div>

          <div class="sink-clean-meter">
            <div class="sink-clean-fill" style="width: ${currentProgress}%;"></div>
          </div>
        </div>
      </div>

      <div class="sink-tray-bar">
        <button
          type="button"
          class="sink-select-btn ${state.activeSinkTarget === "hands" ? "selected" : ""} ${state.contaminatedHands ? "dirty-item" : "clean-item"}"
          data-sink-target="hands"
        >
          <span>👐 Chef Hands</span>
          <span class="sink-pill-badge">${state.contaminatedHands ? "⚠️ Dirty" : "✅ Clean"}</span>
        </button>

        ${washableItems
          .map(
            (item) => `
          <button
            type="button"
            class="sink-select-btn ${state.activeSinkTarget === item.id ? "selected" : ""} ${item.washed ? "clean-item" : "dirty-item"}"
            data-sink-target="${item.id}"
          >
            <span>${item.icon} ${item.name}</span>
            <span class="sink-pill-badge">${item.washed ? "✅ Clean" : "🟤 Dirt"}</span>
          </button>
        `
          )
          .join("")}
      </div>
    `;

    const tapBtn = document.getElementById("btn-toggle-tap");
    if (tapBtn) {
      tapBtn.addEventListener("click", () => {
        state.tapOn = !state.tapOn;
        if (!state.tapOn) {
          state.tapWasteTimer = 0;
          showToast("🚰 Tap turned OFF. No water wasted!");
        } else {
          showToast("💧 Water is ON! Drag your hands or produce through the stream.");
        }
        renderSinkMinigame();
      });
    }

    stationModalBody.querySelectorAll(".sink-select-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosenTarget = btn.dataset.sinkTarget;
        if (chosenTarget !== "hands" && state.contaminatedHands) {
          applySafetyPenalty("NO_HANDWASH");
          state.activeSinkTarget = "hands";
          renderSinkMinigame();
          return;
        }
        state.activeSinkTarget = chosenTarget;
        renderSinkMinigame();
      });
    });

    const basinArena = document.getElementById("sink-basin-arena");
    const dragItemEl = document.getElementById("draggable-wash-target");
    if (basinArena && dragItemEl) {
      let isDragging = false;
      let lastX = 0;
      let lastY = 0;

      const onPointerDown = (e) => {
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        dragItemEl.setPointerCapture(e.pointerId);
      };

      const onPointerMove = (e) => {
        if (!isDragging) return;
        const rect = basinArena.getBoundingClientRect();
        const relX = Math.max(18, Math.min(82, ((e.clientX - rect.left) / rect.width) * 100));
        const relY = Math.max(32, Math.min(82, ((e.clientY - rect.top) / rect.height) * 100));
        dragItemEl.style.left = `${relX}%`;
        dragItemEl.style.top = `${relY}%`;

        const moveDist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
        lastX = e.clientX;
        lastY = e.clientY;

        const underStream = relX >= 32 && relX <= 68;
        if (!state.tapOn) {
          return;
        }

        if (underStream && moveDist > 1) {
          const scrubGain = moveDist * 0.42;
          if (state.activeSinkTarget === "hands" && state.contaminatedHands) {
            state.handCleanProgress = Math.min(100, state.handCleanProgress + scrubGain);
            if (state.handCleanProgress >= 100) {
              state.contaminatedHands = false;
              showToast("🧼 Hands scrubbed 100% clean! Now wash any dirty produce or turn off the tap.");
              updateHUD();
              renderSinkMinigame();
              return;
            }
          } else if (activeFood && !activeFood.washed) {
            activeFood.washProgress = Math.min(100, (activeFood.washProgress || 0) + scrubGain);
            if (activeFood.washProgress >= 100) {
              activeFood.washed = true;
              showToast(`💧 ${activeFood.name} is completely clean! Turn off the tap when finished.`);
              updateHUD();
              renderSinkMinigame();
              return;
            }
          }

          const pctNow = activeFood
            ? Math.round(activeFood.washProgress || 0)
            : Math.round(state.handCleanProgress);
          const fillEl = basinArena.querySelector(".sink-clean-fill");
          const hintEl = dragItemEl.querySelector(".drag-hint-tag");
          const dirtSvg = dragItemEl.querySelector(".dirt-overlay-svg") || dragItemEl.querySelector("g");
          if (fillEl) fillEl.style.width = `${pctNow}%`;
          if (hintEl) {
            hintEl.textContent = `↔ Drag ${activeFood ? activeFood.name : "Hands"} under water (${pctNow}%)`;
          }
          if (dirtSvg) {
            dirtSvg.style.opacity = Math.max(0, (100 - pctNow) / 100).toFixed(2);
          }
        }
      };

      const onPointerUp = (e) => {
        if (!isDragging) return;
        isDragging = false;
        if (dragItemEl.hasPointerCapture(e.pointerId)) {
          dragItemEl.releasePointerCapture(e.pointerId);
        }
        if (!state.tapOn && (state.contaminatedHands || (activeFood && !activeFood.washed))) {
          showToast("🚰 Turn ON the tap lever first so water flows!");
        }
      };

      dragItemEl.addEventListener("pointerdown", onPointerDown);
      dragItemEl.addEventListener("pointermove", onPointerMove);
      dragItemEl.addEventListener("pointerup", onPointerUp);
      dragItemEl.addEventListener("pointercancel", onPointerUp);
    }
  }

  // --- MINIGAME 3: PREP COUNTER (GLIDING KNIFE, GUIDELINES, CLAW GRIP & BAND-AID) ---
  function renderPrepMinigame() {
    const choppableItems = state.basket.filter((item) => item.needsChop);

    if (
      !state.activePrepItemId ||
      !choppableItems.some((item) => item.id === state.activePrepItemId)
    ) {
      const nextUnchopped = choppableItems.find((i) => !i.chopped) || choppableItems[0];
      state.activePrepItemId = nextUnchopped ? nextUnchopped.id : null;
    }

    const activeItem = choppableItems.find((i) => i.id === state.activePrepItemId) || null;
    const guidePercents = [34, 52, 70];
    const cutsDone =
      activeItem && Array.isArray(activeItem.chopCutsDone)
        ? activeItem.chopCutsDone
        : [false, false, false];
    const completedCutsCount = cutsDone.filter(Boolean).length;

    let prepBannerClass = "unsafe";
    let prepBannerMsg = "Toggle the Claw Grip ON to curl your fingers safely back before chopping!";
    if (state.handInjured) {
      prepBannerClass = "danger";
      prepBannerMsg = "🩹 Your finger is nicked! Close this counter and visit the Safety Station (bottom-left) for a Band-Aid!";
    } else if (!activeItem) {
      prepBannerClass = "safe";
      prepBannerMsg = "Gather fresh produce from the Fridge & Pantry and rinse it at the Sink first!";
    } else if (!activeItem.washed) {
      prepBannerClass = "danger";
      prepBannerMsg = `⚠️ ${activeItem.name} still has dirt on it! Wash it at the Sink before chopping.`;
    } else if (activeItem.chopped) {
      prepBannerClass = "safe";
      prepBannerMsg = `✅ ${activeItem.name} is sliced and ready for cooking or plating!`;
    } else if (state.clawGripActive) {
      prepBannerClass = "safe";
      prepBannerMsg = "✊ Claw Grip ON! Click/Tap the Cutting Board when the gliding knife lines up with a dashed guideline!";
    }

    const handGraphicSVG = state.handInjured
      ? `
        <svg viewBox="0 0 120 95" class="prep-hand-svg injured">
          <path d="M18 68 C18 48 34 42 54 44 L86 46 C93 46 93 55 86 55 L64 55 L92 58 C99 58 99 67 92 67 L64 66 L88 70 C94 71 93 79 86 78 L58 75 C42 82 18 80 18 68 Z" fill="#f4c29f" stroke="#7c4a2d" stroke-width="2.5"/>
          <path d="M78 45 L86 54 M86 45 L78 54" stroke="#dc2626" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="82" cy="50" r="8" fill="rgba(220, 38, 38, 0.28)"/>
          <text x="60" y="26" text-anchor="middle" font-size="13" font-weight="900" fill="#dc2626">OUCH! NICKED!</text>
        </svg>
      `
      : state.clawGripActive
      ? `
        <svg viewBox="0 0 120 95" class="prep-hand-svg safe-claw">
          <path d="M12 58 C12 40 28 34 46 36 C56 37 62 44 62 54 C62 63 55 68 48 67 C43 66 42 58 46 54 C40 54 38 66 43 72 C34 76 12 72 12 58 Z" fill="#f4c29f" stroke="#15803d" stroke-width="2.8"/>
          <path d="M47 42 C53 44 55 52 51 58" fill="none" stroke="#15803d" stroke-width="2.2" stroke-linecap="round"/>
          <rect x="6" y="74" width="66" height="16" rx="8" fill="#16a34a"/>
          <text x="39" y="85" text-anchor="middle" font-size="9" font-weight="900" fill="#ffffff">CLAW GRIP</text>
        </svg>
      `
      : `
        <svg viewBox="0 0 120 95" class="prep-hand-svg unsafe-flat">
          <path d="M12 64 C12 46 28 40 48 42 L98 43 C105 43 105 51 98 51 L62 51 L104 54 C111 54 111 62 104 62 L62 61 L100 65 C106 66 105 74 98 73 L56 70 C40 78 12 76 12 64 Z" fill="#f4c29f" stroke="#dc2626" stroke-width="2.6"/>
          <rect x="14" y="74" width="84" height="16" rx="8" fill="#dc2626"/>
          <text x="56" y="85" text-anchor="middle" font-size="9" font-weight="900" fill="#ffffff">FINGERS EXPOSED!</text>
        </svg>
      `;

    stationModalBody.innerHTML = `
      <div class="prep-guide-banner ${prepBannerClass}">
        ${prepBannerMsg}
      </div>

      <div class="claw-banner ${state.clawGripActive ? "safe" : "unsafe"}">
        <div class="claw-info">
          <strong>${state.clawGripActive ? "✊ Claw Grip Active (Fingers Curled Back)" : "🖐️ Flat Hand Position (Danger Zone!)"}</strong>
          <span>Click the toggle or hold <strong>Shift</strong> to tuck your fingertips safely</span>
        </div>
        <button
          type="button"
          id="btn-toggle-claw"
          class="mg-action-btn ${state.clawGripActive ? "done" : "warn"}"
          ${state.handInjured ? "disabled" : ""}
        >
          ${state.clawGripActive ? "✅ Claw Grip ON" : "✊ Apply Claw Grip"}
        </button>
      </div>

      <div id="cutting-board-arena" class="cutting-board-arena">
        <div class="board-label">SANITARY WOOD CUTTING BOARD — CLICK / TAP TO CHOP ON THE LINES</div>

        ${
          !activeItem
            ? `<p class="basin-desc" style="margin:36px 0;">No ingredients to slice yet. Visit the <strong>Fridge &amp; Pantry</strong> first!</p>`
            : `
              <div class="board-stage">
                <div class="board-food-target">
                  ${INGREDIENT_ART[activeItem.id] || `<span style="font-size:3.5rem;">${activeItem.icon}</span>`}
                </div>

                ${guidePercents
                  .map(
                    (pct, idx) => `
                  <div
                    class="cut-guideline ${cutsDone[idx] ? "sliced" : ""}"
                    style="left: ${pct}%;"
                  >
                    <span class="cut-line-badge">${cutsDone[idx] ? "✓" : idx + 1}</span>
                  </div>
                `
                  )
                  .join("")}

                <div class="board-hand-layer ${state.clawGripActive ? "claw-pos" : "exposed-pos"}">
                  ${handGraphicSVG}
                </div>

                ${
                  !activeItem.chopped && !state.handInjured
                    ? `
                  <div id="gliding-knife" class="gliding-knife" style="left: ${state.knifePos}%;">
                    <div class="knife-handle"></div>
                    <div class="knife-blade"></div>
                    <div class="knife-aim-dot"></div>
                  </div>
                `
                    : ""
                }
              </div>

              <div class="board-footer-bar">
                <span><strong>${activeItem.name}</strong> — Cuts: <strong>${completedCutsCount} / 3</strong>${
                  activeItem.sloppyCuts > 0
                    ? ` <span class="sloppy-tag">(${activeItem.sloppyCuts} Off-Line)</span>`
                    : ""
                }</span>

                <button
                  type="button"
                  id="btn-discard-prep-item"
                  class="trash-item-btn"
                  title="Throw away this ingredient and grab a fresh one from the Pantry/Fridge"
                >
                  🗑️ Discard &amp; Re-Get
                </button>
              </div>
            `
        }
      </div>

      ${
        choppableItems.length > 0
          ? `
        <div class="sink-tray-bar">
          ${choppableItems
            .map(
              (item) => `
            <button
              type="button"
              class="sink-select-btn ${item.id === state.activePrepItemId ? "selected" : ""} ${item.chopped ? "clean-item" : "dirty-item"}"
              data-prep-id="${item.id}"
            >
              <span>${item.icon} ${item.name}</span>
              <span class="sink-pill-badge">${item.chopped ? (item.sloppyCuts > 0 ? "⚠️ Uneven" : "✅ Sliced") : "🔪 Needs Chop"}</span>
            </button>
          `
            )
            .join("")}
        </div>
      `
          : ""
      }
    `;

    const clawBtn = document.getElementById("btn-toggle-claw");
    if (clawBtn) {
      clawBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.handInjured) return;
        state.clawGripActive = !state.clawGripActive;
        renderPrepMinigame();
      });
    }

    stationModalBody.querySelectorAll("[data-prep-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activePrepItemId = btn.dataset.prepId;
        renderPrepMinigame();
      });
    });

    const discardBtn = document.getElementById("btn-discard-prep-item");
    if (discardBtn && activeItem) {
      discardBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        state.basket = state.basket.filter((b) => b.id !== activeItem.id);
        state.activePrepItemId = null;
        updateHUD();
        showToast(`🗑️ Discarded ${activeItem.name}! Grab a fresh one at the Fridge & Pantry and wash it at the Sink.`);
        renderPrepMinigame();
      });
    }

    const boardArena = document.getElementById("cutting-board-arena");
    if (boardArena && activeItem && !activeItem.chopped) {
      boardArena.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return;

        if (state.handInjured) {
          showToast("🩹 Walk to the Safety Station (bottom-left) to put on a Band-Aid first!");
          return;
        }
        if (state.contaminatedHands) {
          applySafetyPenalty("NO_HANDWASH");
          return;
        }
        if (!activeItem.washed) {
          applySafetyPenalty("UNWASHED_PRODUCE");
          return;
        }

        if (!state.clawGripActive) {
          state.handInjured = true;
          applySafetyPenalty("KNIFE_NICK");
          renderPrepMinigame();
          return;
        }

        const knifeEl = document.getElementById("gliding-knife");
        if (knifeEl) {
          knifeEl.classList.add("chopping");
          setTimeout(() => knifeEl.classList.remove("chopping"), 120);
        }

        let matchedLineIdx = -1;
        let bestDist = 999;
        guidePercents.forEach((linePct, idx) => {
          if (!activeItem.chopCutsDone[idx]) {
            const dist = Math.abs(state.knifePos - linePct);
            if (dist <= 6.5 && dist < bestDist) {
              bestDist = dist;
              matchedLineIdx = idx;
            }
          }
        });

        if (matchedLineIdx !== -1) {
          activeItem.chopCutsDone[matchedLineIdx] = true;
          const doneNow = activeItem.chopCutsDone.filter(Boolean).length;
          if (doneNow >= 3) {
            activeItem.chopped = true;
            showToast(`🔪 Clean, even slices on ${activeItem.name}!`);
          } else {
            showToast(`✂️ Good cut! (${doneNow}/3 guidelines sliced)`);
          }
          renderPrepMinigame();
        } else {
          const nextOpenIdx = activeItem.chopCutsDone.findIndex((done) => !done);
          if (nextOpenIdx !== -1) {
            activeItem.chopCutsDone[nextOpenIdx] = true;
            activeItem.sloppyCuts = (activeItem.sloppyCuts || 0) + 1;
            applySafetyPenalty("SLOPPY_CUT");

            if (activeItem.chopCutsDone.filter(Boolean).length >= 3) {
              activeItem.chopped = true;
            }
            renderPrepMinigame();
          }
        }
      });
    }
  }

  // --- MINIGAME 4: STOVE & OVEN ---
  function renderStoveMinigame() {
    const cookableItems = state.basket.filter((item) => item.needsCook);

    stationModalBody.innerHTML = `
      <p class="mg-subtitle">Put on <strong>Oven Mitts</strong> before handling hot pans, and pull food off between <strong>75%–100%</strong> before it burns!</p>

      <div class="claw-banner ${state.wearingOvenMitts ? "safe" : "unsafe"}">
        <div class="claw-info">
          <strong>${state.wearingOvenMitts ? "🧤 Oven Mitts Equipped (Hands Protected!)" : "🖐️ Bare Hands (Burn Hazard!)"}</strong>
          <span>Always wear heat-resistant mitts when touching skillets or pots</span>
        </div>
        <button type="button" id="btn-toggle-mitts" class="mg-action-btn ${state.wearingOvenMitts ? "done" : "warn"}">
          ${state.wearingOvenMitts ? "✅ Mitts ON" : "🧤 Put On Oven Mitts"}
        </button>
      </div>

      <div class="stove-range">
        <div class="range-label">COMMERCIAL RANGE BURNERS</div>
        ${
          cookableItems.length === 0
            ? `<p class="basin-desc" style="color:#cbd5e1; margin:16px 0;">Collect ingredients at the <strong>Fridge &amp; Pantry</strong> first!</p>`
            : `<div class="cook-list">
                ${cookableItems
                  .map((item) => {
                    const pct = Math.min(100, Math.round(item.cookProgress || 0));
                    const isReadyZone = pct >= 75 && pct <= 100;
                    const tempF = Math.round(45 + (pct / 100) * 130);
                    let statusText = "Raw / Cold";
                    if (item.cooked) statusText = "✅ Cooked to Safe Temp (165°F+)";
                    else if (item.cooking && isReadyZone) statusText = `🌡️ ${tempF}°F — READY TO PULL OFF!`;
                    else if (item.cooking) statusText = `🔥 Sizzling... ${tempF}°F (${pct}%)`;
                    else if (!item.washed || !item.chopped) statusText = "⚠️ Prep at Sink/Counter first";

                    let actionLabel = "🍳 Start Cooking";
                    let btnClass = "cook-btn";
                    if (item.cooked) {
                      actionLabel = "✅ Done";
                    } else if (item.cooking) {
                      actionLabel = isReadyZone ? "🍽️ Take Off Heat!" : "⏳ Cooking...";
                      if (isReadyZone) btnClass += " ready";
                    }

                    return `
                      <div class="cook-card ${item.cooked ? "cooked" : item.cooking ? "active-burn" : ""}">
                        <div class="cook-top">
                          <div class="chop-header">
                            <span class="chop-icon">${item.icon}</span>
                            <div>
                              <div class="chop-name">${item.name}</div>
                              <div class="chop-status">${statusText}</div>
                            </div>
                          </div>
                          <button type="button" class="${btnClass}" data-cook-id="${item.id}" ${item.cooked ? "disabled" : ""}>
                            ${actionLabel}
                          </button>
                        </div>
                        <div class="cook-bar-track">
                          <div class="cook-safe-zone" title="Safe Done Zone (75%-100%)"></div>
                          <div class="cook-bar-fill ${isReadyZone ? "in-zone" : ""}" style="width: ${pct}%;"></div>
                        </div>
                      </div>
                    `;
                  })
                  .join("")}
              </div>`
        }
      </div>
    `;

    const mittsBtn = document.getElementById("btn-toggle-mitts");
    if (mittsBtn) {
      mittsBtn.addEventListener("click", () => {
        state.wearingOvenMitts = !state.wearingOvenMitts;
        updateHUD();
        renderStoveMinigame();
      });
    }

    stationModalBody.querySelectorAll(".cook-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.cookId;
        const item = state.basket.find((b) => b.id === id);
        if (!item || item.cooked) return;

        if (!state.wearingOvenMitts) {
          applySafetyPenalty("NO_OVEN_MITTS");
          return;
        }

        if (!item.cooking) {
          if (!item.washed) {
            applySafetyPenalty("UNWASHED_PRODUCE");
            return;
          }
          if (!item.chopped) {
            showToast(`Chop ${item.name} at the Prep Counter before cooking!`);
            return;
          }
          item.cooking = true;
          item.cookProgress = 5;
          showToast(`🔥 Cooking ${item.name}! Pull it off between 75% and 100% before it catches fire!`);
          renderStoveMinigame();
          return;
        }

        if (item.cookProgress < 75) {
          applySafetyPenalty(null, `Undercooked! Wait until ${item.name} reaches the green 165°F zone (75%+).`);
          return;
        }

        item.cooking = false;
        item.cooked = true;
        showToast(`✅ ${item.name} cooked safely to 165°F+!`);
        updateHUD();
        renderStoveMinigame();
      });
    });
  }

  // --- MINIGAME 5: PLATING WINDOW & ORDER SCORECARD ---
  function renderPlatingMinigame() {
    const recipe = state.activeRecipe;
    const allZonesFilled =
      Boolean(state.platedZones.top) &&
      Boolean(state.platedZones.left) &&
      Boolean(state.platedZones.right);

    const renderZoneSlot = (zoneKey, zoneLabel) => {
      const targetItem = recipe.ingredients.find((i) => i.plateZone === zoneKey);
      const platedItem = state.platedZones[zoneKey];
      return `
        <div class="plate-zone ${platedItem ? "filled" : ""}">
          <span class="zone-tag">${zoneLabel}</span>
          <span class="zone-icon">${platedItem ? platedItem.icon : targetItem ? targetItem.icon : "🍽️"}</span>
          <span class="zone-name">${platedItem ? `✅ ${platedItem.name}` : `Target: ${targetItem ? targetItem.name : ""}`}</span>
        </div>
      `;
    };

    stationModalBody.innerHTML = `
      <p class="mg-subtitle">Tap each prepared ingredient in your basket to arrange it on the plate just like the order diagram!</p>

      <div class="plating-arena">
        <div class="ceramic-plate">
          <div class="plate-row-top">
            ${renderZoneSlot("top", "TOP GARNISH")}
          </div>
          <div class="plate-row-bottom">
            ${renderZoneSlot("left", "LEFT MAIN")}
            ${renderZoneSlot("right", "RIGHT SIDE")}
          </div>
        </div>

        <div class="basket-tray">
          <div class="shelf-title">🧺 Your Basket</div>
          ${
            state.basket.length === 0
              ? `<p class="basin-desc">Your basket is empty! Visit the Fridge, Sink, Prep, and Stove first.</p>`
              : `<div class="shelf-items">
                  ${state.basket
                    .map((item) => {
                      const isPlated = Object.values(state.platedZones).some((z) => z && z.id === item.id);
                      let badgeText = "+ Plate Item";
                      if (isPlated) badgeText = "✅ On Plate";
                      else if (!item.washed) badgeText = "⚠️ Rinse at Sink";
                      else if (!item.chopped) badgeText = "⚠️ Chop at Prep";
                      else if (!item.cooked) badgeText = "⚠️ Cook at Stove";

                      return `
                        <button type="button" class="ing-btn ${isPlated ? "collected" : ""}" data-plate-id="${item.id}" ${isPlated ? "disabled" : ""}>
                          <span class="ing-icon">${item.icon}</span>
                          <span class="ing-name">${item.name}</span>
                          <span class="ing-tag">${badgeText}</span>
                        </button>
                      `;
                    })
                    .join("")}
                </div>`
          }
        </div>
      </div>

      <div style="margin-top: 14px;">
        <button type="button" id="btn-serve-order" class="mg-action-btn ${allZonesFilled ? "done" : "warn"}" style="width:100%; font-size:1rem;">
          ${allZonesFilled ? "🛎️ Ring Bell & Serve Order!" : "Plate All 3 Ingredients to Serve"}
        </button>
      </div>
    `;

    stationModalBody.querySelectorAll(".ing-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.plateId;
        const item = state.basket.find((b) => b.id === id);
        if (!item) return;

        if (state.contaminatedHands) {
          applySafetyPenalty("NO_HANDWASH");
          return;
        }
        if (!item.washed) {
          applySafetyPenalty("UNWASHED_PRODUCE");
          return;
        }
        if (!item.chopped) {
          showToast(`Chop ${item.name} at the Prep Counter before plating!`);
          return;
        }
        if (!item.cooked) {
          showToast(`Cook ${item.name} at the Stove before plating!`);
          return;
        }

        state.platedZones[item.plateZone] = item;
        showToast(`🍽️ Plated ${item.name} in the ${item.plateZone.toUpperCase()} zone!`);
        renderPlatingMinigame();
      });
    });

    const serveBtn = document.getElementById("btn-serve-order");
    if (serveBtn) {
      serveBtn.addEventListener("click", () => {
        if (!allZonesFilled) {
          showToast("Place all 3 prepared ingredients onto the plate first!");
          return;
        }
        if (state.stoveOnFire) {
          showToast("🔥 Put out the stove fire before serving the order!");
          return;
        }
        if (state.tapOn) {
          showToast("🚰 Turn OFF the running sink tap before serving the order!");
          return;
        }

        let overtimeNotice = "";
        if (state.overtimeSeconds > 0) {
          applySafetyPenalty("OVERTIME");
          overtimeNotice = `<p style="color:#dc2626; font-weight:700; margin-top:6px;">⏱ Went overtime by +${formatSeconds(state.overtimeSeconds)} (-10%)</p>`;
        }

        state.completedOrders += 1;
        const score = state.safetyScore;
        let grade = "A+ Master Safety Chef";
        if (score < 70) grade = "C — Needs Safer Kitchen Habits";
        else if (score < 90) grade = "B — Good Job, Watch the Details!";

        stationModalTitle.textContent = "🛎️ Order Served! Health Inspector Report";
        stationModalBody.innerHTML = `
          <div class="scorecard-box">
            <div class="scorecard-icons">${recipe.ingredients.map((i) => i.icon).join(" ")}</div>
            <h3 style="font-size:1.3rem; margin-bottom:4px;">${recipe.name} Served!</h3>
            <p style="color:#475569; font-size:0.92rem; margin-bottom:12px;">Orders Completed This Shift: <strong>${state.completedOrders}</strong></p>

            <div class="scorecard-stats">
              <div class="stat-pill">
                <span>SAFETY SCORE</span>
                <strong>${score}%</strong>
              </div>
              <div class="stat-pill">
                <span>TIME STATUS</span>
                <strong>${state.overtimeSeconds > 0 ? `+${formatSeconds(state.overtimeSeconds)} Over` : `${formatSeconds(state.timeRemaining)} Left`}</strong>
              </div>
            </div>

            <div class="grade-banner">${grade}</div>
            ${overtimeNotice}

            <button type="button" id="btn-next-ticket" class="start-ticket-btn" style="margin-top:14px; font-size:1rem; padding:12px;">
              📋 Pick Next Order Ticket
            </button>
          </div>
        `;

        const nextBtn = document.getElementById("btn-next-ticket");
        if (nextBtn) {
          nextBtn.addEventListener("click", () => {
            closeStationModal();
            state.activeRecipe = null;
            generateTicketBoard();
            renderRecipePicker();
            recipePickerOverlay.classList.remove("hidden");
            updateHUD();
          });
        }
      });
    }
  }

  // --- COLLISION DETECTION ---
  function circleRectCollides(cx, cy, radius, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < radius * radius;
  }

  function canMoveTo(nextX, nextY) {
    const margin = state.chef.radius + 8;
    if (
      nextX < margin ||
      nextX > canvas.width - margin ||
      nextY < margin ||
      nextY > canvas.height - margin
    ) {
      return false;
    }

    for (const station of KITCHEN_STATIONS) {
      if (circleRectCollides(nextX, nextY, state.chef.radius, station)) {
        return false;
      }
    }
    return true;
  }

  function findNearbyStation() {
    const reach = state.chef.radius + 26;
    for (const station of KITCHEN_STATIONS) {
      if (circleRectCollides(state.chef.x, state.chef.y, reach, station)) {
        return station;
      }
    }
    return null;
  }

  // --- OPEN / CLOSE STATION INTERACTION ---
  function openStationModal(station) {
    state.activeMinigame = station.id;
    state.targetPoint = null;
    stationModalTitle.textContent = `${station.icon} ${station.name}`;

    if (station.id === "safety") {
      state.hasExtinguisher = true;
      const healedCut = state.handInjured;
      if (state.handInjured) {
        state.handInjured = false;
      }
      stationModalBody.innerHTML = `
        <div class="safety-station-cards">
          <div class="safety-kit-card">
            <div style="font-size:2rem; margin-bottom:4px;">🧯</div>
            <strong>Kitchen Fire Extinguisher</strong>
            <p style="color:#475569; font-size:0.86rem; margin-top:4px;">
              ${state.stoveOnFire
                ? "Equipped! Close this window, walk to the Stove, and press USE to put out the fire!"
                : "Equipped and ready in case a stove flare-up occurs."}
            </p>
          </div>
          <div class="safety-kit-card ${healedCut ? "healed" : ""}">
            <div style="font-size:2rem; margin-bottom:4px;">🩹</div>
            <strong>First-Aid Band-Aid Station</strong>
            <p style="color:#475569; font-size:0.86rem; margin-top:4px;">
              ${healedCut
                ? "✅ Cleaned and bandaged your finger! Remember to use the Claw Grip at the Prep Counter."
                : "Your hands have no cuts right now. Always curl your fingers into the Claw Grip when slicing!"}
            </p>
          </div>
        </div>
      `;
      if (healedCut) {
        showToast("🩹 Applied a sterile Band-Aid! Head back to the Prep Counter and use the Claw Grip.");
      }
    } else if (station.id === "stove" && state.stoveOnFire) {
      if (state.hasExtinguisher) {
        state.stoveOnFire = false;
        state.hasExtinguisher = false;
        state.basket.forEach((item) => {
          if (item.needsCook && !item.cooked) {
            item.cooking = false;
            item.cookProgress = 0;
          }
        });
        stationModalBody.innerHTML = `
          <p style="font-size:1.05rem; color:#16a34a; font-weight:700; margin-bottom:8px;">
            ✅ Fire Extinguished Safely!
          </p>
          <p style="color:#475569; font-size:0.9rem; margin-bottom:12px;">
            Great job using the extinguisher instead of water! The stove is safe again.
          </p>
          <button type="button" id="btn-resume-stove" class="mg-action-btn done">Return to Burners</button>
        `;
        const resumeBtn = document.getElementById("btn-resume-stove");
        if (resumeBtn) resumeBtn.addEventListener("click", renderStoveMinigame);
      } else {
        stationModalBody.innerHTML = `
          <p style="font-size:1.05rem; color:#dc2626; font-weight:800; margin-bottom:8px;">
            🔥 THE STOVE IS ON FIRE!
          </p>
          <p style="color:#475569; font-size:0.9rem;">
            You cannot cook right now! Exit this screen, run to the <strong>Safety Station</strong> in the bottom-left corner, grab the <strong>Fire Extinguisher</strong>, and come back!
          </p>
        `;
      }
    } else if (station.id === "fridge") {
      renderFridgeMinigame();
    } else if (station.id === "sink") {
      if (state.contaminatedHands) {
        state.activeSinkTarget = "hands";
      } else {
        const nextDirtyVeg = state.basket.find((b) => b.needsWash && !b.washed);
        state.activeSinkTarget = nextDirtyVeg ? nextDirtyVeg.id : "hands";
      }
      renderSinkMinigame();
    } else if (station.id === "prep") {
      renderPrepMinigame();
    } else if (station.id === "stove") {
      renderStoveMinigame();
    } else if (station.id === "plating") {
      renderPlatingMinigame();
    }

    stationOverlay.classList.remove("hidden");
    updateHUD();
  }

  function closeStationModal() {
    const leavingSinkWithWaterOn = state.activeMinigame === "sink" && state.tapOn;
    state.activeMinigame = null;
    stationOverlay.classList.add("hidden");

    if (leavingSinkWithWaterOn) {
      state.tapWasteTimer = 0;
      applySafetyPenalty("WATER_LEFT_ON");
    }
  }

  function interactWithStation() {
    if (!state.activeRecipe) {
      showToast("Pick an order ticket first!");
      return;
    }
    if (state.activeMinigame) {
      closeStationModal();
      return;
    }
    if (!state.nearbyStation) {
      showToast("Walk close to a kitchen station first!");
      return;
    }
    openStationModal(state.nearbyStation);
  }

  // --- INPUT LISTENERS ---
  changeRecipeBtn.addEventListener("click", () => {
    closeStationModal();
    generateTicketBoard();
    renderRecipePicker();
    recipePickerOverlay.classList.remove("hidden");
  });

  closeStationBtn.addEventListener("click", closeStationModal);

  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();

    if (e.key === "Shift" && state.activeMinigame === "prep" && !state.clawGripActive) {
      state.clawGripActive = true;
      renderPrepMinigame();
      return;
    }

    if (key === "escape" && state.activeMinigame) {
      closeStationModal();
      return;
    }
    if (!state.activeRecipe || state.activeMinigame) return;

    if (key === "w" || e.key === "ArrowUp") { keys.up = true; state.targetPoint = null; }
    if (key === "s" || e.key === "ArrowDown") { keys.down = true; state.targetPoint = null; }
    if (key === "a" || e.key === "ArrowLeft") { keys.left = true; state.targetPoint = null; }
    if (key === "d" || e.key === "ArrowRight") { keys.right = true; state.targetPoint = null; }

    if (key === "e" || e.code === "Space") {
      e.preventDefault();
      interactWithStation();
    }
  });

  window.addEventListener("keyup", (e) => {
    const key = e.key.toLowerCase();
    if (e.key === "Shift" && state.activeMinigame === "prep" && state.clawGripActive) {
      state.clawGripActive = false;
      renderPrepMinigame();
      return;
    }
    if (key === "w" || e.key === "ArrowUp") keys.up = false;
    if (key === "s" || e.key === "ArrowDown") keys.down = false;
    if (key === "a" || e.key === "ArrowLeft") keys.left = false;
    if (key === "d" || e.key === "ArrowRight") keys.right = false;
  });

  document.querySelectorAll(".pad-btn").forEach((btn) => {
    const dir = btn.dataset.dir;
    const press = (e) => {
      e.preventDefault();
      if (!state.activeRecipe || state.activeMinigame) return;
      keys[dir] = true;
      state.targetPoint = null;
    };
    const release = (e) => {
      e.preventDefault();
      keys[dir] = false;
    };
    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointerleave", release);
  });

  mobileInteractBtn.addEventListener("click", interactWithStation);

  canvas.addEventListener("pointerdown", (e) => {
    if (!state.activeRecipe || state.activeMinigame) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    if (
      state.nearbyStation &&
      clickX >= state.nearbyStation.x &&
      clickX <= state.nearbyStation.x + state.nearbyStation.width &&
      clickY >= state.nearbyStation.y &&
      clickY <= state.nearbyStation.y + state.nearbyStation.height
    ) {
      interactWithStation();
      return;
    }

    state.targetPoint = { x: clickX, y: clickY };
  });

  // --- UPDATE LOOP ---
  let stoveRenderTick = 0;

  function update(dt) {
    state.animTime += dt;

    if (!state.activeRecipe) {
      updateHUD();
      return;
    }

    if (state.timeRemaining > 0) {
      state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    } else {
      state.overtimeSeconds += dt;
    }

    if (state.tapOn && state.activeMinigame !== "sink") {
      state.tapWasteTimer += dt;
      if (state.tapWasteTimer >= 10) {
        state.tapWasteTimer -= 10;
        applySafetyPenalty("WATER_LEFT_ON");
      }
    }

    if (!state.stoveOnFire) {
      let anyCooking = false;
      for (const item of state.basket) {
        if (item.cooking && !item.cooked) {
          anyCooking = true;
          item.cookProgress += dt * 9;
          if (item.cookProgress >= 118) {
            item.cooking = false;
            item.cookProgress = 0;
            state.stoveOnFire = true;
            applySafetyPenalty("STOVE_FIRE");
            if (state.activeMinigame === "stove") {
              openStationModal(KITCHEN_STATIONS.find((s) => s.id === "stove"));
            }
            break;
          }
        }
      }

      if (anyCooking && state.activeMinigame === "stove") {
        stoveRenderTick += dt;
        if (stoveRenderTick >= 0.12) {
          stoveRenderTick = 0;
          renderStoveMinigame();
        }
      }
    }

    if (state.activeMinigame === "prep" && !state.handInjured) {
      state.knifePos += state.knifeDir * 52 * dt;
      if (state.knifePos >= 84) {
        state.knifePos = 84;
        state.knifeDir = -1;
      } else if (state.knifePos <= 16) {
        state.knifePos = 16;
        state.knifeDir = 1;
      }
      const knifeEl = document.getElementById("gliding-knife");
      if (knifeEl) {
        knifeEl.style.left = `${state.knifePos}%`;
      }
    }

    if (state.activeMinigame) {
      interactPromptEl.classList.add("hidden");
      updateHUD();
      return;
    }

    let vx = 0;
    let vy = 0;
    if (keys.up) vy -= 1;
    if (keys.down) vy += 1;
    if (keys.left) vx -= 1;
    if (keys.right) vx += 1;

    if (vx === 0 && vy === 0 && state.targetPoint) {
      const dx = state.targetPoint.x - state.chef.x;
      const dy = state.targetPoint.y - state.chef.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        vx = dx / dist;
        vy = dy / dist;
      } else {
        state.targetPoint = null;
      }
    } else if (vx !== 0 || vy !== 0) {
      const len = Math.hypot(vx, vy);
      vx /= len;
      vy /= len;
    }

    if (vx !== 0 || vy !== 0) {
      const stepX = vx * state.chef.speed * dt;
      const stepY = vy * state.chef.speed * dt;
      if (canMoveTo(state.chef.x + stepX, state.chef.y)) state.chef.x += stepX;
      if (canMoveTo(state.chef.x, state.chef.y + stepY)) state.chef.y += stepY;
    }

    state.nearbyStation = findNearbyStation();
    if (state.nearbyStation) {
      interactPromptEl.classList.remove("hidden");
      interactTextEl.innerHTML = `Press <strong>E</strong> or tap <strong>USE</strong> for <strong>${state.nearbyStation.name}</strong>`;
    } else {
      interactPromptEl.classList.add("hidden");
    }

    updateHUD();
  }

  // --- CUSTOM TOP-DOWN KITCHEN STATION VISUALS ---
  function drawKitchenFloor() {
    const tileSize = 40;
    for (let y = 0; y < canvas.height; y += tileSize) {
      for (let x = 0; x < canvas.width; x += tileSize) {
        const isEven = ((x / tileSize) + (y / tileSize)) % 2 === 0;
        ctx.fillStyle = isEven ? "#f4f1ea" : "#eae5da";
        ctx.fillRect(x, y, tileSize, tileSize);
      }
    }

    ctx.fillStyle = "rgba(148, 163, 184, 0.14)";
    ctx.beginPath();
    ctx.roundRect(140, 165, 520, 175, 18);
    ctx.fill();

    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  }

  function drawStationLabelPill(st) {
    const labelY = st.y < 250 ? st.y + st.height + 15 : st.y - 8;
    ctx.font = "bold 11px sans-serif";
    const textWidth = ctx.measureText(st.name).width;
    const pillW = textWidth + 14;
    const pillH = 18;
    const pillX = st.x + st.width / 2 - pillW / 2;

    ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
    ctx.beginPath();
    ctx.roundRect(pillX, labelY - 13, pillW, pillH, 9);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(st.name, st.x + st.width / 2, labelY);
  }

  function drawFridgeVisual(st) {
    const fridgeW = st.width * 0.62;
    const pantryW = st.width - fridgeW - 4;

    ctx.fillStyle = "#e2e8f0";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(st.x, st.y, fridgeW, st.height, 8);
    ctx.fill();
    ctx.stroke();

    const midX = st.x + fridgeW / 2;
    ctx.beginPath();
    ctx.moveTo(midX, st.y + 4);
    ctx.lineTo(midX, st.y + st.height - 4);
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.fillRect(midX - 7, st.y + 24, 3, 28);
    ctx.fillRect(midX + 4, st.y + 24, 3, 28);

    const px = st.x + fridgeW + 4;
    ctx.fillStyle = "#d97706";
    ctx.strokeStyle = "#78350f";
    ctx.beginPath();
    ctx.roundRect(px, st.y, pantryW, st.height, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(px + 6, st.y + 18, pantryW - 12, 16);
    ctx.fillRect(px + 6, st.y + 48, pantryW - 12, 16);
  }

  function drawSinkVisual(st) {
    ctx.fillStyle = "#cbd5e1";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(st.x, st.y, st.width, st.height, 8);
    ctx.fill();
    ctx.stroke();

    const basinW = (st.width - 24) / 2;
    const basinH = st.height - 24;
    [st.x + 8, st.x + 16 + basinW].forEach((bx, idx) => {
      ctx.fillStyle = idx === 0 ? "#bae6fd" : "#93c5fd";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, st.y + 14, basinW, basinH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(bx + basinW / 2, st.y + 14 + basinH / 2, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = "#475569";
    ctx.fillRect(st.x + st.width / 2 - 4, st.y + 4, 8, 18);
    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.arc(st.x + 22, st.y + 8, 5, 0, Math.PI * 2);
    ctx.fill();

    if (state.tapOn) {
      const pulse = Math.sin(state.animTime * 14) * 3;
      ctx.fillStyle = "rgba(14, 165, 233, 0.75)";
      ctx.beginPath();
      ctx.arc(st.x + st.width / 2, st.y + 34, 10 + pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#0284c7";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TAP ON!", st.x + st.width / 2, st.y + st.height - 8);
    }
  }

  function drawPrepVisual(st) {
    ctx.fillStyle = "#eab308";
    ctx.strokeStyle = "#854d0e";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(st.x, st.y, st.width, st.height, 8);
    ctx.fill();
    ctx.stroke();

    const boardX = st.x + 18;
    const boardY = st.y + 14;
    const boardW = st.width - 56;
    const boardH = st.height - 28;
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(boardX, boardY, boardW, boardH, 6);
    ctx.fill();
    ctx.stroke();

    const knifeX = st.x + st.width - 24;
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(knifeX - 3, st.y + 16, 6, 16);
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.moveTo(knifeX - 4, st.y + 32);
    ctx.lineTo(knifeX + 4, st.y + 32);
    ctx.lineTo(knifeX, st.y + 66);
    ctx.closePath();
    ctx.fill();
  }

  function drawStoveVisual(st) {
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(st.x, st.y, st.width, st.height, 8);
    ctx.fill();
    ctx.stroke();

    const cols = [st.x + 38, st.x + st.width - 38];
    const rows = [st.y + 24, st.y + st.height - 24];
    rows.forEach((by, rIdx) => {
      cols.forEach((bx, cIdx) => {
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bx, by, 13, 0, Math.PI * 2);
        ctx.stroke();

        if (rIdx === 1 && cIdx === 0) {
          ctx.fillStyle = "#1e293b";
          ctx.beginPath();
          ctx.arc(bx, by, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(bx - 3, by + 13, 6, 14);
        }
      });
    });

    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.roundRect(st.x + st.width - 28, st.y + st.height - 14, 14, 18, 4);
    ctx.fill();

    if (state.stoveOnFire) {
      const flicker = Math.sin(state.animTime * 16) * 4;
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.arc(st.x + 42, st.y + 42, 24 + flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(st.x + 42, st.y + 44, 14 - flicker * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSafetyVisual(st) {
    ctx.fillStyle = "#fee2e2";
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(st.x, st.y, st.width, st.height, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#dc2626";
    ctx.fillRect(st.x + 6, st.y + st.height - 14, st.width - 12, 8);

    const faX = st.x + st.width * 0.72;
    const faY = st.y + 38;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(faX - 15, faY - 13, 30, 26, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#dc2626";
    ctx.fillRect(faX - 3, faY - 8, 6, 16);
    ctx.fillRect(faX - 8, faY - 3, 16, 6);

    if (!state.hasExtinguisher) {
      const ex = st.x + st.width * 0.3;
      const ey = st.y + 38;
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.roundRect(ex - 11, ey - 14, 22, 32, 6);
      ctx.fill();

      ctx.fillStyle = "#1e293b";
      ctx.fillRect(ex - 5, ey - 20, 10, 6);
      ctx.fillRect(ex + 5, ey - 18, 12, 4);
    }
  }

  function drawPlatingVisual(st) {
    ctx.fillStyle = "#dcfce7";
    ctx.strokeStyle = "#15803d";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(st.x, st.y, st.width, st.height, 8);
    ctx.fill();
    ctx.stroke();

    [st.x + 50, st.x + st.width - 50].forEach((px) => {
      const py = st.y + st.height / 2;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  function drawStations() {
    for (const st of KITCHEN_STATIONS) {
      const isNearby = state.nearbyStation && state.nearbyStation.id === st.id;

      if (isNearby) {
        ctx.fillStyle = "rgba(37, 99, 235, 0.22)";
        ctx.beginPath();
        ctx.roundRect(st.x - 7, st.y - 7, st.width + 14, st.height + 14, 14);
        ctx.fill();
      }

      if (st.id === "fridge") drawFridgeVisual(st);
      else if (st.id === "sink") drawSinkVisual(st);
      else if (st.id === "prep") drawPrepVisual(st);
      else if (st.id === "stove") drawStoveVisual(st);
      else if (st.id === "safety") drawSafetyVisual(st);
      else if (st.id === "plating") drawPlatingVisual(st);

      drawStationLabelPill(st);
    }
  }

  function drawChef() {
    const { x, y, radius } = state.chef;

    if (state.targetPoint) {
      ctx.strokeStyle = "rgba(37, 99, 235, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.targetPoint.x, state.targetPoint.y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(15, 23, 42, 0.22)";
    ctx.beginPath();
    ctx.ellipse(x, y + radius - 2, radius * 0.9, radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(x, y - 2, radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (state.hasExtinguisher) {
      ctx.font = "20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🧯", x + radius + 8, y - 4);
    }
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawKitchenFloor();
    drawStations();
    drawChef();
  }

  // --- MAIN ANIMATION LOOP ---
  let lastTimestamp = performance.now();
  function gameLoop(now) {
    const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
    lastTimestamp = now;

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  // Initialize
  generateTicketBoard();
  renderRecipePicker();
  updateHUD();
  requestAnimationFrame(gameLoop);
})();