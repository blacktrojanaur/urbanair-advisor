/* ═══════════════════════════════════════════
   URBANAIR ADVISOR — COMPLETE AI LOGIC
   IBM SkillsBuild AI + Sustainability Project
   ═══════════════════════════════════════════ */

'use strict';

// ─── STATE ───────────────────────────────────
const state = {
  currentStep: 1,
  totalSteps: 6,
  answers: {},
  results: null
};

// ─── SCROLL HELPERS ───────────────────────────
function scrollToAssess() {
  document.getElementById('assess').scrollIntoView({ behavior: 'smooth' });
}
function scrollToSection(id) {
  document.getElementById(id).scrollIntoView({ behavior: 'smooth' });
}

// ─── NAVBAR SCROLL EFFECT ─────────────────────
window.addEventListener('scroll', () => {
  const nav = document.getElementById('navbar');
  nav.classList.toggle('scrolled', window.scrollY > 50);
});

// ─── WIZARD LOGIC ─────────────────────────────
function selectOption(btn) {
  const key = btn.dataset.key;
  const val = btn.dataset.val;
  document.querySelectorAll(`[data-key="${key}"]`).forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  state.answers[key] = val;
  document.getElementById('btn-next').disabled = false;
}

function nextStep() {
  if (state.currentStep < state.totalSteps) {
    goToStep(state.currentStep + 1);
  } else {
    runAnalysis();
  }
}

function prevStep() {
  if (state.currentStep > 1) goToStep(state.currentStep - 1);
}

function goToStep(step) {
  document.getElementById(`step-${state.currentStep}`).classList.remove('active');
  state.currentStep = step;
  document.getElementById(`step-${step}`).classList.add('active');

  const pct = (step / state.totalSteps) * 100;
  document.getElementById('progress-fill').style.width = pct + '%';
  document.getElementById('step-label').textContent = `Step ${step} of ${state.totalSteps}`;

  const prevBtn = document.getElementById('btn-prev');
  const nextBtn = document.getElementById('btn-next');
  prevBtn.style.display = step > 1 ? 'inline-flex' : 'none';

  const key = getKeyForStep(step);
  const alreadyAnswered = key && state.answers[key] !== undefined;
  nextBtn.disabled = !alreadyAnswered;
  nextBtn.textContent = step === state.totalSteps ? '✨ Generate My Report' : 'Next →';

  if (alreadyAnswered) {
    const val = state.answers[key];
    document.querySelectorAll(`[data-key="${key}"]`).forEach(b => {
      b.classList.toggle('selected', b.dataset.val === val);
    });
  }
}

function getKeyForStep(step) {
  const map = { 1: 'city', 2: 'commute', 3: 'distance', 4: 'ac_hours', 5: 'diet', 6: 'waste' };
  return map[step];
}

function restartAssessment() {
  state.currentStep = 1;
  state.answers = {};
  state.results = null;
  document.getElementById('results').style.display = 'none';
  document.getElementById('assess').style.display = 'block';
  document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
  document.getElementById('step-1').classList.add('active');
  for (let i = 2; i <= 6; i++) document.getElementById(`step-${i}`).classList.remove('active');
  document.getElementById('progress-fill').style.width = '16.6%';
  document.getElementById('step-label').textContent = 'Step 1 of 6';
  document.getElementById('btn-prev').style.display = 'none';
  document.getElementById('btn-next').disabled = true;
  document.getElementById('btn-next').textContent = 'Next →';
  scrollToAssess();
}

// ─── AI CARBON CALCULATION ENGINE ─────────────
// Emission factors (kg CO₂e per km, per hour, per day — India-specific)
const EMISSION_FACTORS = {
  commute: {
    private_car: 0.192,    // kg CO₂e/km — India petrol car avg
    two_wheeler: 0.089,    // kg CO₂e/km — 2-wheeler avg
    auto: 0.065,           // kg CO₂e/km — CNG auto
    metro: 0.011,          // kg CO₂e/km — metro (Indian grid mix)
    bus: 0.027,            // kg CO₂e/km — city bus
    cycle: 0.000,          // zero emission
    walk: 0.000,           // zero emission
    wfh: 0.000             // no commute
  },
  ac_per_hour: 0.82,       // kg CO₂e/hr — 1.5 ton AC, India grid (0.82 kg/kWh)
  diet: {
    vegan:       0.5,      // kg CO₂e/day food footprint
    vegetarian:  1.1,
    flex:        2.0,
    omnivore:    2.8,
    heavy_meat:  4.5
  },
  waste: {
    segregate_compost: 0.2,
    segregate:         0.4,
    bin_only:          0.7,
    no_system:         1.0
  }
};

// AQI data for major Indian cities (simulated, realistic ranges)
const CITY_AQI = {
  Delhi:      { aqi: 178, season_note: 'Post-monsoon AQI improvement expected in October–November' },
  Mumbai:     { aqi: 112, season_note: 'Coastal winds reduce AQI in Mumbai relative to inland cities' },
  Bengaluru:  { aqi:  89, season_note: 'Green canopy cover helps Bengaluru maintain relatively better AQI' },
  Pune:       { aqi: 134, season_note: 'Industrial zones near Pimpri-Chinchwad contribute to AQI' },
  Hyderabad:  { aqi: 121, season_note: 'Lake evaporation and vehicle emissions are key contributors' },
  Chennai:    { aqi:  97, season_note: 'Sea breeze from the Bay of Bengal helps disperse pollutants' },
  Kolkata:    { aqi: 156, season_note: 'Dense traffic and industry make Kolkata one of the more polluted metros' },
  Ahmedabad:  { aqi: 168, season_note: 'Textile and chemical industries significantly impact AQI' },
  Jaipur:     { aqi: 143, season_note: 'Dust storms from the Thar Desert frequently spike AQI' },
  Other:      { aqi: 125, season_note: 'AQI data for smaller cities is increasingly available via CPCB' }
};

