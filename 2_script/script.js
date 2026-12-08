/* ==========================================================================
   Kitchen Safety & Culinary Simulator - Core Engine (2_script/script.js)
   Includes Recipe Selector, Top-Down Kitchen, Fridge, Sink, Prep & Stove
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
    activeRecipe: null,
    orderCount: 0,
    safetyScore: 100,
    timeRemaining: 0,
    overtimeSeconds: 0,
    basket: [],
    hasExtinguisher: false,
    wearingOvenMitts: false,
    stoveOnFire: false,
    contaminatedHands: false,
    clawGripActive: false,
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
  let handScrubCount = 0;

  function formatSeconds(totalSec) {
    const abs = Math.floor(Math.abs(totalSec));
    const mins = Math.floor(abs / 60);
    const secs = abs % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function showToast(message, durationMs = 2800) {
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

  // --- RENDER RECIPE PICKER CARDS ---
  function renderRecipePicker() {
    recipeCardsGrid.innerHTML = "";
    RECIPES.forEach((recipe) => {
      const card = document.createElement("div");
      card.className = "ticket-card";
      const iconsStr = recipe.ingredients.map((i) => i.icon).join(" ");
      card.innerHTML = `
        <div class="ticket-top">
          <span>${recipe.difficulty.toUpperCase()}</span>
          <span class="ticket-time">⏱ ${formatSeconds(recipe.recommendedTime)}</span>
        </div>
        <div class="ticket-title">${recipe.name}</div>
        <div class="ticket-desc">${recipe.description}</div>
        <div class="ticket-icons">${iconsStr}</div>
        <button type="button" class="start-ticket-btn">Cook This Order</button>
      `;
      card.querySelector(".start-ticket-btn").addEventListener("click", () => {
        selectRecipe(recipe);
      });
      recipeCardsGrid.appendChild(card);
    });
  }

  function selectRecipe(recipe) {
    state.activeRecipe = recipe;
    state.orderCount += 1;
    state.timeRemaining = recipe.recommendedTime;
    state.overtimeSeconds = 0;
    state.basket = [];
    state.hasExtinguisher = false;
    state.wearingOvenMitts = false;
    state.stoveOnFire = false;
    state.contaminatedHands = false;
    state.clawGripActive = false;
    state.targetPoint = null;
    state.chef.x = 400;
    state.chef.y = 260;

    orderBadgeEl.textContent = `ORDER #${state.orderCount}`;
    recipeTitleEl.textContent = recipe.name;
    changeRecipeBtn.classList.remove("hidden");

    recipeStepsEl.innerHTML = recipe.steps
      .map((step, idx) => `<li class="step-item ${idx === 0 ? "active" : ""}">${step}</li>`)
      .join("");

    recipePickerOverlay.classList.add("hidden");
    updateHUD();
    showToast(`Order #${state.orderCount}: ${recipe.name}! Walk to a station and press E or USE.`);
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
      heldNameEl.textContent = `${state.basket.length} Item${state.basket.length > 1 ? "s" : ""}`;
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
    } else {
      handsStatusEl.innerHTML = `<span class="status-dot clean"></span><span>Hands: <strong>Clean</strong></span>`;
    }
  }

  // --- MINIGAME 1: FRIDGE & PANTRY ---
  function renderFridgeMinigame() {
    const recipe = state.activeRecipe;
    const fridgeItems = recipe.ingredients.filter((i) => i.category === "fridge");
    const pantryItems = recipe.ingredients.filter((i) => i.category === "pantry");

    const buildShelfHTML = (title, items, shelfClass) => `
      <div class="shelf-box ${shelfClass}">
        <div class="shelf-title">${title}</div>
        <div class="shelf-items">
          ${items
            .map((item) => {
              const inBasket = state.basket.some((b) => b.id === item.id);
              const isRawProtein = item.id.startsWith("raw_");
              return `
                <button type="button" class="ing-btn ${inBasket ? "collected" : ""}" data-ing-id="${item.id}" ${inBasket ? "disabled" : ""}>
                  <span class="ing-icon">${item.icon}</span>
                  <span class="ing-name">${item.name}</span>
                  <span class="ing-tag">${inBasket ? "✅ In Basket" : isRawProtein ? "⚠️ Raw Protein" : "+ Grab"}</span>
                </button>
              `;
            })
            .join("")}
        </div>
      </div>
    `;

    stationModalBody.innerHTML = `
      <p class="mg-subtitle">Tap each ingredient on your order ticket to add it to your basket.</p>
      <div class="fridge-layout">
        ${buildShelfHTML("❄️ Cold Refrigerator (38°F)", fridgeItems, "fridge-shelf")}
        ${buildShelfHTML("🧺 Dry Pantry Shelf", pantryItems, "pantry-shelf")}
      </div>
      <div class="mg-footer-note">
        ${state.basket.length === recipe.ingredients.length
          ? "🎉 All ingredients collected! Head to the <strong>Sink</strong> next."
          : `Basket: ${state.basket.length} / ${recipe.ingredients.length} ingredients`}
      </div>
    `;

    stationModalBody.querySelectorAll(".ing-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ingId = btn.dataset.ingId;
        const template = recipe.ingredients.find((i) => i.id === ingId);
        if (!template || state.basket.some((b) => b.id === ingId)) return;

        state.basket.push({
          ...template,
          washed: !template.needsWash,
          chopped: !template.needsChop,
          chopCount: 0,
          cooked: !template.needsCook,
          cooking: false,
          cookProgress: 0
        });

        if (template.id.startsWith("raw_")) {
          state.contaminatedHands = true;
          showToast(`Grabbed ${template.name}! Wash your hands at the Sink before touching produce.`);
        } else {
          showToast(`Added ${template.name} to your basket!`);
        }

        updateHUD();
        renderFridgeMinigame();
      });
    });
  }

  // --- MINIGAME 2: HAND & DISH SINK ---
  function renderSinkMinigame() {
    const washableItems = state.basket.filter((item) => item.needsWash);

    stationModalBody.innerHTML = `
      <p class="mg-subtitle">Keep hands sanitized and rinse fresh produce before prepping!</p>
      <div class="sink-grid">
        <div class="sink-basin">
          <div class="basin-title">🧼 Handwashing Basin</div>
          <p class="basin-desc">
            ${state.contaminatedHands
              ? "Your hands touched raw meat/fish! Scrub 3 times with soap and warm water."
              : "✅ Your hands are clean and sanitary!"}
          </p>
          <button type="button" id="btn-scrub-hands" class="mg-action-btn ${state.contaminatedHands ? "warn" : "done"}">
            ${state.contaminatedHands ? `🫧 Scrub Hands (${handScrubCount}/3)` : "✨ Hands Clean"}
          </button>
        </div>

        <div class="sink-basin">
          <div class="basin-title">💧 Produce Rinse Basin</div>
          ${
            washableItems.length === 0
              ? `<p class="basin-desc">No produce in your basket needs washing right now.</p>`
              : `<div class="wash-list">
                  ${washableItems
                    .map(
                      (item) => `
                    <button type="button" class="wash-item-btn ${item.washed ? "washed" : ""}" data-wash-id="${item.id}" ${item.washed ? "disabled" : ""}>
                      <span>${item.icon} ${item.name}</span>
                      <span>${item.washed ? "✅ Rinsed Clean" : "💦 Tap to Rinse"}</span>
                    </button>
                  `
                    )
                    .join("")}
                </div>`
          }
        </div>
      </div>
    `;

    const scrubBtn = document.getElementById("btn-scrub-hands");
    if (scrubBtn) {
      scrubBtn.addEventListener("click", () => {
        if (!state.contaminatedHands) {
          showToast("Your hands are already clean!");
          return;
        }
        handScrubCount += 1;
        if (handScrubCount >= 3) {
          state.contaminatedHands = false;
          handScrubCount = 0;
          showToast("🧼 Hands scrubbed for 20 seconds! Clean and safe.");
        }
        updateHUD();
        renderSinkMinigame();
      });
    }

    stationModalBody.querySelectorAll(".wash-item-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.washId;
        const item = state.basket.find((b) => b.id === id);
        if (!item || item.washed) return;

        if (state.contaminatedHands) {
          applySafetyPenalty("NO_HANDWASH");
          return;
        }

        item.washed = true;
        showToast(`💧 Rinsed ${item.name} clean under cold running water!`);
        updateHUD();
        renderSinkMinigame();
      });
    });
  }

  // --- MINIGAME 3: PREP COUNTER (SAFE CHOPPING) ---
  function renderPrepMinigame() {
    const choppableItems = state.basket.filter((item) => item.needsChop);

    stationModalBody.innerHTML = `
      <p class="mg-subtitle">Use the <strong>Claw Grip</strong> to curl your fingertips safely away from the knife blade!</p>

      <div class="claw-banner ${state.clawGripActive ? "safe" : "unsafe"}">
        <div class="claw-info">
          <strong>${state.clawGripActive ? "✊ Claw Grip Active (Fingers Safe!)" : "🖐️ Flat Fingers Exposed (Unsafe!)"}</strong>
          <span>Tap the button or hold <strong>Shift</strong> while slicing</span>
        </div>
        <button type="button" id="btn-toggle-claw" class="mg-action-btn ${state.clawGripActive ? "done" : "warn"}">
          ${state.clawGripActive ? "✅ Claw Grip ON" : "✊ Enable Claw Grip"}
        </button>
      </div>

      <div class="cutting-board">
        <div class="board-label">SANITARY CUTTING BOARD</div>
        ${
          choppableItems.length === 0
            ? `<p class="basin-desc" style="margin:18px 0;">Grab produce from the <strong>Fridge &amp; Pantry</strong> first, and rinse it at the <strong>Sink</strong>!</p>`
            : `<div class="chop-list">
                ${choppableItems
                  .map((item) => {
                    const cuts = item.chopCount || 0;
                    return `
                      <div class="chop-card ${item.chopped ? "chopped" : ""}">
                        <div class="chop-header">
                          <span class="chop-icon">${item.icon}</span>
                          <div class="chop-meta">
                            <div class="chop-name">${item.name}</div>
                            <div class="chop-status">
                              ${!item.washed ? "⚠️ Needs Rinse at Sink" : item.chopped ? "✅ Sliced & Ready" : `Slices: ${cuts} / 4`}
                            </div>
                          </div>
                        </div>
                        <button type="button" class="chop-btn" data-chop-id="${item.id}" ${item.chopped ? "disabled" : ""}>
                          ${item.chopped ? "✅ Done" : "🔪 Slice"}
                        </button>
                      </div>
                    `;
                  })
                  .join("")}
              </div>`
        }
      </div>
    `;

    const clawBtn = document.getElementById("btn-toggle-claw");
    if (clawBtn) {
      clawBtn.addEventListener("click", () => {
        state.clawGripActive = !state.clawGripActive;
        renderPrepMinigame();
      });
    }

    stationModalBody.querySelectorAll(".chop-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.chopId;
        const item = state.basket.find((b) => b.id === id);
        if (!item || item.chopped) return;

        if (state.contaminatedHands) {
          applySafetyPenalty("NO_HANDWASH");
          return;
        }

        if (!item.washed) {
          applySafetyPenalty("UNWASHED_PRODUCE");
          return;
        }

        if (!state.clawGripActive) {
          applySafetyPenalty(null, "Knife Safety Alert: Curl your fingers into the Claw Grip before slicing!");
          return;
        }

        item.chopCount = (item.chopCount || 0) + 1;
        if (item.chopCount >= 4) {
          item.chopped = true;
          showToast(`🔪 Nicely sliced ${item.name}!`);
        }
        renderPrepMinigame();
      });
    });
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

        // Safety Check: Must wear oven mitts to handle hot pans
        if (!state.wearingOvenMitts) {
          applySafetyPenalty("NO_OVEN_MITTS");
          return;
        }

        // Start cooking if not started yet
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

        // Pull off heat if currently cooking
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
      stationModalBody.innerHTML = `
        <p style="font-size:1rem; margin-bottom:12px;">
          🧯 You grabbed the <strong>Class K &amp; ABC Kitchen Fire Extinguisher</strong>!
        </p>
        <p style="color:#475569; font-size:0.9rem;">
          ${state.stoveOnFire
            ? "The stove is on fire! Close this window, walk to the Stove, and press USE to put it out!"
            : "Keep this handy—if the stove ever catches fire, exit the stove screen and use this extinguisher."}
        </p>
      `;
    } else if (station.id === "stove" && state.stoveOnFire) {
      if (state.hasExtinguisher) {
        state.stoveOnFire = false;
        state.hasExtinguisher = false;
        // Reset any burned cooking items so player can re-cook safely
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
            You cannot cook right now! Exit this screen, run to the <strong>Fire Safety Station</strong> in the bottom-left corner, grab the <strong>Fire Extinguisher</strong>, and come back!
          </p>
        `;
      }
    } else if (station.id === "fridge") {
      renderFridgeMinigame();
    } else if (station.id === "sink") {
      handScrubCount = 0;
      renderSinkMinigame();
    } else if (station.id === "prep") {
      renderPrepMinigame();
    } else if (station.id === "stove") {
      renderStoveMinigame();
    } else {
      // Placeholder frame ready for Plating Window minigame next
      stationModalBody.innerHTML = `
        <p style="font-size:1rem; font-weight:700; margin-bottom:8px;">${station.name} Ready</p>
        <p style="color:#475569; font-size:0.9rem; margin-bottom:14px;">${station.description}</p>
        <p style="background:#f1f5f9; padding:10px; border-radius:8px; font-size:0.85rem; color:#334155;">
          Coming next: interactive <strong>${station.name}</strong> minigame!
        </p>
      `;
    }

    stationOverlay.classList.remove("hidden");
    updateHUD();
  }

  function closeStationModal() {
    state.activeMinigame = null;
    stationOverlay.classList.add("hidden");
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

    // Real-time cooking progression (even if player walks away from the stove!)
    if (!state.stoveOnFire) {
      let anyCooking = false;
      for (const item of state.basket) {
        if (item.cooking && !item.cooked) {
          anyCooking = true;
          item.cookProgress += dt * 9; // ~11 seconds to reach 100%, ~13 seconds to burn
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

    if (!state.hasExtinguisher) {
      const ex = st.x + st.width / 2;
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
  renderRecipePicker();
  updateHUD();
  requestAnimationFrame(gameLoop);
})();
```
```css:Kitchen Simulator Styles:3_style/style.css
/* ==========================================================================
   Kitchen Safety & Culinary Simulator - Stylesheet (3_style/style.css)
   Clean, high-contrast, kid- & mobile-friendly Papa's-style design
   ========================================================================== */

