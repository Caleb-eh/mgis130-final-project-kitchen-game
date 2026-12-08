/* ==========================================================================
   Kitchen Safety & Culinary Simulator - Core Engine (2_script/script.js)
   Complete Gameplay Loop: Dynamic Tickets, Stocked Pantry/Fridge, Interactive
   Drag-to-Clean Sink, Interactive Prep Counter, 4-Burner Stove & Utensils,
   Safety Station, and Drag-to-Match Plating Window.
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
  const activeTicketPill = document.getElementById("active-ticket-pill");
  const ticketCapColorEl = document.getElementById("ticket-cap-color");
  const ticketDishIconsEl = document.getElementById("ticket-dish-icons");

  const timerEl = document.getElementById("shift-timer");
  const timerFillEl = document.getElementById("timer-meter-fill");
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

  // --- PLATING TARGET LAYOUT TEMPLATES ---
  const PLATING_LAYOUTS = [
    {
      name: "Classic Bistro",
      zones: {
        top: { x: 50, y: 27 },
        left: { x: 33, y: 65 },
        right: { x: 67, y: 65 }
      }
    },
    {
      name: "Diagonal Chef's Arc",
      zones: {
        top: { x: 70, y: 31 },
        left: { x: 31, y: 45 },
        right: { x: 58, y: 72 }
      }
    },
    {
      name: "Stacked Tower",
      zones: {
        top: { x: 50, y: 25 },
        left: { x: 50, y: 50 },
        right: { x: 50, y: 75 }
      }
    }
  ];

  // --- SCALED 960x540 KITCHEN STATION LAYOUT (Matches Illustrated Kitchen) ---
// ... existing code ... -->
  // --- GAME STATE ---
  const state = {
    totalShiftOrders: 5,
    currentTicket: null,
    activeRecipe: null,
    orderCount: 0,
    completedOrders: 0,
// ... existing code ... -->
  function generateSingleRandomTicket() {
    const base = BASE_RECIPES[Math.floor(Math.random() * BASE_RECIPES.length)];
    const hasSubs = Array.isArray(base.substitutions) && base.substitutions.length > 0;
    const applySwap = hasSubs && Math.random() < 0.5;
    state.currentTicket = buildTicketFromBase(base, applySwap);
  }

  // --- RENDER SINGLE INCOMING TICKET CARD ---
  function renderRecipePicker() {
    if (!state.currentTicket) {
      generateSingleRandomTicket();
    }

    const nextNum = Math.min(state.totalShiftOrders, state.completedOrders + 1);
    const kickerEl = document.getElementById("shift-progress-kicker");
    if (kickerEl) {
      kickerEl.textContent = `SHIFT ORDER ${nextNum} OF ${state.totalShiftOrders}`;
    }

    const ticket = state.currentTicket;
    recipeCardsGrid.innerHTML = "";

    const card = document.createElement("div");
    card.className = `ticket-card ${ticket.customerNote ? "special-ticket" : ""}`;
    card.style.maxWidth = "440px";
    card.style.margin = "0 auto";
    const iconsStr = ticket.ingredients.map((i) => i.icon).join(" ");
    const ingListStr = ticket.ingredients.map((i) => i.name).join(" • ");

    card.innerHTML = `
      <div class="ticket-top">
        <span class="${ticket.customerNote ? "swap-badge" : ""}">
          ${ticket.customerNote ? "⭐ CUSTOM REQUEST" : `STANDARD • ${ticket.difficulty.toUpperCase()}`}
        </span>
        <span class="ticket-time">⏱ ${formatSeconds(ticket.recommendedTime)}</span>
      </div>
      <div class="ticket-title" style="font-size:1.25rem;">${ticket.name}</div>
      ${
        ticket.customerNote
          ? `<div class="customer-note-box">📝 ${ticket.customerNote}</div>`
          : `<div class="ticket-desc">${ticket.description}</div>`
      }
      <div class="ticket-icons" style="font-size:1.85rem; padding:10px;">${iconsStr}</div>
      <div class="ticket-ing-list">${ingListStr}</div>
      <button type="button" class="start-ticket-btn" style="font-size:1rem; padding:12px;">
        Start Order ${nextNum} of ${state.totalShiftOrders}
      </button>
    `;
    card.querySelector(".start-ticket-btn").addEventListener("click", () => {
      selectRecipe(ticket);
    });
    recipeCardsGrid.appendChild(card);
  }

  function selectRecipe(ticket) {
    state.activeRecipe = ticket;
    state.orderCount = state.completedOrders + 1;
    state.timeRemaining = ticket.recommendedTime;
// ... existing code ... -->
    state.chef.x = 480;
    state.chef.y = 315;

    orderBadgeEl.textContent = `ORDER ${state.orderCount}/${state.totalShiftOrders}`;
    recipeTitleEl.textContent = ticket.name;
    if (ticketDishIconsEl) {
      ticketDishIconsEl.textContent = ticket.ingredients.map((i) => i.icon).join(" ");
    }
    if (ticketCapColorEl) {
      ticketCapColorEl.style.backgroundColor = ticket.customerNote ? "#d97706" : "#dc2626";
    }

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
    showToast(`Order ${state.orderCount} of ${state.totalShiftOrders}: ${ticket.name}!`);
  }
// ... existing code ... -->
        state.completedOrders += 1;
        const shiftComplete = state.completedOrders >= state.totalShiftOrders;
        const score = state.safetyScore;
        let grade = "A+ Master Safety Chef";
        if (score < 70) grade = "C — Needs Safer Kitchen Habits";
        else if (score < 90) grade = "B — Good Job, Watch the Details!";

        stationModalTitle.textContent = shiftComplete
          ? "🏆 5-Order Shift Complete! Final Inspector Report"
          : `🛎️ Order ${state.completedOrders} of ${state.totalShiftOrders} Served!`;
        stationModalBody.innerHTML = `
          <div class="scorecard-box">
            <div class="scorecard-icons">${recipe.ingredients.map((i) => i.icon).join(" ")}</div>
            <h3 style="font-size:1.3rem; margin-bottom:4px;">${recipe.name} Served!</h3>
            <p style="color:#475569; font-size:0.92rem; margin-bottom:12px;">
              Shift Progress: <strong>${state.completedOrders} / ${state.totalShiftOrders} Orders Completed</strong>
            </p>

            <div class="scorecard-stats">
              <div class="stat-pill">
                <span>SAFETY SCORE</span>
                <strong>${score}%</strong>
              </div>
              <div class="stat-pill">
                <span>PLATING MATCH</span>
                <strong>${presentationScore}%</strong>
              </div>
              <div class="stat-pill">
                <span>TIME STATUS</span>
                <strong>${state.overtimeSeconds > 0 ? `+${formatSeconds(state.overtimeSeconds)} Over` : `${formatSeconds(state.timeRemaining)} Left`}</strong>
              </div>
            </div>

            <div class="grade-banner">${grade}</div>
            ${presentationNotice}
            ${overtimeNotice}

            <button type="button" id="btn-next-ticket" class="start-ticket-btn" style="margin-top:14px; font-size:1rem; padding:12px;">
              ${
                shiftComplete
                  ? "🔄 Start a New 5-Order Shift"
                  : `📋 Next Order (${state.completedOrders + 1} of ${state.totalShiftOrders})`
              }
            </button>
          </div>
        `;

        const nextBtn = document.getElementById("btn-next-ticket");
        if (nextBtn) {
          nextBtn.addEventListener("click", () => {
            closeStationModal();
            if (shiftComplete) {
              state.completedOrders = 0;
              state.orderCount = 0;
              state.safetyScore = 100;
            }
            state.activeRecipe = null;
            generateSingleRandomTicket();
            renderRecipePicker();
            recipePickerOverlay.classList.remove("hidden");
            updateHUD();
          });
        }
      });
    }
  }
// ... existing code ... -->
  // --- INPUT LISTENERS ---
  const openOrderBoard = () => {
    closeStationModal();
    if (!state.currentTicket) {
      generateSingleRandomTicket();
    }
    renderRecipePicker();
    recipePickerOverlay.classList.remove("hidden");
  };
// ... existing code ... -->
  // Initialize
  generateSingleRandomTicket();
  renderRecipePicker();
  updateHUD();
  requestAnimationFrame(gameLoop);
})();