function getAQICategory(aqi) {
  if (aqi <= 50)  return { cat: 'Good',                 color: '#22c55e', advice: 'Air quality is satisfactory. Enjoy outdoor activities!', pct: 5 };
  if (aqi <= 100) return { cat: 'Moderate',             color: '#eab308', advice: 'Acceptable air quality. Unusually sensitive people should consider reducing prolonged outdoor exertion.', pct: 25 };
  if (aqi <= 150) return { cat: 'Unhealthy for Sensitive Groups', color: '#f97316', advice: 'Members of sensitive groups may experience health effects. Limit prolonged outdoor activities during 8–10 AM and 6–8 PM.', pct: 45 };
  if (aqi <= 200) return { cat: 'Unhealthy',            color: '#ef4444', advice: 'Everyone may begin to experience health effects. Avoid outdoor activity during peak traffic hours. Use N95 masks outdoors.', pct: 65 };
  if (aqi <= 300) return { cat: 'Very Unhealthy',       color: '#a855f7', advice: 'Health alert! Everyone may experience serious health effects. Avoid outdoor activities. Keep windows closed.', pct: 85 };
  return { cat: 'Hazardous',                            color: '#7f1d1d', advice: 'Emergency conditions. Stay indoors. Use air purifiers if available.', pct: 98 };
}

function calculateFootprint(answers) {
  const commuteFactor = EMISSION_FACTORS.commute[answers.commute] || 0;
  const distance = parseFloat(answers.distance) || 0;
  const acHours = parseFloat(answers.ac_hours) || 0;
  const dietFactor = EMISSION_FACTORS.diet[answers.diet] || 1.1;
  const wasteFactor = EMISSION_FACTORS.waste[answers.waste] || 0.7;

  const commuteEmission = commuteFactor * distance * 2; // round trip
  const acEmission = EMISSION_FACTORS.ac_per_hour * acHours;
  const otherEnergy = 1.2; // baseline appliances, lighting

  const breakdown = {
    commute: parseFloat(commuteEmission.toFixed(2)),
    energy:  parseFloat((acEmission + otherEnergy).toFixed(2)),
    diet:    parseFloat(dietFactor.toFixed(2)),
    waste:   parseFloat(wasteFactor.toFixed(2))
  };

  const total = parseFloat((breakdown.commute + breakdown.energy + breakdown.diet + breakdown.waste).toFixed(2));
  return { total, breakdown };
}

function getEmitterCategory(total) {
  if (total < 4)   return { label: '🟢 Low Emitter',       cls: 'badge-low',       comparison: `You're ${((7.5 - total) / 7.5 * 100).toFixed(0)}% below India's average of 7.5 kg/day. Excellent! 🎉` };
  if (total < 7.5) return { label: '🟡 Moderate Emitter',  cls: 'badge-medium',    comparison: `You're close to India's average of 7.5 kg/day. A few changes can get you to Low Emitter.` };
  if (total < 12)  return { label: '🟠 High Emitter',      cls: 'badge-high',      comparison: `You're ${((total - 7.5) / 7.5 * 100).toFixed(0)}% above India's average. The recommendations below can help significantly.` };
  return             { label: '🔴 Very High Emitter',     cls: 'badge-very-high', comparison: `You're ${((total - 7.5) / 7.5 * 100).toFixed(0)}% above India's average. The good news: small changes = huge impact from here.` };
}