:root {
  --bg-dark: #1e242b;
  --panel-bg: #ffffff;
  --panel-border: #d8dee6;
  --text-main: #1f2933;
  --text-muted: #52606d;
  --accent-blue: #2563eb;
  --accent-green: #16a34a;
  --accent-amber: #d97706;
  --accent-red: #dc2626;
  --radius-md: 12px;
  --shadow-soft: 0 6px 18px rgba(15, 23, 42, 0.14);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  user-select: none;
  -webkit-user-select: none;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  background-color: var(--bg-dark);
  color: var(--text-main);
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 10px;
}

#game-shell {
  width: 100%;
  max-width: 920px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* --- TOP HUD --- */
#top-hud {
  display: flex;
  justify-content: space-between;
  align-items: stretch;
  gap: 10px;
  flex-wrap: wrap;
}

.hud-card {
  background: var(--panel-bg);
  border: 2px solid var(--panel-border);
  border-radius: var(--radius-md);
  padding: 10px 14px;
  box-shadow: var(--shadow-soft);
}

.recipe-card {
  flex: 1 1 360px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.badge {
  background: var(--accent-blue);
  color: #fff;
  font-size: 0.72rem;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 999px;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

#recipe-title {
  font-size: 1.02rem;
  font-weight: 700;
  flex: 1;
}

.mini-btn {
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  color: var(--text-main);
  font-size: 0.75rem;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 6px;
  cursor: pointer;
}

.mini-btn:hover {
  background: #e2e8f0;
}

.step-list {
  list-style: none;
  font-size: 0.82rem;
  color: var(--text-muted);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.step-item.active {
  color: var(--text-main);
  font-weight: 600;
}

.status-cluster {
  flex: 1 1 260px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.metric-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.metric-label {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--text-muted);
  letter-spacing: 0.05em;
}

.metric-value {
  font-size: 1.35rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.metric-value.overtime {
  color: var(--accent-red);
}

.safety-box {
  flex: 1;
}

.safety-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.meter-track {
  width: 100%;
  height: 12px;
  background: #e2e8f0;
  border-radius: 999px;
  overflow: hidden;
  border: 1px solid #cbd5e1;
}

.meter-fill {
  height: 100%;
  background: var(--accent-green);
  transition: width 0.25s ease, background-color 0.25s ease;
}

/* --- VIEWPORT & CANVAS --- */
#viewport-container {
  position: relative;
  width: 100%;
  background: #2b333d;
  border-radius: var(--radius-md);
  border: 3px solid #3e4c59;
  overflow: hidden;
  box-shadow: var(--shadow-soft);
  display: flex;
  justify-content: center;
  align-items: center;
}

#kitchen-canvas {
  display: block;
  width: 100%;
  height: auto;
  max-height: 62vh;
  cursor: pointer;
  touch-action: none;
}

/* --- OVERLAYS (RECIPE PICKER & STATION MINIGAMES) --- */
.overlay-screen {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.76);
  backdrop-filter: blur(3px);
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 14px;
  z-index: 20;
}

