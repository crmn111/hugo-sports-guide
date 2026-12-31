(() => {
  const STORAGE_CALC = "hugo-tracker-calc";
  const STORAGE_LOG = "hugo-tracker-log";

  const $ = (id) => document.getElementById(id);
  const form = $("calc-form");
  const logForm = $("log-form");
  if (!form || !logForm) return;

  const fields = [
    "age",
    "sex",
    "height",
    "weight",
    "goalWeight",
    "activity",
    "steps",
    "watchCals",
    "pace",
  ];

  const results = {
    bmi: $("out-bmi"),
    bmiNote: $("out-bmi-note"),
    bmr: $("out-bmr"),
    tdee: $("out-tdee"),
    target: $("out-target"),
    targetNote: $("out-target-note"),
    stepCals: $("out-step-cals"),
    protein: $("out-protein"),
    water: $("out-water"),
    weeks: $("out-weeks"),
    burn: $("out-burn"),
  };

  const logBody = $("log-body");
  const logSummary = $("log-summary");
  const weightChart = $("weight-chart");
  const stepsChart = $("steps-chart");

  const num = (el) => {
    const v = parseFloat(el.value);
    return Number.isFinite(v) ? v : null;
  };

  const loadCalc = () => {
    try {
      const raw = localStorage.getItem(STORAGE_CALC);
      if (!raw) return;
      const data = JSON.parse(raw);
      fields.forEach((key) => {
        const el = $(key);
        if (el && data[key] != null && data[key] !== "") el.value = data[key];
      });
    } catch (_) {
      /* ignore corrupt storage */
    }
  };

  const saveCalc = () => {
    const data = {};
    fields.forEach((key) => {
      data[key] = $(key).value;
    });
    localStorage.setItem(STORAGE_CALC, JSON.stringify(data));
  };

  const loadLog = () => {
    try {
      const raw = localStorage.getItem(STORAGE_LOG);
      if (!raw) return [];
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : [];
    } catch (_) {
      return [];
    }
  };

  const saveLog = (rows) => {
    localStorage.setItem(STORAGE_LOG, JSON.stringify(rows));
  };

  const bmiCategory = (bmi) => {
    if (bmi < 18.5) return "underweight";
    if (bmi < 25) return "healthy weight";
    if (bmi < 30) return "overweight";
    return "obesity";
  };

  const formatDate = (d) =>
    d.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const setText = (el, text) => {
    if (el) el.textContent = text;
  };

  let showErrors = false;

  const fieldInvalid = (key, value, el) => {
    if (key === "age") return value == null || value < 14 || value > 100;
    if (key === "sex") return !value;
    if (key === "height") return value == null || value < 120 || value > 250;
    if (key === "weight" || key === "goalWeight") return value == null || value < 30 || value > 300;
    if (key === "activity") return value == null;
    if (key === "steps") return value == null || value < 0 || value > 100000;
    if (key === "watchCals") {
      if (el.value === "") return false;
      return value == null || value < 0 || value > 10000;
    }
    if (key === "pace") return value == null || ![0.25, 0.5, 0.75].includes(value);
    return false;
  };

  const validate = () => {
    const age = num($("age"));
    const height = num($("height"));
    const weight = num($("weight"));
    const goalWeight = num($("goalWeight"));
    const steps = num($("steps"));
    const watchCals = num($("watchCals"));
    const sex = $("sex").value;
    const activity = num($("activity"));
    const pace = num($("pace"));
    const values = { age, sex, height, weight, goalWeight, activity, steps, watchCals, pace };
    const errors = [];

    fields.forEach((key) => {
      const el = $(key);
      const invalid = fieldInvalid(key, values[key], el);
      if (invalid) errors.push(key);
      const mark = showErrors && invalid;
      el.classList.toggle("is-invalid", mark);
      if (mark) el.setAttribute("aria-invalid", "true");
      else el.removeAttribute("aria-invalid");
    });

    return errors.length === 0
      ? { age, sex, height, weight, goalWeight, activity, steps, watchCals, pace }
      : null;
  };

  const calculate = () => {
    const data = validate();
    const empty = "—";
    if (!data) {
      Object.values(results).forEach((el) => {
        if (el && el.tagName !== "UL") setText(el, empty);
      });
      if (results.burn) results.burn.innerHTML = "";
      setText(results.bmiNote, "Enter your details to see results.");
      setText(results.targetNote, "");
      setText($("out-weeks-note"), "Includes your steps (or Watch calories) as extra burn on top of the eating target.");
      setText($("out-watch-note"), "");
      return;
    }

    saveCalc();

    const heightM = data.height / 100;
    const bmi = data.weight / (heightM * heightM);
    const healthyMin = 18.5 * heightM * heightM;
    const healthyMax = 24.9 * heightM * heightM;
    setText(results.bmi, `${bmi.toFixed(1)} (${bmiCategory(bmi)})`);
    setText(
      results.bmiNote,
      `A healthy weight range for this height is about ${healthyMin.toFixed(0)}–${healthyMax.toFixed(0)} kg (BMI 18.5–24.9).`
    );

    const bmr =
      data.sex === "male"
        ? 10 * data.weight + 6.25 * data.height - 5 * data.age + 5
        : 10 * data.weight + 6.25 * data.height - 5 * data.age - 161;
    setText(results.bmr, `${Math.round(bmr)} kcal`);
    $("out-bmr-note").textContent =
      "Basal metabolic rate — rough calories at complete rest (Mifflin–St Jeor).";

    const baseBurn = bmr * data.activity;
    setText(results.tdee, `${Math.round(baseBurn)} kcal`);
    $("out-tdee-note").textContent =
      "Base burn = BMR × activity factor (not counting walking or steps).";

    const paceDeficit = (data.pace * 7700) / 7;
    const plannedTarget = baseBurn - paceDeficit;
    const floor = Math.max(bmr, data.sex === "male" ? 1500 : 1200);
    let eatTarget = plannedTarget;
    let clamped = false;
    if (eatTarget < floor) {
      eatTarget = floor;
      clamped = true;
    }
    setText(results.target, `${Math.round(eatTarget)} kcal`);
    setText(
      results.targetNote,
      clamped
        ? `What to eat: raised to a safer floor of ${Math.round(floor)} kcal (not below BMR or ${data.sex === "male" ? "1,500" : "1,200"}). This target does not change with steps — steps are an extra deficit. Check with a doctor before big calorie cuts.`
        : `What to eat: base burn minus about ${Math.round(paceDeficit)} kcal for ${data.pace} kg/week. This target does not change with steps — steps are an extra deficit.`
    );

    const stepCals = data.steps * data.weight * 0.0005;
    const useWatch = data.watchCals != null;
    const extraBurn = useWatch ? data.watchCals : stepCals;
    const totalBurn = baseBurn + extraBurn;

    if (useWatch) {
      setText(results.stepCals, `≈ ${Math.round(extraBurn)} kcal`);
      $("out-step-cals-note").textContent =
        `Using Apple Watch active calories instead of the step estimate (${Math.round(stepCals)} kcal from steps). Total daily burn ≈ ${Math.round(totalBurn)} kcal (base + Watch).`;
      $("out-watch-note").textContent =
        `Apple Watch active calories replace the step estimate for extra burn. Watch numbers are estimates — useful for trends, not exact counting.`;
    } else {
      setText(results.stepCals, `≈ ${Math.round(extraBurn)} kcal`);
      $("out-step-cals-note").textContent =
        `Step estimate: steps × weight (kg) × 0.0005. Total daily burn ≈ ${Math.round(totalBurn)} kcal (base + steps).`;
      $("out-watch-note").textContent = "";
    }

    const proteinLow = data.goalWeight * 1.6;
    const proteinHigh = data.goalWeight * 2.0;
    setText(results.protein, `${Math.round(proteinLow)}–${Math.round(proteinHigh)} g`);
    $("out-protein-note").textContent =
      "About 1.6 g per kg of goal weight (range 1.6–2.0 g/kg).";

    const waterMl = data.weight * 35;
    setText(results.water, `≈ ${Math.round(waterMl / 100) / 10} L (${Math.round(waterMl)} ml)`);
    $("out-water-note").textContent = "About 35 ml per kg of current weight.";

    // Planned pace deficit + extra burn = real daily deficit vs planned eating target
    const realDeficit = paceDeficit + extraBurn;
    const dietOnlyDeficit = baseBurn - eatTarget;
    const delta = data.weight - data.goalWeight;

    if (Math.abs(delta) < 0.05) {
      setText(results.weeks, "Already at goal weight");
      $("out-weeks-note").textContent = "Keep the habits that got you here.";
    } else if (delta < 0) {
      const gainKg = Math.abs(delta);
      const weeksPaceOnly = gainKg / data.pace;
      const end = new Date();
      end.setDate(end.getDate() + Math.round(weeksPaceOnly * 7));
      setText(
        results.weeks,
        `About ${weeksPaceOnly.toFixed(1)} weeks (gain) · around ${formatDate(end)}`
      );
      $("out-weeks-note").textContent =
        `Pace only (eating surplus). Extra burn from steps makes gaining slower — adjust food upward with a professional if needed.`;
    } else if (realDeficit <= 0) {
      setText(results.weeks, "Need more deficit");
      $("out-weeks-note").textContent =
        "Extra burn and the eating target are not creating a deficit yet. Lower intake (safely) or add steps.";
    } else {
      const weeksWithExtra = (delta * 7700) / (realDeficit * 7);
      const weeksPaceOnly = delta / data.pace;
      const weeksSaved = weeksPaceOnly - weeksWithExtra;
      const lossPerWeek = (realDeficit * 7) / 7700;
      const end = new Date();
      end.setDate(end.getDate() + Math.round(weeksWithExtra * 7));
      setText(
        results.weeks,
        `About ${weeksWithExtra.toFixed(1)} weeks · around ${formatDate(end)}`
      );
      const clampNote = clamped
        ? ` Eating target was raised to ${Math.round(eatTarget)} kcal for safety (diet-only deficit about ${Math.round(dietOnlyDeficit)} kcal/day); the timeline still uses the planned ${data.pace} kg/week pace plus your extra burn.`
        : "";
      $("out-weeks-note").textContent =
        `Without steps: about ${weeksPaceOnly.toFixed(1)} weeks (pace only). Your ${useWatch ? "Watch calories" : "steps"} save about ${weeksSaved.toFixed(1)} weeks. Expected loss with ${useWatch ? "Watch" : "steps"}: about ${lossPerWeek.toFixed(2)} kg per week (real deficit ≈ ${Math.round(realDeficit)} kcal/day).${clampNote}`;
    }

    const walk = 4.3 * data.weight * 0.5;
    const strength = 5.0 * data.weight * 0.75;
    const swim = 6.0 * data.weight * 0.5;
    const extraSteps = 2000 * data.weight * 0.0005;
    const monthKg = (extraSteps * 30) / 7700;
    const withExtraStepsDeficit = paceDeficit + extraBurn + extraSteps;
    const weeksNow = realDeficit > 0 && delta > 0 ? (delta * 7700) / (realDeficit * 7) : null;
    const weeksPlus2k =
      withExtraStepsDeficit > 0 && delta > 0
        ? (delta * 7700) / (withExtraStepsDeficit * 7)
        : null;

    results.burn.innerHTML = `
      <li><strong>+2,000 steps:</strong> about ${Math.round(extraSteps)} kcal extra burn a day</li>
      <li><strong>30-minute brisk walk:</strong> about ${Math.round(walk)} kcal</li>
      <li><strong>45-minute strength session:</strong> about ${Math.round(strength)} kcal</li>
      <li><strong>30-minute moderate swim:</strong> about ${Math.round(swim)} kcal</li>
      <li>2,000 extra steps a day is about <strong>${monthKg.toFixed(2)} kg</strong> in a month (estimate).${
        weeksNow != null && weeksPlus2k != null
          ? ` That would shorten the goal timeline from about ${weeksNow.toFixed(1)} to ${weeksPlus2k.toFixed(1)} weeks.`
          : ""
      }</li>
    `;
  };

  const svgLine = (points, width, height, color) => {
    if (!points.length) {
      return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="No weight data yet" class="chart-svg"><text x="12" y="${height / 2}" fill="#6b7280" font-size="14">Add weekly entries to see a weight chart.</text></svg>`;
    }
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const pad = 28;
    const spanY = Math.max(maxY - minY, 1);
    const coords = points.map((p, i) => {
      const x = pad + (i / Math.max(points.length - 1, 1)) * (width - pad * 2);
      const y = height - pad - ((p.y - minY) / spanY) * (height - pad * 2);
      return { x, y, label: p.label, value: p.y };
    });
    const path = coords
      .map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(" ");
    const dots = coords
      .map(
        (c) =>
          `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4" fill="${color}"><title>${c.label}: ${c.value} kg</title></circle>`
      )
      .join("");
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Weight over time" class="chart-svg">
      <line x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}" stroke="#e5e7eb"/>
      <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${height - pad}" stroke="#e5e7eb"/>
      <path d="${path}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>
      ${dots}
      <text x="${pad}" y="${pad - 8}" fill="#6b7280" font-size="12">${maxY.toFixed(1)} kg</text>
      <text x="${pad}" y="${height - 8}" fill="#6b7280" font-size="12">${minY.toFixed(1)} kg</text>
    </svg>`;
  };

  const svgBars = (points, width, height, color) => {
    if (!points.length) {
      return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="No steps data yet" class="chart-svg"><text x="12" y="${height / 2}" fill="#6b7280" font-size="14">Add weekly entries to see a steps chart.</text></svg>`;
    }
    const max = Math.max(...points.map((p) => p.y), 1);
    const pad = 28;
    const barW = (width - pad * 2) / points.length;
    const bars = points
      .map((p, i) => {
        const h = (p.y / max) * (height - pad * 2);
        const x = pad + i * barW + barW * 0.15;
        const y = height - pad - h;
        const w = barW * 0.7;
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${color}" rx="4"><title>${p.label}: ${p.y} steps</title></rect>`;
      })
      .join("");
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Average steps by week" class="chart-svg">
      <line x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}" stroke="#e5e7eb"/>
      ${bars}
      <text x="${pad}" y="${pad - 8}" fill="#6b7280" font-size="12">${max} steps</text>
    </svg>`;
  };

  const renderLog = () => {
    const rows = loadLog().slice().sort((a, b) => a.date.localeCompare(b.date));
    logBody.innerHTML = "";

    if (!rows.length) {
      logBody.innerHTML =
        '<tr><td colspan="6" data-label="Status">No entries yet. Add your first weekly check-in above.</td></tr>';
      setText(logSummary, "");
      weightChart.innerHTML = svgLine([], 560, 200, "#4f46e5");
      stepsChart.innerHTML = svgBars([], 560, 200, "#0d9488");
      return;
    }

    rows.forEach((row) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <th scope="row">${row.date}</th>
        <td data-label="Morning weight">${row.weight} kg</td>
        <td data-label="Average steps">${Number(row.steps).toLocaleString("en-GB")}</td>
        <td data-label="Gym sessions">${row.gym}</td>
        <td data-label="Average wake-up">${row.wake || "—"}</td>
        <td data-label="Actions"><button type="button" class="btn btn-ghost-dark btn-small" data-delete="${row.id}">Delete</button></td>
      `;
      logBody.appendChild(tr);
    });

    const first = rows[0];
    const last = rows[rows.length - 1];
    const change = last.weight - first.weight;
    const sign = change > 0 ? "+" : "";
    setText(
      logSummary,
      `Change since first entry (${first.date}): ${sign}${change.toFixed(1)} kg. Latest weight: ${last.weight} kg.`
    );

    const weightPoints = rows.map((r) => ({
      x: r.date,
      y: Number(r.weight),
      label: r.date,
    }));
    const stepPoints = rows.map((r) => ({
      x: r.date,
      y: Number(r.steps),
      label: r.date,
    }));
    weightChart.innerHTML = svgLine(weightPoints, 560, 200, "#4f46e5");
    stepsChart.innerHTML = svgBars(stepPoints, 560, 200, "#0d9488");
  };

  form.addEventListener("input", () => {
    showErrors = true;
    calculate();
  });
  form.addEventListener("change", () => {
    showErrors = true;
    calculate();
  });
  form.addEventListener("focusout", (event) => {
    if (event.target.matches("input, select")) {
      showErrors = true;
      calculate();
    }
  });

  $("clear-data").addEventListener("click", () => {
    if (!window.confirm("Clear calculator inputs and weekly log saved on this device?")) return;
    localStorage.removeItem(STORAGE_CALC);
    localStorage.removeItem(STORAGE_LOG);
    form.reset();
    $("activity").value = "1.2";
    $("pace").value = "0.5";
    logForm.reset();
    showErrors = false;
    calculate();
    renderLog();
  });

  logForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const date = $("log-date").value;
    const weight = num($("log-weight"));
    const steps = num($("log-steps"));
    const gym = num($("log-gym"));
    const wake = $("log-wake").value;

    let ok = true;
    [
      ["log-date", !!date],
      ["log-weight", weight != null && weight >= 30 && weight <= 300],
      ["log-steps", steps != null && steps >= 0 && steps <= 100000],
      ["log-gym", gym != null && gym >= 0 && gym <= 14],
    ].forEach(([id, valid]) => {
      const el = $(id);
      el.classList.toggle("is-invalid", !valid);
      if (!valid) ok = false;
    });
    if (!ok) return;

    const rows = loadLog();
    rows.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date,
      weight,
      steps,
      gym,
      wake,
    });
    saveLog(rows);
    logForm.reset();
    renderLog();
  });

  logBody.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-delete]");
    if (!btn) return;
    const id = btn.getAttribute("data-delete");
    const rows = loadLog().filter((r) => r.id !== id);
    saveLog(rows);
    renderLog();
  });

  $("export-csv").addEventListener("click", () => {
    const rows = loadLog().slice().sort((a, b) => a.date.localeCompare(b.date));
    const header = "date,morning_weight_kg,average_steps,gym_sessions,average_wake_up\n";
    const body = rows
      .map((r) => `${r.date},${r.weight},${r.steps},${r.gym},${r.wake || ""}`)
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hugo-weekly-log.csv";
    a.click();
    URL.revokeObjectURL(url);
  });

  loadCalc();
  if (!$("pace").value) $("pace").value = "0.5";
  if (!$("activity").value) $("activity").value = "1.2";
  calculate();
  renderLog();
})();