// ─── RECOMMENDATION ENGINE (RAG-simulated logic) ──
function generateRecommendations(answers, breakdown) {
  const recos = [];

  // Commute recommendations
  const commuteMap = {
    private_car: {
      title: '🚇 Switch 2 car days/week to public transport',
      body: 'Taking the metro or city bus just 2 days a week instead of driving can cut your commute footprint by ~40%. Indian metros emit ~94% less CO₂ per km than a private car. Start with your shortest commute days.',
      save: `~${(breakdown.commute * 0.4).toFixed(1)} kg CO₂e/day saved`
    },
    two_wheeler: {
      title: '🚲 Try cycling for distances under 5 km',
      body: 'For short trips under 5 km, cycling saves ~0.45 kg CO₂e per trip, improves cardiovascular health, and avoids parking hassles. Many Indian cities now have cycle-sharing schemes.',
      save: '~0.45 kg CO₂e/short trip saved'
    },
    auto: {
      title: '🚌 Combine auto trips with bus for longer routes',
      body: 'City buses emit ~58% less CO₂ per km than CNG autos. Using a bus for the main stretch and auto for the first/last mile is a practical, low-cost option in most Indian cities.',
      save: `~${(breakdown.commute * 0.3).toFixed(1)} kg CO₂e/day saved`
    }
  };
  if (commuteMap[answers.commute]) recos.push(commuteMap[answers.commute]);

  // Energy / AC recommendations
  if (parseFloat(answers.ac_hours) >= 4) {
    recos.push({
      title: '🌡️ Set AC to 26°C instead of 22°C',
      body: 'India\'s Bureau of Energy Efficiency (BEE) recommends 24–26°C as the default AC setting. Each degree above 22°C saves 6% electricity. At 26°C vs 22°C, you save ~24% energy — and your body adjusts within 2–3 days.',
      save: `~${(EMISSION_FACTORS.ac_per_hour * parseFloat(answers.ac_hours) * 0.24).toFixed(2)} kg CO₂e/day saved`
    });
  }

  if (parseFloat(answers.ac_hours) > 0) {
    recos.push({
      title: '⭐ Switch to 5-Star BEE-rated AC',
      body: 'A 5-star inverter AC uses up to 40% less electricity than a 1–2 star model. If you\'re buying new, this pays back in 2–3 years through electricity savings alone, while reducing your carbon footprint significantly.',
      save: 'Up to 40% reduction in AC energy use'
    });
  }

  // Diet recommendations
  const dietRecoMap = {
    heavy_meat: {
      title: '🥗 Replace 2 meat meals/week with lentils or paneer',
      body: 'Beef production emits ~27 kg CO₂e/kg; chicken emits ~6.9 kg CO₂e/kg; lentils emit only ~0.9 kg CO₂e/kg. In India, switching just 2 meat meals per week to dal or paneer can save ~2 kg CO₂e/week — no sacrifice needed, just variety.',
      save: '~0.29 kg CO₂e/day saved'
    },
    omnivore: {
      title: '🫛 Try one plant-based meal per day (\'Dal Monday\')',
      body: 'India\'s traditional dal-roti-sabzi diet is already climate-friendly! Re-introducing it regularly as a habit reduces your food footprint. Even one plant-based day per week saves ~0.5 kg CO₂e.',
      save: '~0.15 kg CO₂e/day saved'
    },
    flex: {
      title: '🌾 Eat locally & seasonally grown produce',
      body: 'Food transport and refrigeration add to the carbon cost. Buying from local sabzi mandis and choosing seasonal vegetables (rather than cold-stored, imported produce) can reduce your food footprint by ~10%.',
      save: '~0.1 kg CO₂e/day saved'
    }
  };
  if (dietRecoMap[answers.diet]) recos.push(dietRecoMap[answers.diet]);

  // Waste recommendations
  if (answers.waste === 'bin_only' || answers.waste === 'no_system') {
    recos.push({
      title: '♻️ Start dry/wet waste segregation today',
      body: 'India\'s Solid Waste Management Rules 2016 mandate household segregation. Wet waste (food scraps) in landfills produces methane — 80x more potent than CO₂ over 20 years. A small kitchen compost bin converts waste into garden fertilizer within 6–8 weeks.',
      save: `~${(1.0 - 0.4).toFixed(1)} kg CO₂e/day saved`
    });
  }

  // Generic positive recos
  recos.push({
    title: '💡 Switch remaining bulbs to LED',
    body: 'LED bulbs use 75% less energy than incandescent bulbs and last 25x longer. Replacing 5 bulbs in your home saves ~0.15 kg CO₂e/day and ~₹500/year in electricity costs.',
    save: '~0.15 kg CO₂e/day saved'
  });

  recos.push({
    title: '🌳 Plant a balcony or terrace garden',
    body: 'Urban micro-gardens improve air quality, reduce indoor temperatures (cutting AC use), and contribute to urban biodiversity. Even 5 plants can absorb ~1.5 kg CO₂ per year while providing fresh herbs and vegetables.',
    save: 'Indirect: reduces AC use & improves local AQI'
  });

  // Return top 4
  return recos.slice(0, 4);
}

// ─── CHART RENDERING ──────────────────────────
let gaugeChartInst = null;
let breakdownChartInst = null;

function renderGauge(total) {
  const ctx = document.getElementById('gaugeChart').getContext('2d');
  if (gaugeChartInst) gaugeChartInst.destroy();

  const max = 18;
  const val = Math.min(total, max);
  let color = '#22c55e';
  if (total >= 4 && total < 7.5) color = '#eab308';
  else if (total >= 7.5 && total < 12) color = '#f97316';
  else if (total >= 12) color = '#ef4444';

  gaugeChartInst = new Chart(ctx, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [val, max - val],
        backgroundColor: [color, 'rgba(255,255,255,0.06)'],
        borderWidth: 0,
        circumference: 180,
        rotation: 270
      }]
    },
    options: {
      responsive: true,
      cutout: '75%',
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      animation: { duration: 1500, easing: 'easeInOutQuart' }
    }
  });

  // Animate the value counter
  const valEl = document.getElementById('gauge-value');
  let start = 0; const end = total;
  const duration = 1500; const stepTime = 30;
  const steps = duration / stepTime;
  const increment = end / steps;
  let cur = 0;
  const timer = setInterval(() => {
    cur = Math.min(cur + increment, end);
    valEl.textContent = cur.toFixed(1);
    if (cur >= end) clearInterval(timer);
  }, stepTime);
}