.picker-panel {
  background: #fffbeb;
  border: 3px solid #f59e0b;
  border-radius: 16px;
  padding: 18px;
  width: 100%;
  max-width: 720px;
  max-height: 100%;
  overflow-y: auto;
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.4);
}

.picker-header {
  text-align: center;
  margin-bottom: 14px;
}

.picker-kicker {
  display: inline-block;
  background: #f59e0b;
  color: #ffffff;
  font-size: 0.72rem;
  font-weight: 800;
  padding: 3px 10px;
  border-radius: 999px;
  letter-spacing: 0.06em;
  margin-bottom: 4px;
}

.picker-header h2 {
  font-size: 1.4rem;
  color: #78350f;
}

.picker-header p {
  font-size: 0.88rem;
  color: #92400e;
}

.recipe-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
  gap: 12px;
}

.ticket-card {
  background: #ffffff;
  border: 2px dashed #cbd5e1;
  border-top: 8px solid var(--accent-blue);
  border-radius: 12px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
  transition: transform 0.15s ease, border-color 0.15s ease;
}

.ticket-card:hover {
  transform: translateY(-3px);
  border-color: var(--accent-blue);
}

.ticket-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--text-muted);
}

.ticket-time {
  background: #eff6ff;
  color: var(--accent-blue);
  padding: 2px 7px;
  border-radius: 6px;
}

