/* ==========================================================================
   Kitchen Safety & Culinary Simulator - Core Engine (script.js)
   Milestone 1: Top-Down 2D Movement, Collision, HUD & Station Interaction
   ========================================================================== */

(function () {
  "use strict";

  // --- DOM REFERENCES ---
  const canvas = document.getElementById("kitchen-canvas");
  const ctx = canvas.getContext("2d");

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

  // --- GAME STATE ---
  const state = {
    safetyScore: 100,
    timeRemaining: RECIPES[0].timeLimit,
    heldItem: null,
    equippedGear: null,
    contaminatedHands: false,
    nearbyStation: null,
    targetPoint: null, // Used when tapping/clicking on the floor to move
    chef: {
      x: 400,
      y: 260,
      radius: 20,
      speed: 220 // pixels per second
    }
  };

  // --- INPUT TRACKING ---
  const keys = {
    up: false,
    down: false,
    left: false,
    right: false
  };

  let toastTimeout = null;

  // --- HELPER: SHOW FEEDBACK TOAST ---
  function showToast(message, durationMs = 2600) {
    toastEl.textContent = message;
    toastEl.classList.remove("hidden");
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, durationMs);
  }

  // --- HELPER: UPDATE HUD ---
  function updateHUD() {
    // Timer formatting MM:SS
    const mins = Math.floor(Math.max(0, state.timeRemaining) / 60);
    const secs = Math.floor(Math.max(0, state.timeRemaining) % 60);
    timerEl.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

    // Safety Meter
    safetyTextEl.textContent = `${state.safetyScore}%`;
    safetyFillEl.style.width = `${state.safetyScore}%`;
    if (state.safetyScore > 70) {
      safetyFillEl.style.backgroundColor = "#16a34a";
    } else if (state.safetyScore > 40) {
      safetyFillEl.style.backgroundColor = "#d97706";
    } else {
      safetyFillEl.style.backgroundColor = "#dc2626";
    }

    // Inventory Slots
    if (state.heldItem) {
      heldIconEl.textContent = state.heldItem.icon;
      heldNameEl.textContent = state.heldItem.name;
    } else {
      heldIconEl.textContent = "👐";
      heldNameEl.textContent = "Empty";
    }

    if (state.equippedGear) {
      ppeIconEl.textContent = state.equippedGear.icon;
      ppeNameEl.textContent = state.equippedGear.name;
    } else {
      ppeIconEl.textContent = "🧤";
      ppeNameEl.textContent = "None";
    }

    // Hands Hygiene Indicator
    if (state.contaminatedHands) {
      handsStatusEl.innerHTML = `<span class="status-dot dirty"></span><span>Hands: <strong>Raw Poultry!</strong></span>`;
    } else {
      handsStatusEl.innerHTML = `<span class="status-dot clean"></span><span>Hands: <strong>Clean</strong></span>`;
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

  // --- FIND NEAREST STATION WITHIN REACH ---
  function findNearbyStation() {
    const reach = state.chef.radius + 26;
    for (const station of KITCHEN_STATIONS) {
      if (circleRectCollides(state.chef.x, state.chef.y, reach, station)) {
        return station;
      }
    }
    return null;
  }

  // --- STATION INTERACTION (MILESTONE 1 PREVIEW) ---
  function interactWithStation() {
    if (!state.nearbyStation) {
      showToast("Walk close to a kitchen station first!");
      return;
    }

    const st = state.nearbyStation;
    // Milestone 1 quick test interactions so the player can test pickups & hygiene
    if (st.id === "fridge") {
      state.heldItem = { name: "Raw Chicken", icon: "🍗" };
      state.contaminatedHands = true;
      showToast("Picked up Raw Chicken! Careful: your hands now have raw poultry germs.");
    } else if (st.id === "sink") {
      state.contaminatedHands = false;
      showToast("Washed hands with warm water and soap for 20 seconds! Hands are clean.");
    } else if (st.id === "safety") {
      state.equippedGear = { name: "Oven Mitts", icon: "🧤" };
      showToast("Equipped Heat-Resistant Oven Mitts!");
    } else {
      showToast(`${st.icon} ${st.name}: ${st.description}`);
    }

    updateHUD();
  }

  // --- INPUT LISTENERS (KEYBOARD, TOUCH D-PAD & CANVAS TAP) ---
  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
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
    if (key === "w" || e.key === "ArrowUp") keys.up = false;
    if (key === "s" || e.key === "ArrowDown") keys.down = false;
    if (key === "a" || e.key === "ArrowLeft") keys.left = false;
    if (key === "d" || e.key === "ArrowRight") keys.right = false;
  });

  // On-screen D-pad support for phones & tablets
  document.querySelectorAll(".pad-btn").forEach((btn) => {
    const dir = btn.dataset.dir;
    const press = (e) => {
      e.preventDefault();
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

  // Tap/Click anywhere on the canvas to walk there (or interact if tapping a nearby station)
  canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    // If player clicks directly on the station they are already standing next to, interact!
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
  function update(dt) {
    // Countdown shift timer
    if (state.timeRemaining > 0) {
      state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    }

    let vx = 0;
    let vy = 0;

    if (keys.up) vy -= 1;
    if (keys.down) vy += 1;
    if (keys.left) vx -= 1;
    if (keys.right) vx += 1;

    // Tap-to-walk movement if no directional keys are held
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
      // Normalize diagonal keyboard movement
      const len = Math.hypot(vx, vy);
      vx /= len;
      vy /= len;
    }

    if (vx !== 0 || vy !== 0) {
      const stepX = vx * state.chef.speed * dt;
      const stepY = vy * state.chef.speed * dt;

      if (canMoveTo(state.chef.x + stepX, state.chef.y)) {
        state.chef.x += stepX;
      }
      if (canMoveTo(state.chef.x, state.chef.y + stepY)) {
        state.chef.y += stepY;
      }
    }

    // Check station proximity
    state.nearbyStation = findNearbyStation();
    if (state.nearbyStation) {
      interactPromptEl.classList.remove("hidden");
      interactTextEl.innerHTML = `Press <strong>E</strong> or tap <strong>USE</strong> for <strong>${state.nearbyStation.name}</strong>`;
    } else {
      interactPromptEl.classList.add("hidden");
    }

    updateHUD();
  }

  // --- RENDER LOOP ---
  function drawKitchenFloor() {
    const tileSize = 40;
    for (let y = 0; y < canvas.height; y += tileSize) {
      for (let x = 0; x < canvas.width; x += tileSize) {
        const isEven = ((x / tileSize) + (y / tileSize)) % 2 === 0;
        ctx.fillStyle = isEven ? "#f4f1ea" : "#eae5da";
        ctx.fillRect(x, y, tileSize, tileSize);
      }
    }

    // Outer kitchen wall border
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  }

  function drawStations() {
    for (const st of KITCHEN_STATIONS) {
      const isNearby = state.nearbyStation && state.nearbyStation.id === st.id;

      // Highlight aura when chef is within reach
      if (isNearby) {
        ctx.fillStyle = "rgba(37, 99, 235, 0.18)";
        ctx.beginPath();
        ctx.roundRect(st.x - 6, st.y - 6, st.width + 12, st.height + 12, 14);
        ctx.fill();
      }

      // Station counter body
      ctx.fillStyle = st.color;
      ctx.strokeStyle = isNearby ? "#1d4ed8" : st.borderColor;
      ctx.lineWidth = isNearby ? 4 : 2.5;
      ctx.beginPath();
      ctx.roundRect(st.x, st.y, st.width, st.height, 10);
      ctx.fill();
      ctx.stroke();

      // Station Icon + Label
      ctx.fillStyle = "#0f172a";
      ctx.font = "22px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(st.icon, st.x + st.width / 2, st.y + 33);

      ctx.font = "bold 12px sans-serif";
      ctx.fillText(st.name, st.x + st.width / 2, st.y + 58);
    }
  }

  function drawChef() {
    const { x, y, radius } = state.chef;

    // Tap destination marker
    if (state.targetPoint) {
      ctx.strokeStyle = "rgba(37, 99, 235, 0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.targetPoint.x, state.targetPoint.y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Drop shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.2)";
    ctx.beginPath();
    ctx.ellipse(x, y + radius - 2, radius * 0.9, radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chef body (white coat)
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Chef hat top detail
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(x, y - 2, radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Show held item floating next to chef
    if (state.heldItem) {
      ctx.font = "20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.heldItem.icon, x + radius + 6, y - 6);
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

  // Start the game
  updateHUD();
  showToast("Welcome to the kitchen! Walk to a station using WASD, Arrows, or Tap.");
  requestAnimationFrame(gameLoop);
})();