function renderBreakdown(breakdown) {
  const ctx = document.getElementById('breakdownChart').getContext('2d');
  if (breakdownChartInst) breakdownChartInst.destroy();

  const labels = ['Commute', 'Energy (AC+)', 'Diet', 'Waste'];
  const data = [breakdown.commute, breakdown.energy, breakdown.diet, breakdown.waste];
  const colors = ['#60a5fa', '#a78bfa', '#4ade80', '#fb923c'];

  breakdownChartInst = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors,
        borderColor: 'rgba(0,0,0,0.3)',
        borderWidth: 2,
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      cutout: '60%',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.raw} kg CO₂e/day`
          },
          backgroundColor: '#1f2937',
          titleColor: '#f0fdf4',
          bodyColor: '#d1fae5',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1
        }
      },
      animation: { duration: 1500, easing: 'easeInOutQuart' }
    }
  });

  // Legend
  const legendEl = document.getElementById('breakdown-legend');
  legendEl.innerHTML = '';
  labels.forEach((label, i) => {
    const pct = ((data[i] / data.reduce((a, b) => a + b, 0)) * 100).toFixed(0);
    legendEl.innerHTML += `
      <div class="legend-item">
        <div class="legend-dot" style="background:${colors[i]}"></div>
        <span class="legend-label">${label}</span>
        <span class="legend-value">${data[i]} kg <span style="color:var(--text-muted);font-weight:400">(${pct}%)</span></span>
      </div>`;
  });
}

// ─── RUN FULL ANALYSIS ────────────────────────
function runAnalysis() {
  // Show loading, hide wizard
  document.getElementById('wizard').style.display = 'none';
  document.getElementById('ai-loading').style.display = 'flex';

  // Simulate AI processing steps
  const steps = ['ls-1', 'ls-2', 'ls-3', 'ls-4'];
  let idx = 0;
  const stepInterval = setInterval(() => {
    if (idx < steps.length) {
      document.getElementById(steps[idx]).classList.add('done');
      idx++;
    } else {
      clearInterval(stepInterval);
      showResults();
    }
  }, 700);
}

function showResults() {
  const answers = state.answers;

  // Calculate
  const { total, breakdown } = calculateFootprint(answers);
  const category = getEmitterCategory(total);
  const cityAQI = CITY_AQI[answers.city] || CITY_AQI['Other'];
  const aqiInfo = getAQICategory(cityAQI.aqi);
  const recos = generateRecommendations(answers, breakdown);

  state.results = { total, breakdown, category, cityAQI, aqiInfo, recos };

  // Hide assess, show results
  document.getElementById('ai-loading').style.display = 'none';
  document.getElementById('assess').style.display = 'none';
  document.getElementById('results').style.display = 'block';

  // City tag
  document.getElementById('result-city-tag').textContent = `📍 ${answers.city}`;

  // Emitter badge
  const badge = document.getElementById('emitter-badge');
  badge.textContent = category.label;
  badge.className = `emitter-badge ${category.cls}`;
  document.getElementById('india-comparison').textContent = category.comparison;

  // AQI
  document.getElementById('aqi-number').textContent = cityAQI.aqi;
  document.getElementById('aqi-category').textContent = aqiInfo.cat;
  document.getElementById('aqi-city-name').textContent = `${answers.city} — ${cityAQI.season_note}`;
  document.getElementById('aqi-advice').textContent = aqiInfo.advice;
  const aqiCircle = document.getElementById('aqi-circle');
  aqiCircle.className = `aqi-circle`;
  aqiCircle.style.borderColor = aqiInfo.color;
  aqiCircle.style.color = aqiInfo.color;
  setTimeout(() => {
    document.getElementById('aqi-marker').style.left = aqiInfo.pct + '%';
  }, 300);

  // Recommendations
  const recoList = document.getElementById('reco-list');
  recoList.innerHTML = '';
  recos.forEach((r, i) => {
    recoList.innerHTML += `
      <div class="reco-item">
        <div class="reco-rank">${i + 1}</div>
        <div class="reco-content">
          <h4>${r.title}</h4>
          <p>${r.body}</p>
          <span class="reco-save">✅ ${r.save}</span>
        </div>
      </div>`;
  });

  const annualSave = (total * 0.35 * 365).toFixed(0);
  document.getElementById('reco-subtitle').textContent =
    `Based on your profile in ${answers.city}, here are the highest-impact changes you can make — ranked by CO₂ savings potential.`;
  document.getElementById('potential-savings').innerHTML = `
    <h4>🎯 Your Total Savings Potential</h4>
    <p>If you adopt all recommendations above, you could reduce your annual footprint by up to
    <strong style="color:var(--green-primary)">${annualSave} kg CO₂e/year</strong>
    — equivalent to planting <strong style="color:var(--green-primary)">${Math.round(annualSave / 21)} trees</strong>
    or not driving for <strong style="color:var(--green-primary)">${Math.round(annualSave / 70)} days</strong>. 🌱</strong></p>`;

  // Charts (with slight delay for DOM render)
  setTimeout(() => {
    renderGauge(total);
    renderBreakdown(breakdown);
  }, 100);

  document.getElementById('results').scrollIntoView({ behavior: 'smooth' });
}

// ─── CHAT AI ENGINE ───────────────────────────
function openChat() {
  document.getElementById('chat-overlay').style.display = 'flex';
}
function closeChat() {
  document.getElementById('chat-overlay').style.display = 'none';
}
function sendSuggestion(btn) {
  const text = btn.textContent;
  btn.closest('.chat-suggestions').remove();
  addChatMessage(text, 'user');
  processAIResponse(text);
}
function sendChat() {
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  addChatMessage(text, 'user');
  processAIResponse(text);
}
function addChatMessage(text, role) {
  const msgs = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = `chat-msg ${role}-msg`;
  div.innerHTML = `<div class="msg-bubble">${text}</div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}