.ticket-title {
  font-size: 1.05rem;
  font-weight: 800;
  color: var(--text-main);
}

.ticket-desc {
  font-size: 0.8rem;
  color: var(--text-muted);
  line-height: 1.35;
}

.ticket-icons {
  font-size: 1.35rem;
  background: #f8fafc;
  padding: 6px;
  border-radius: 8px;
  text-align: center;
  letter-spacing: 4px;
}

.start-ticket-btn {
  width: 100%;
  padding: 9px;
  border: none;
  border-radius: 8px;
  background: var(--accent-green);
  color: #ffffff;
  font-weight: 800;
  font-size: 0.88rem;
  cursor: pointer;
}

.start-ticket-btn:hover {
  background: #15803d;
}

/* --- STATION MODAL SHELL --- */
.station-modal {
  background: #ffffff;
  border: 3px solid #334155;
  border-radius: 16px;
  width: 100%;
  max-width: 720px;
  max-height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.45);
}

.station-modal-header {
  background: #1e293b;
  color: #ffffff;
  padding: 10px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.station-modal-header h2 {
  font-size: 1.1rem;
}

.close-modal-btn {
  background: #ef4444;
  color: #ffffff;
  border: none;
  padding: 6px 12px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 0.82rem;
  cursor: pointer;
}

.station-modal-body {
  padding: 18px;
  overflow-y: auto;
  text-align: center;
}

/* --- FRIDGE, SINK, PREP & STOVE MINIGAME STYLES --- */
.mg-subtitle {
  font-size: 0.9rem;
  color: var(--text-muted);
  margin-bottom: 14px;
}

.fridge-layout {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 12px;
  text-align: left;
}

.shelf-box {
  border-radius: 12px;
  padding: 12px;
  border: 2px solid #cbd5e1;
}

.fridge-shelf {
  background: #eff6ff;
  border-color: #93c5fd;
}

.pantry-shelf {
  background: #fefce8;
  border-color: #fde047;
}

.shelf-title {
  font-size: 0.85rem;
  font-weight: 800;
  margin-bottom: 10px;
  color: var(--text-main);
}

.shelf-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ing-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 2px solid #cbd5e1;
  background: #ffffff;
  cursor: pointer;
  font-weight: 700;
  color: var(--text-main);
  transition: transform 0.1s ease, border-color 0.15s ease;
}