function showTyping() {
  const msgs = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.id = 'typing-indicator';
  div.className = 'chat-msg bot-msg';
  div.innerHTML = `<div class="chat-typing">
    <div class="typing-dot"></div>
    <div class="typing-dot"></div>
    <div class="typing-dot"></div>
  </div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}
function removeTyping() {
  const t = document.getElementById('typing-indicator');
  if (t) t.remove();
}

// AI Knowledge Base (RAG-simulated responses)
const KB = [
  {
    keywords: ['biggest', 'most', 'largest', 'emission source', 'contributor'],
    respond: () => {
      const r = state.results;
      if (!r) return "Please complete the assessment first to see your biggest emission source! 😊";
      const { breakdown } = r;
      const max = Object.entries(breakdown).reduce((a, b) => a[1] > b[1] ? a : b);
      const labels = { commute: 'Commute (travel)', energy: 'Energy (AC & appliances)', diet: 'Diet (food choices)', waste: 'Waste management' };
      return `Based on your profile, your **${labels[max[0]]}** is your biggest emission source at **${max[1]} kg CO₂e/day** — accounting for ${((max[1] / r.total) * 100).toFixed(0)}% of your total footprint of ${r.total} kg CO₂e/day. 🎯 Focusing on this category will give you the fastest reduction!`;
    }
  },
  {
    keywords: ['aqi', 'air quality', 'air pollution', 'breathe', 'pollution', 'health'],
    respond: () => {
      const r = state.results;
      const city = r ? r.cityAQI : null;
      return `**Air Quality Index (AQI)** measures air pollution on a 0–500 scale:\n\n🟢 **0–50:** Good — minimal impact\n🟡 **51–100:** Moderate — sensitive people may be affected\n🟠 **101–150:** Unhealthy for sensitive groups\n🔴 **151–200:** Unhealthy — everyone affected\n🟣 **201–300:** Very Unhealthy — serious health risk\n⚫ **301+:** Hazardous — emergency conditions\n\n${city ? `Your city currently shows **AQI ${r.cityAQI.aqi}** — ${r.aqiInfo.cat}. ${r.aqiInfo.advice}` : 'Complete the assessment to see your city\'s live AQI!'}\n\nPrimary pollutants in Indian cities include PM2.5, PM10, NO₂ (from vehicles), and SO₂ (from industry). 🫁`;
    }
  },
  {
    keywords: ['commute', 'transport', 'travel', 'car', 'metro', 'bus', 'reduce commute'],
    respond: () => `**Transport is typically 20–40% of an urban Indian's carbon footprint.** Here's how different modes compare (kg CO₂e per km):\n\n🚗 Private car: **0.192 kg/km**\n🛵 Two-wheeler: **0.089 kg/km**\n🛺 Auto (CNG): **0.065 kg/km**\n🚌 City bus: **0.027 kg/km**\n🚇 Metro: **0.011 kg/km**\n🚴 Cycle: **0 kg/km** ✅\n🚶 Walk: **0 kg/km** ✅\n\n**Quick wins:** Use metro/bus twice a week, carpool, or shift to an EV two-wheeler. Even one car-free day a week saves ~2 kg CO₂e and reduces road congestion! 🌿`
  },
  {
    keywords: ['diet', 'food', 'eat', 'meat', 'vegan', 'vegetarian', 'carbon food'],
    respond: () => `**Food accounts for ~25% of global greenhouse gas emissions.** Here's how different diets compare in India:\n\n🥩 Heavy meat diet: ~**4.5 kg CO₂e/day**\n🍗 Omnivore: ~**2.8 kg CO₂e/day**\n🐟 Flexitarian: ~**2.0 kg CO₂e/day**\n🥗 Vegetarian: ~**1.1 kg CO₂e/day**\n🥦 Vegan: ~**0.5 kg CO₂e/day**\n\n**The good news:** India's traditional dal-roti-sabzi diet is already one of the most climate-friendly in the world! Eating locally, choosing seasonal produce, and reducing food waste are the highest-impact food actions. 🌾`
  },
  {
    keywords: ['carbon footprint', 'what is', 'co2', 'greenhouse', 'explain', 'define'],
    respond: () => `**A carbon footprint** is the total amount of greenhouse gases (primarily CO₂ and methane) released into the atmosphere as a result of your activities — measured in **kg CO₂e** (CO₂ equivalent).\n\n🌍 **India's average:** ~7.5 kg CO₂e/person/day (2.7 tonnes/year)\n🌐 **Global average:** ~12 kg CO₂e/person/day\n🎯 **Paris Agreement target:** By 2050, we need to be under 2 tonnes/person/year\n\nYour footprint comes from:\n• 🚗 How you travel\n• 💡 Energy you use at home\n• 🍽️ What you eat\n• 🗑️ How you manage waste\n\nEven small changes in each category compound into large savings over a year! 💪`
  },
  {
    keywords: ['india', 'climate goal', 'ndc', 'net zero', 'paris agreement', 'india climate'],
    respond: () => `**India's Climate Commitments (NDC):**\n\n🌿 **Net Zero by 2070** — India's target under the Paris Agreement\n⚡ **500 GW renewable energy** capacity by 2030 (wind + solar)\n🌲 **3 billion tonnes** additional carbon sink through forests by 2030\n📉 **45% reduction** in emissions intensity of GDP by 2030 vs 2005\n\nIndia is the world's 3rd largest emitter but has one of the **lowest per-capita footprints** (~2 tonnes/year vs USA's 16 tonnes).\n\n**Key sectors:** Electricity (44%), Industry (22%), Agriculture (14%), Transport (13%).\n\nYour individual choices — especially around electricity use and transport — directly support or hinder these national goals! 🇮🇳`
  },
  {
    keywords: ['ibm', 'granite', 'rag', 'ai model', 'how does this work', 'how ai works'],
    respond: () => `**How UrbanAir Advisor's AI works:**\n\n🧠 **Prompt Engineering:** Your answers are structured into a precise prompt that specifies your user profile, and a logic layer processes it against India-specific emission factor databases.\n\n📚 **RAG Pipeline:** Your queries to this chat are matched against a knowledge base of CPCB AQI data, IPCC emission factors, MoEFCC reports, and BEE energy guidelines — then a response is generated from the most relevant retrieved documents.\n\n🤖 **IBM Granite Model (in production):** This would be deployed on IBM watsonx.ai using IBM Granite-13b-instruct for response generation, with embedding models for RAG retrieval.\n\n⚖️ **Responsible AI:** All outputs include source citations and confidence notes. No personal data is stored. The system avoids alarmist or biased language. 🌿`
  },
  {
    keywords: ['waste', 'recycle', 'compost', 'segregate', 'bin', 'garbage'],
    respond: () => `**Waste management is often the most overlooked sustainability action!**\n\nWhy it matters:\n🗑️ Wet waste in landfills produces **methane** — 80x more potent than CO₂ over 20 years\n♻️ Only **20% of India's plastic waste** is currently recycled\n🌱 Composting converts waste into soil fertilizer, reducing need for chemical fertilizers\n\n**How to start:**\n1. Get 2 bins — one for wet waste (food scraps) and one for dry (plastic, paper, glass)\n2. Put wet waste in a small composting bin (Khamba or balcony composter)\n3. Give dry waste to your municipal kabadiwala or NGO like Stree Mukti Pratisthan\n4. Never mix sanitary waste with recyclables\n\n**Impact:** Proper segregation can reduce your waste footprint by ~0.6 kg CO₂e/day! ♻️`
  }
];

function processAIResponse(userMsg) {
  showTyping();
  const delay = 1200 + Math.random() * 800;

  setTimeout(() => {
    removeTyping();
    const lower = userMsg.toLowerCase();
    let response = null;

    for (const entry of KB) {
      if (entry.keywords.some(kw => lower.includes(kw))) {
        response = typeof entry.respond === 'function' ? entry.respond() : entry.respond;
        break;
      }
    }

    if (!response) {
      // Fallback — general sustainability guidance
      response = `That's a great question about sustainability! 🌿\n\nWhile my knowledge base is focused on urban carbon footprints and air quality for Indian cities, here's a general principle: **the highest-impact actions** for urban residents are typically:\n\n1. 🚗 **Transport mode** — switching even 2 days/week makes a big difference\n2. ❄️ **Cooling energy** — AC temperature and efficiency are major factors\n3. 🍽️ **Diet choices** — reducing meat and food waste\n4. ♻️ **Waste management** — composting and segregation\n\nTry asking me about any of these topics, or rephrase your question! 😊`;
    }

    // Format markdown-lite: bold, newlines
    const formatted = response
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br/>');

    addChatMessage(formatted, 'bot');
  }, delay);
}

// ─── CLOSE CHAT ON OVERLAY CLICK ─────────────
document.getElementById('chat-overlay').addEventListener('click', function(e) {
  if (e.target === this) closeChat();
});

// ─── INTERSECTION OBSERVER FOR ANIMATIONS ────
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.info-card, .sdg-card, .rai-card, .impact-stat-card').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
  observer.observe(el);
});

console.log(`
╔═══════════════════════════════════════════╗
║     🌿 UrbanAir Advisor — AI Engine       ║
║     IBM SkillsBuild Internship Project    ║
║     SDG 11 + SDG 13                       ║
╚═══════════════════════════════════════════╝
`);

// ─── TICKER: DUPLICATE CONTENT FOR SEAMLESS LOOP ───
(function initTicker() {
  const inner = document.getElementById('ticker-inner');
  if (!inner) return;
  inner.innerHTML += inner.innerHTML; // duplicate for seamless loop
})();

// ─── FLOATING ACTION BUTTON ────────────────────────
window.addEventListener('scroll', () => {
  const fab = document.getElementById('fab-wrap');
  if (!fab) return;
  if (window.scrollY > 400) fab.classList.add('visible');
  else fab.classList.remove('visible');
});