.ing-btn:hover:not(:disabled) {
  border-color: var(--accent-blue);
  transform: translateY(-1px);
}

.ing-btn.collected {
  background: #dcfce7;
  border-color: var(--accent-green);
  color: #166534;
  cursor: default;
}

.ing-icon {
  font-size: 1.4rem;
}

.ing-name {
  flex: 1;
  text-align: left;
  font-size: 0.88rem;
}

.ing-tag {
  font-size: 0.74rem;
  padding: 3px 8px;
  border-radius: 999px;
  background: #f1f5f9;
}

.mg-footer-note {
  margin-top: 14px;
  padding: 8px 12px;
  background: #f8fafc;
  border-radius: 8px;
  font-size: 0.85rem;
  color: var(--text-main);
}

.sink-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 12px;
}

.sink-basin {
  background: #f0f9ff;
  border: 2px solid #7dd3fc;
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
}

.basin-title {
  font-size: 0.95rem;
  font-weight: 800;
  color: #0369a1;
}

.basin-desc {
  font-size: 0.84rem;
  color: var(--text-muted);
  line-height: 1.35;
}

.mg-action-btn {
  padding: 10px 14px;
  border: none;
  border-radius: 10px;
  font-weight: 800;
  font-size: 0.9rem;
  cursor: pointer;
}