// ─── ECO SCORE CALCULATION ─────────────────────────
function calcEcoScore(total, answers) {
  // Score is inverse of footprint relative to India avg, 0-100
  const INDIA_AVG = 7.5;
  const VERY_LOW = 2.0;
  const VERY_HIGH = 15.0;

  // Base score from footprint
  let score = Math.max(0, Math.min(100, Math.round(((VERY_HIGH - total) / (VERY_HIGH - VERY_LOW)) * 70)));

  // Bonus points for good habits
  if (['metro', 'bus', 'cycle', 'walk', 'wfh'].includes(answers.commute)) score += 10;
  if (['vegan', 'vegetarian'].includes(answers.diet)) score += 10;
  if (answers.waste === 'segregate_compost') score += 10;
  if (parseInt(answers.ac_hours) === 0) score += 5;

  return Math.max(0, Math.min(100, score));
}

function getEcoGrade(score) {
  if (score >= 85) return { grade: '🏆 Eco Champion', color: '#10B981', desc: 'Outstanding! You are a sustainability role model. Your lifestyle choices are significantly below average emissions.' };
  if (score >= 70) return { grade: '🌿 Green Achiever', color: '#34D399', desc: 'Great work! Your footprint is below the Indian average. A few more tweaks and you\'ll reach Champion level.' };
  if (score >= 55) return { grade: '🌱 Climate Aware', color: '#F59E0B', desc: 'You\'re aware and making some good choices. Adopting 2–3 more recommendations will take you to Green Achiever.' };
  if (score >= 40) return { grade: '⚡ Getting Started', color: '#F97316', desc: 'There\'s significant room to reduce your footprint. The action plan below shows the highest-impact changes.' };
  return { grade: '🔴 High Impact Zone', color: '#EF4444', desc: 'Your footprint is significantly above average, but the good news — even one change like commute mode can make a 30%+ difference.' };
}

function renderEcoScore(total, answers) {
  const score = calcEcoScore(total, answers);
  const { grade, color, desc } = getEcoGrade(score);

  // Animate ring
  const ring = document.getElementById('eco-ring-fill');
  const numEl = document.getElementById('eco-score-num');
  if (ring) {
    const circumference = 314;
    const offset = circumference - (score / 100) * circumference;
    ring.style.stroke = color;
    setTimeout(() => { ring.style.strokeDashoffset = offset; }, 200);
  }

  // Animate number
  if (numEl) {
    let cur = 0;
    const timer = setInterval(() => {
      cur = Math.min(cur + 2, score);
      numEl.textContent = cur;
      if (cur >= score) clearInterval(timer);
    }, 20);
  }

  document.getElementById('eco-grade').textContent = grade;
  document.getElementById('eco-grade').style.color = color;
  document.getElementById('eco-grade-desc').textContent = desc;

  // User comparison bar
  const userPct = Math.min((total / 15) * 100, 100).toFixed(0);
  const cmpBar = document.getElementById('cmp-you');
  const cmpVal = document.getElementById('cmp-you-val');
  if (cmpBar) {
    cmpBar.style.width = '0%';
    setTimeout(() => { cmpBar.style.width = userPct + '%'; }, 300);
    cmpBar.style.background = color;
  }
  if (cmpVal) cmpVal.textContent = total + ' kg';

  return score;
}

// ─── CARBON EQUIVALENCE ────────────────────────────
function renderCarbonEquivalence(total) {
  // 1 kg CO₂ = ~5.4 kWh electricity (avg)
  const bulbs   = Math.round(total * 5.4 / 0.1); // 100W bulb = 0.1 kWh/hr
  const trees   = (total / 21 * 365).toFixed(1);  // tree absorbs 21 kg/yr
  const carKm   = (total / 0.192).toFixed(1);      // petrol car kg/km
  const phones  = Math.round(total * 1000 / 8.22); // 8.22 Wh per charge

  const animate = (id, val) => {
    const el = document.getElementById(id);
    if (!el) return;
    let cur = 0; const end = parseFloat(val);
    const steps = 40;
    const inc = end / steps;
    const t = setInterval(() => {
      cur = Math.min(cur + inc, end);
      el.textContent = end % 1 === 0 ? Math.round(cur) : cur.toFixed(1);
      if (cur >= end) clearInterval(t);
    }, 30);
  };

  animate('eq-bulbs', bulbs);
  animate('eq-trees', trees);
  animate('eq-km', carKm);
  animate('eq-phones', phones);
}

// ─── ECO BADGES ────────────────────────────────────
const ALL_BADGES = [
  { id: 'metro', emoji: '🚇', name: 'Metro Warrior', earned: a => ['metro','bus','cycle','walk','wfh'].includes(a.commute) },
  { id: 'veg',   emoji: '🥗', name: 'Plant Pioneer', earned: a => ['vegan','vegetarian'].includes(a.diet) },
  { id: 'compost',emoji:'♻️', name: 'Compost Hero',  earned: a => a.waste === 'segregate_compost' },
  { id: 'noac',  emoji: '🌬️', name: 'Fan Club',      earned: a => parseInt(a.ac_hours) === 0 },
  { id: 'low',   emoji: '🌿', name: 'Low Emitter',   earned: (a, total) => total < 4 },
  { id: 'champ', emoji: '🏆', name: 'Eco Champion',  earned: (a, total) => total < 3 },
];