.mg-action-btn.warn {
  background: var(--accent-amber);
  color: #ffffff;
}

.mg-action-btn.done {
  background: var(--accent-green);
  color: #ffffff;
}

.wash-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.wash-item-btn {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border-radius: 10px;
  border: 2px solid #38bdf8;
  background: #ffffff;
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;
}

.wash-item-btn.washed {
  background: #dcfce7;
  border-color: var(--accent-green);
  color: #166534;
  cursor: default;
}

/* --- PREP COUNTER STYLES --- */
.claw-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 12px;
  margin-bottom: 12px;
  text-align: left;
  flex-wrap: wrap;
}

.claw-banner.unsafe {
  background: #fef3c7;
  border: 2px solid #f59e0b;
}

.claw-banner.safe {
  background: #dcfce7;
  border: 2px solid #22c55e;
}

.claw-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 0.84rem;
}

.cutting-board {
  background: #fef9c3;
  border: 3px solid #ca8a04;
  border-radius: 14px;
  padding: 12px;
}

.board-label {
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #854d0e;
  margin-bottom: 10px;
}

.chop-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.chop-card {
  background: #ffffff;
  border: 2px solid #cbd5e1;
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.chop-card.chopped {
  background: #f0fdf4;
  border-color: var(--accent-green);
}

.chop-header {
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
}

.chop-icon {
  font-size: 1.6rem;
}

.chop-name {
  font-weight: 800;
  font-size: 0.92rem;
}

.chop-status {
  font-size: 0.78rem;
  color: var(--text-muted);
}

.chop-btn {
  padding: 8px 14px;
  border: none;
  border-radius: 8px;
  background: var(--accent-blue);
  color: #ffffff;
  font-weight: 800;
  font-size: 0.86rem;
  cursor: pointer;
}

.chop-btn:disabled {
  background: var(--accent-green);
  cursor: default;
}

/* --- STOVE & OVEN STYLES --- */
.stove-range {
  background: #1e293b;
  border: 3px solid #0f172a;
  border-radius: 14px;
  padding: 12px;
}

.range-label {
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #94a3b8;
  margin-bottom: 10px;
}

.cook-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cook-card {
  background: #ffffff;
  border: 2px solid #cbd5e1;
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cook-card.active-burn {
  border-color: #f97316;
  background: #fff7ed;
}

.cook-card.cooked {
  border-color: var(--accent-green);
  background: #f0fdf4;
}

.cook-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.cook-btn {
  padding: 8px 14px;
  border: none;
  border-radius: 8px;
  background: #ea580c;
  color: #ffffff;
  font-weight: 800;
  font-size: 0.85rem;
  cursor: pointer;
}

.cook-btn.ready {
  background: var(--accent-green);
}

.cook-btn:disabled {
  background: var(--accent-green);
  cursor: default;
}

.cook-bar-track {
  position: relative;
  width: 100%;
  height: 14px;
  background: #e2e8f0;
  border-radius: 999px;
  overflow: hidden;
  border: 1px solid #94a3b8;
}

.cook-safe-zone {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 75%;
  width: 25%;
  background: rgba(34, 197, 94, 0.35);
  border-left: 2px dashed #15803d;
}

.cook-bar-fill {
  height: 100%;
  background: #f97316;
  transition: width 0.12s linear;
}

.cook-bar-fill.in-zone {
  background: var(--accent-green);
}

.toast {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(15, 23, 42, 0.94);
  color: #ffffff;
  padding: 10px 18px;
  border-radius: 999px;
  font-size: 0.88rem;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: 30;
  text-align: center;
  max-width: 90%;
}

.interact-banner {
  position: absolute;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%);
  background: #fef3c7;
  color: #78350f;
  border: 2px solid #f59e0b;
  padding: 8px 16px;
  border-radius: 999px;
  font-size: 0.9rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  z-index: 9;
  white-space: nowrap;
}

.hidden {
  display: none !important;
}

/* --- BOTTOM HUD --- */
#bottom-hud {
  background: var(--panel-bg);
  border: 2px solid var(--panel-border);
  border-radius: var(--radius-md);
  padding: 10px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.hygiene-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #f1f5f9;
  padding: 8px 12px;
  border-radius: 999px;
  font-size: 0.85rem;
  border: 1px solid #cbd5e1;
}