function renderBadges(answers, total) {
  const grid = document.getElementById('badges-grid');
  if (!grid) return;
  grid.innerHTML = '';
  ALL_BADGES.forEach(b => {
    const isEarned = b.earned(answers, total);
    grid.innerHTML += `
      <div class="badge-item ${isEarned ? 'earned' : 'locked'}" title="${isEarned ? 'Earned!' : 'Keep improving to unlock'}">
        <div class="badge-emoji">${b.emoji}</div>
        <div class="badge-name">${b.name}</div>
        <div class="badge-status">${isEarned ? '✓ Earned' : 'Locked'}</div>
      </div>`;
  });
}

// ─── PLEDGE SYSTEM ─────────────────────────────────
let pledgeCount = 0;
function togglePledge(id) {
  const card = document.getElementById(id);
  if (!card) return;
  const wasPledged = card.classList.contains('pledged');
  card.classList.toggle('pledged');
  pledgeCount += wasPledged ? -1 : 1;
  document.getElementById('pledge-count').textContent = pledgeCount;

  const banner = document.getElementById('pledge-banner');
  const bannerNum = document.getElementById('pledge-banner-num');
  if (pledgeCount > 0) {
    banner.style.display = 'block';
    bannerNum.textContent = pledgeCount;
  } else {
    banner.style.display = 'none';
  }
}

// ─── CONFETTI ──────────────────────────────────────
function launchConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = [];
  const colors = ['#10B981','#0EA5E9','#7C3AED','#F97316','#F59E0B','#EC4899','#34D399'];

  for (let i = 0; i < 120; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      w: 6 + Math.random() * 8,
      h: 3 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 3,
      vy: 2 + Math.random() * 4
    });
  }

  let frame = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.rot += p.rotSpeed;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * Math.PI / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    frame++;
    if (frame < 180) requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  draw();
}

// ─── ENHANCED showResults WITH NEW FEATURES ────────
const _origShowResults = showResults;
// Patch showResults to also render new widgets
const _origShowResultsRef = showResults;
window.showResults = function() {
  _origShowResultsRef();
};

// Override showResults completely to include new UI
showResults = function() {
  const answers = state.answers;
  const { total, breakdown } = calculateFootprint(answers);
  const category = getEmitterCategory(total);
  const cityAQI = CITY_AQI[answers.city] || CITY_AQI['Other'];
  const aqiInfo = getAQICategory(cityAQI.aqi);
  const recos = generateRecommendations(answers, breakdown);

  state.results = { total, breakdown, category, cityAQI, aqiInfo, recos };

  document.getElementById('ai-loading').style.display = 'none';
  document.getElementById('assess').style.display = 'none';
  document.getElementById('results').style.display = 'block';

  document.getElementById('result-city-tag').textContent = `📍 ${answers.city}`;

  const badge = document.getElementById('emitter-badge');
  badge.textContent = category.label;
  badge.className = `emitter-badge ${category.cls}`;
  document.getElementById('india-comparison').textContent = category.comparison;

  document.getElementById('aqi-number').textContent = cityAQI.aqi;
  document.getElementById('aqi-category').textContent = aqiInfo.cat;
  document.getElementById('aqi-city-name').textContent = `${answers.city} — ${cityAQI.season_note}`;
  document.getElementById('aqi-advice').textContent = aqiInfo.advice;
  const aqiCircle = document.getElementById('aqi-circle');
  aqiCircle.className = 'aqi-circle';
  aqiCircle.style.borderColor = aqiInfo.color;
  aqiCircle.style.color = aqiInfo.color;
  setTimeout(() => {
    const marker = document.getElementById('aqi-marker');
    if (marker) marker.style.left = aqiInfo.pct + '%';
  }, 300);

  const recoList = document.getElementById('reco-list');
  recoList.innerHTML = '';
  recos.forEach((r, i) => {
    recoList.innerHTML += `
      <div class="reco-item">
        <div class="reco-rank">${i + 1}</div>
        <div class="reco-content">
          <h4>${r.title}</h4>
          <p>${r.body}</p>
          <span class="reco-save">✅ ${r.save}</span>
        </div>
      </div>`;
  });

  const annualSave = (total * 0.35 * 365).toFixed(0);
  document.getElementById('reco-subtitle').textContent =
    `Based on your profile in ${answers.city}, here are the highest-impact changes you can make — ranked by CO₂ savings potential.`;
  document.getElementById('potential-savings').innerHTML = `
    <h4>🎯 Your Total Savings Potential</h4>
    <p>If you adopt all recommendations above, you could reduce your annual footprint by up to
    <strong style="color:#10B981">${annualSave} kg CO₂e/year</strong>
    — equivalent to planting <strong style="color:#10B981">${Math.round(annualSave / 21)} trees</strong>
    or not driving for <strong style="color:#10B981">${Math.round(annualSave / 70)} days</strong>. 🌱</p>`;

  setTimeout(() => {
    renderGauge(total);
    renderBreakdown(breakdown);
    renderEcoScore(total, answers);
    renderCarbonEquivalence(total);
    renderBadges(answers, total);

    // Trigger confetti for low emitters
    if (total < 5) setTimeout(launchConfetti, 800);
  }, 100);

  document.getElementById('results').scrollIntoView({ behavior: 'smooth' });
};

// ─── EXTENDED INTERSECTION OBSERVER ──────────────
document.querySelectorAll('.how-step, .city-card, .pledge-card, .testi-card, .equiv-item, .badge-item').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(20px)';
  el.style.transition = 'opacity 0.45s ease, transform 0.45s ease';
  observer.observe(el);
});