.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}

.status-dot.clean {
  background: var(--accent-green);
}

.status-dot.dirty {
  background: var(--accent-red);
}

.hotbar {
  display: flex;
  gap: 10px;
}

.slot {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 98px;
  padding: 6px 10px;
  border-radius: 10px;
  border: 2px solid #cbd5e1;
  background: #f8fafc;
}

.slot.active {
  border-color: var(--accent-blue);
  background: #eff6ff;
}

.slot-label {
  font-size: 0.65rem;
  font-weight: 700;
  color: var(--text-muted);
}

.slot-icon {
  font-size: 1.35rem;
  line-height: 1.2;
}

.slot-name {
  font-size: 0.78rem;
  font-weight: 600;
}

/* --- MOBILE / TOUCH CONTROLS --- */
.touch-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dpad {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.dpad-mid {
  display: flex;
  gap: 4px;
}

.pad-btn {
  width: 36px;
  height: 36px;
  border: 1px solid #94a3b8;
  border-radius: 8px;
  background: #f1f5f9;
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--text-main);
  cursor: pointer;
}

.pad-btn:active {
  background: #cbd5e1;
}

.action-btn {
  height: 52px;
  padding: 0 16px;
  border: none;
  border-radius: 10px;
  background: var(--accent-blue);
  color: #ffffff;
  font-weight: 800;
  font-size: 0.9rem;
  cursor: pointer;
}

.action-btn:active {
  background: #1d4ed8;
}

@media (max-width: 640px) {
  .metric-value {
    font-size: 1.15rem;
  }
  #bottom-hud {
    justify-content: center;
  }
}
```

### How to check it:
1. Paste the complete code above into `2_script/script.js` and `3_style/style.css` in your GitHub repository.
2. Commit with the message: `Add Stove & Oven cooking minigame with oven mitts and fire hazard`.
3. Open your live site, grab ingredients at the **Fridge**, wash hands/produce at the **Sink**, chop at the **Prep Counter**, and open the **Stove & Oven**.
4. Put on **Oven Mitts**, start cooking, and pull your food off in the green **75%–100%** zone (or test letting it burn to see the grease fire and extinguisher rescue!).

Once you've verified the Stove & Oven minigame works, say **"go"** and we will build the final **Plating Window** minigame and end-of-order scorecard!

```
=== HANDOFF ===
Goal:        Build a 2D/first-person hybrid Kitchen Safety & Culinary Simulator for a college teach-a-skill project aimed at everyday players and kids
Files:       index.html - Main page, HUD, recipe picker, and station modal shell
Files:       1_data/data.js - Kitchen stations, safety rules, and 3 Papa's-style recipes
Files:       2_script/script.js - Top-down kitchen engine plus Fridge, Sink, Prep, and Stove minigames
Files:       3_style/style.css - Layout, ticket picker, and Fridge/Sink/Prep/Stove minigame styling
Working now: Order ticket picker, top-down movement, Fire Safety Station, Fridge & Pantry, Hand & Dish Sink, Prep Counter, and Stove & Oven minigames
Just did:    Implemented the interactive Stove & Oven cooking minigame with oven mitts safety check, safe temperature zone, and fire hazard in 2_script/script.js and 3_style/style.css
Next step:   Build the Plating Window minigame and end-of-order scorecard to complete the full gameplay loop
Watch out:   Always send complete files (never diffs) and follow 11-2_HANDOFF_TEMPLATE.md format