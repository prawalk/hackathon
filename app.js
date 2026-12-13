/* ==========================================================================
   HarvestWindow — Zero-Dependency Vanilla JS Decision Engine
   Deterministic Lookup Tables, Nepali Cooperative Datasets & Chart.js Views
   ========================================================================== */

(function () {
  'use strict';

  // ==================== 1. DETERMINISTIC LOOKUP TABLES ====================

  const CROP_DRYING_TABLE = {
    'Paddy (Rice)': {
      label: 'Paddy (Rice)',
      targetMoisture: '14.0%',
      maxRainProb: 30,
      minTempC: 24,
      moldLossRate: 0.24,
      dryerCostPerTonNPR: 2400,
      pricePerTonNPR: 42000,
    },
    Wheat: {
      label: 'Wheat',
      targetMoisture: '12.5%',
      maxRainProb: 35,
      minTempC: 21,
      moldLossRate: 0.17,
      dryerCostPerTonNPR: 1900,
      pricePerTonNPR: 38000,
    },
    'Lentils (Pulses)': {
      label: 'Lentils (Pulses)',
      targetMoisture: '11.0%',
      maxRainProb: 25,
      minTempC: 25,
      moldLossRate: 0.28,
      dryerCostPerTonNPR: 2800,
      pricePerTonNPR: 115000,
    },
    Maize: {
      label: 'Maize',
      targetMoisture: '13.5%',
      maxRainProb: 30,
      minTempC: 23,
      moldLossRate: 0.22,
      dryerCostPerTonNPR: 2100,
      pricePerTonNPR: 34000,
    },
  };

  // Module 3: Spoilage % = Crop Base Hourly Rate * Temp Multiplier * Transit Hours
  const PERISHABLE_TABLE = {
    Tomatoes: {
      label: 'Tomatoes',
      yieldKg: 1800,
      baseHourlyRate: 1.15,
      localPriceNPR: 52,
      hubPriceNPR: 86,
      transportPerHrNPR: 1200,
      coldStoreFeeNPR: 3800,
      coldFactor: 0.34,
      localDefaultHrs: 1.5,
      hubDefaultHrs: 7.5,
    },
    'Leafy Greens': {
      label: 'Leafy Greens',
      yieldKg: 950,
      baseHourlyRate: 2.05,
      localPriceNPR: 74,
      hubPriceNPR: 96,
      transportPerHrNPR: 950,
      coldStoreFeeNPR: 3200,
      coldFactor: 0.42,
      localDefaultHrs: 1.0,
      hubDefaultHrs: 6.5,
    },
    Potatoes: {
      label: 'Potatoes',
      yieldKg: 3500,
      baseHourlyRate: 0.28,
      localPriceNPR: 38,
      hubPriceNPR: 56,
      transportPerHrNPR: 1500,
      coldStoreFeeNPR: 4500,
      coldFactor: 0.42,
      localDefaultHrs: 2.0,
      hubDefaultHrs: 9.0,
    },
    Pulses: {
      label: 'Pulses',
      yieldKg: 2200,
      baseHourlyRate: 0.34,
      localPriceNPR: 115,
      hubPriceNPR: 148,
      transportPerHrNPR: 1300,
      coldStoreFeeNPR: 3600,
      coldFactor: 0.40,
      localDefaultHrs: 2.0,
      hubDefaultHrs: 8.5,
    },
  };

  const TEMP_MULTIPLIER_BRACKETS = [
    { maxTemp: 18, mult: 0.65 },
    { maxTemp: 24, mult: 0.90 },
    { maxTemp: 30, mult: 1.18 },
    { maxTemp: 36, mult: 1.55 },
    { maxTemp: 45, mult: 1.95 },
  ];

  // 18 Nepali Village Plots for Module 1 Comparison Bar Chart
  const VILLAGE_PLOTS_18 = [
    { id: 'CH-01', name: 'Bharatpur-1', crop: 'Paddy (Rice)', tons: 8.4, fixedCutDay: 3 },
    { id: 'CH-02', name: 'Sauraha-2', crop: 'Paddy (Rice)', tons: 7.2, fixedCutDay: 2 },
    { id: 'CH-03', name: 'Meghauli-3', crop: 'Lentils (Pulses)', tons: 4.8, fixedCutDay: 3 },
    { id: 'CH-04', name: 'Ratnanagar-4', crop: 'Paddy (Rice)', tons: 9.1, fixedCutDay: 1 },
    { id: 'CH-05', name: 'Madi-5', crop: 'Maize', tons: 6.8, fixedCutDay: 3 },
    { id: 'CH-06', name: 'Parsa-6', crop: 'Wheat', tons: 7.5, fixedCutDay: 2 },
    { id: 'KV-07', name: 'Panchkhal-1', crop: 'Paddy (Rice)', tons: 6.4, fixedCutDay: 3 },
    { id: 'KV-08', name: 'Banepa-2', crop: 'Wheat', tons: 5.9, fixedCutDay: 1 },
    { id: 'KV-09', name: 'Mandan-3', crop: 'Maize', tons: 7.1, fixedCutDay: 3 },
    { id: 'KV-10', name: 'Dhulikhel-4', crop: 'Lentils (Pulses)', tons: 4.3, fixedCutDay: 2 },
    { id: 'KV-11', name: 'Panauti-5', crop: 'Wheat', tons: 6.7, fixedCutDay: 3 },
    { id: 'KV-12', name: 'Namobuddha-6', crop: 'Maize', tons: 5.5, fixedCutDay: 1 },
    { id: 'JH-13', name: 'Birtamode-1', crop: 'Paddy (Rice)', tons: 9.4, fixedCutDay: 3 },
    { id: 'JH-14', name: 'Damak-2', crop: 'Paddy (Rice)', tons: 8.8, fixedCutDay: 2 },
    { id: 'JH-15', name: 'Kankai-3', crop: 'Lentils (Pulses)', tons: 5.1, fixedCutDay: 3 },
    { id: 'JH-16', name: 'Gauradaha-4', crop: 'Paddy (Rice)', tons: 8.2, fixedCutDay: 1 },
    { id: 'JH-17', name: 'Bhadrapur-5', crop: 'Maize', tons: 7.3, fixedCutDay: 3 },
    { id: 'JH-18', name: 'Mechinagar-6', crop: 'Paddy (Rice)', tons: 7.9, fixedCutDay: 2 },
  ];

  // 12 Realistic Nepali Farm Plots for Module 2 Mill Queue Coordinator
  const MILL_PLOTS_12 = [
    { id: 'NP-01', farmer: 'Aarav Adhikari', village: 'Bharatpur Ward 4', crop: 'Paddy (Rice)', tons: 9.2, unscheduledDay: 1 },
    { id: 'NP-02', farmer: 'Binita Gurung', village: 'Sauraha East', crop: 'Paddy (Rice)', tons: 8.4, unscheduledDay: 1 },
    { id: 'NP-03', farmer: 'Chirag Thapa', village: 'Panchkhal Valley', crop: 'Maize', tons: 7.8, unscheduledDay: 2 },
    { id: 'NP-04', farmer: 'Deepa Shrestha', village: 'Meghauli Basin', crop: 'Lentils (Pulses)', tons: 6.6, unscheduledDay: 1 },
    { id: 'NP-05', farmer: 'Eshan Tamang', village: 'Ratnanagar North', crop: 'Paddy (Rice)', tons: 9.5, unscheduledDay: 2 },
    { id: 'NP-06', farmer: 'Fulmaya Magar', village: 'Madi Plains', crop: 'Wheat', tons: 7.4, unscheduledDay: 2 },
    { id: 'NP-07', farmer: 'Gopal Karki', village: 'Damak Ward 7', crop: 'Paddy (Rice)', tons: 8.9, unscheduledDay: 1 },
    { id: 'NP-08', farmer: 'Hima Rai', village: 'Birtamode South', crop: 'Paddy (Rice)', tons: 8.1, unscheduledDay: 3 },
    { id: 'NP-09', farmer: 'Ishwor Lama', village: 'Banepa Ridge', crop: 'Wheat', tons: 7.2, unscheduledDay: 2 },
    { id: 'NP-10', farmer: 'Janaki Poudel', village: 'Kankai Bank', crop: 'Paddy (Rice)', tons: 9.0, unscheduledDay: 3 },
    { id: 'NP-11', farmer: 'Kiran Basnet', village: 'Gauradaha Plot 3', crop: 'Maize', tons: 8.3, unscheduledDay: 1 },
    { id: 'NP-12', farmer: 'Laxmi Bhattarai', village: 'Panauti Terrace', crop: 'Lentils (Pulses)', tons: 6.8, unscheduledDay: 3 },
  ];

  // Global Demo Scenarios synchronizing all 3 modules
  const DEMO_SCENARIOS = {
    normal: {
      id: 'normal',
      description:
        'Balanced post-harvest drying window across Chitwan, Kavre & Jhapa clusters.',
      forecast: [
        { day: 'Day 1', tempC: 30, rainPct: 10 },
        { day: 'Day 2', tempC: 31, rainPct: 5 },
        { day: 'Day 3', tempC: 30, rainPct: 15 },
        { day: 'Day 4', tempC: 27, rainPct: 35 },
        { day: 'Day 5', tempC: 25, rainPct: 55 },
      ],
      millCapacity: 18,
      millSurgeFactor: 1.0,
      queueSpoilageRate: 0.10,
      router: {
        crop: 'Tomatoes',
        tempC: 26,
        localHrs: 1.5,
        hubHrs: 7.5,
      },
    },
    monsoon: {
      id: 'monsoon',
      description:
        'Incoming Bay of Bengal monsoon front eliminates natural 3-day sun drying and spikes humidity spoilage.',
      forecast: [
        { day: 'Day 1', tempC: 27, rainPct: 40 },
        { day: 'Day 2', tempC: 24, rainPct: 80 },
        { day: 'Day 3', tempC: 23, rainPct: 90 },
        { day: 'Day 4', tempC: 24, rainPct: 75 },
        { day: 'Day 5', tempC: 25, rainPct: 60 },
      ],
      millCapacity: 16,
      millSurgeFactor: 1.0,
      queueSpoilageRate: 0.16,
      router: {
        crop: 'Leafy Greens',
        tempC: 37,
        localHrs: 1.0,
        hubHrs: 18.0,
      },
    },
    bottleneck: {
      id: 'bottleneck',
      description:
        '48-hour humid mist delays harvesting until Day 3, triggering a peak bumper-crop rush on local mills.',
      forecast: [
        { day: 'Day 1', tempC: 23, rainPct: 45 },
        { day: 'Day 2', tempC: 25, rainPct: 35 },
        { day: 'Day 3', tempC: 30, rainPct: 10 },
        { day: 'Day 4', tempC: 31, rainPct: 5 },
        { day: 'Day 5', tempC: 30, rainPct: 10 },
      ],
      millCapacity: 12,
      millSurgeFactor: 1.0,
      queueSpoilageRate: 0.13,
      router: {
        crop: 'Tomatoes',
        tempC: 31,
        localHrs: 1.5,
        hubHrs: 7.0,
      },
    },
  };

  // ==================== 2. APPLICATION STATE ====================

  const state = {
    scenarioId: 'normal',
    activeTab: 'drying',
    dryingCrop: 'Paddy (Rice)',
    dryingYieldTons: 8.5,
    forecast: DEMO_SCENARIOS.normal.forecast.map((d) => ({ ...d })),
    millCapacity: DEMO_SCENARIOS.normal.millCapacity,
    millMode: 'scheduled', // 'unscheduled' | 'scheduled'
    routerCrop: DEMO_SCENARIOS.normal.router.crop,
    routerTempC: DEMO_SCENARIOS.normal.router.tempC,
    routerLocalHrs: DEMO_SCENARIOS.normal.router.localHrs,
    routerHubHrs: DEMO_SCENARIOS.normal.router.hubHrs,
  };

  let dryingChart = null;
  let millChart = null;
  let routerChart = null;

  // ==================== 3. DETERMINISTIC MODEL FUNCTIONS ====================

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  function formatNPR(amount) {
    return 'NPR ' + Math.round(amount).toLocaleString('en-US');
  }

  function isDryDayForCrop(dayObj, cropSpec) {
    return dayObj.rainPct <= cropSpec.maxRainProb && dayObj.tempC >= cropSpec.minTempC;
  }

  function evaluateThreeDryDays(cropName, yieldTons, forecast) {
    const spec = CROP_DRYING_TABLE[cropName] || CROP_DRYING_TABLE['Paddy (Rice)'];
    const dayFlags = forecast.map((d, idx) => ({
      ...d,
      dayNum: idx + 1,
      isDry: isDryDayForCrop(d, spec),
    }));

    // Check 3 consecutive dry day windows: [0..2], [1..3], [2..4]
    let firstDryStart = null;
    for (let i = 0; i <= dayFlags.length - 3; i++) {
      if (dayFlags[i].isDry && dayFlags[i + 1].isDry && dayFlags[i + 2].isDry) {
        firstDryStart = i + 1;
        break;
      }
    }

    let verdictType = 'red';
    let verdictBadge = 'HARVEST & DRY ARTIFICIALLY';
    let verdictExplain =
      'No 3 consecutive dry days in the 5-day forecast. Harvest promptly and route to mechanical dryer (NPR ' +
      spec.dryerCostPerTonNPR.toLocaleString('en-US') +
      '/MT) to avoid ' +
      Math.round(spec.moldLossRate * 100) +
      '% mold loss.';
    let windowTag = 'No 3-Day Dry Window';

    if (firstDryStart === 1) {
      verdictType = 'green';
      verdictBadge = 'HARVEST NOW';
      verdictExplain =
        'Days 1–3 provide 3 consecutive dry days (≤ ' +
        spec.maxRainProb +
        '% rain, ≥ ' +
        spec.minTempC +
        '°C). Ideal natural field drying to ' +
        spec.targetMoisture +
        ' moisture.';
      windowTag = 'Safe Window: Days 1–3';
    } else if (firstDryStart !== null) {
      const waitDays = firstDryStart - 1;
      verdictType = 'amber';
      verdictBadge = 'WAIT ' + waitDays + ' DAY' + (waitDays > 1 ? 'S' : '') + ' FOR DRY WINDOW';
      verdictExplain =
        'Early rain/cool conditions fail threshold. Delay cutting by ' +
        waitDays +
        ' day' +
        (waitDays > 1 ? 's' : '') +
        ' to capture the Days ' +
        firstDryStart +
        '–' +
        (firstDryStart + 2) +
        ' dry window.';
      windowTag = 'Safe Window: Days ' + firstDryStart + '–' + (firstDryStart + 2);
    }

    // Evaluate single field savings vs traditional Day 1 cut (or Day 3 if monsoon)
    const tradDay1Safe =
      dayFlags[0].isDry && dayFlags[1].isDry && dayFlags[2].isDry;
    const traditionalSpoiled = tradDay1Safe
      ? yieldTons * 0.015
      : yieldTons * spec.moldLossRate;
    const ruleSpoiled = firstDryStart !== null ? yieldTons * 0.015 : yieldTons * 0.025;
    const fieldSaved = round2(Math.max(0, traditionalSpoiled - ruleSpoiled));

    // Evaluate all 18 Nepali village plots for Chart.js Bar Chart + District KPI
    const plotComparisons = VILLAGE_PLOTS_18.map((plot) => {
      const pSpec = CROP_DRYING_TABLE[plot.crop] || spec;
      const pDays = forecast.map((d) => isDryDayForCrop(d, pSpec));

      // Traditional fixed harvest day check (3 days starting on fixedCutDay, capped to forecast length)
      const startIdx = plot.fixedCutDay - 1;
      const tradSafe =
        startIdx + 2 < pDays.length &&
        pDays[startIdx] &&
        pDays[startIdx + 1] &&
        pDays[startIdx + 2];

      const tradUsable = round2(
        tradSafe ? plot.tons * 0.985 : plot.tons * (1 - pSpec.moldLossRate)
      );

      // 3-Day Rule checks if ANY 3-day dry window exists; else mechanical drying saves 97.5%
      let anyRuleSafe = false;
      for (let i = 0; i <= pDays.length - 3; i++) {
        if (pDays[i] && pDays[i + 1] && pDays[i + 2]) {
          anyRuleSafe = true;
          break;
        }
      }
      const ruleUsable = round2(anyRuleSafe ? plot.tons * 0.985 : plot.tons * 0.975);

      return {
        ...plot,
        tradUsable,
        ruleUsable,
        savedTons: round2(Math.max(0, ruleUsable - tradUsable)),
      };
    });

    const villageSavedTotal = round1(
      plotComparisons.reduce((sum, p) => sum + p.savedTons, 0)
    );

    return {
      spec,
      dayFlags,
      firstDryStart,
      verdictType,
      verdictBadge,
      verdictExplain,
      windowTag,
      fieldSaved,
      plotComparisons,
      villageSavedTotal,
    };
  }

  function simulateQueue(dailyLoads, capacity, spoilageRate) {
    let queueCarryover = 0;
    let totalSpoiled = 0;
    let peakWaitHrs = 0;
    const days = [];

    for (let d = 1; d <= 14; d++) {
      const incoming = round2(dailyLoads[d] || 0);
      const available = round2(queueCarryover + incoming);
      const processed = round2(Math.min(available, capacity));
      const endQueue = round2(Math.max(0, available - processed));
      const waitHrs = capacity > 0 ? Math.round((endQueue / capacity) * 24) : 0;
      const spoiledToday = round2(endQueue * spoilageRate);

      totalSpoiled = round2(totalSpoiled + spoiledToday);
      queueCarryover = round2(Math.max(0, endQueue - spoiledToday));
      if (waitHrs > peakWaitHrs) peakWaitHrs = waitHrs;

      days.push({
        day: 'Day ' + d,
        dayNum: d,
        incoming,
        endQueue,
        capacity,
        waitHrs,
        spoiledToday,
      });
    }

    return {
      days,
      totalSpoiled: round1(totalSpoiled),
      peakWaitHrs,
    };
  }

  function evaluateMillCoordinator(capacity, mode, scenarioCfg) {
    const surge = scenarioCfg.millSurgeFactor || 1.0;
    const spoilRate = scenarioCfg.queueSpoilageRate || 0.1;

    const plots = MILL_PLOTS_12.map((p) => ({
      ...p,
      tons: round1(p.tons * surge),
    }));

    // 1. Unscheduled baseline (clustered Days 1-3)
    const unscheduledLoads = {};
    for (let d = 1; d <= 14; d++) unscheduledLoads[d] = 0;
    plots.forEach((p) => {
      unscheduledLoads[p.unscheduledDay] = round2(
        unscheduledLoads[p.unscheduledDay] + p.tons
      );
    });

    // 2. Staggered 14-day schedule (greedy balanced distribution keeping intake <= capacity)
    const scheduledLoads = {};
    for (let d = 1; d <= 14; d++) scheduledLoads[d] = 0;

    // Sort largest plots first for balanced packing across 14 days
    const sorted = [...plots].sort((a, b) => b.tons - a.tons);
    const assignedMap = {};

    sorted.forEach((plot) => {
      let bestDay = 1;
      let lowestLoad = Infinity;

      // Prefer the least-loaded day across the 14-day window to keep intake even and <= capacity
      for (let d = 1; d <= 14; d++) {
        if (scheduledLoads[d] + plot.tons <= capacity) {
          // Pick day with lowest current load among feasible days to spread evenly
          if (scheduledLoads[d] < lowestLoad) {
            lowestLoad = scheduledLoads[d];
            bestDay = d;
          }
        }
      }

      // Fallback if total volume exceeds 14 * capacity
      if (lowestLoad === Infinity) {
        for (let d = 1; d <= 14; d++) {
          if (scheduledLoads[d] < lowestLoad) {
            lowestLoad = scheduledLoads[d];
            bestDay = d;
          }
        }
      }

      scheduledLoads[bestDay] = round2(scheduledLoads[bestDay] + plot.tons);
      assignedMap[plot.id] = bestDay;
    });

    const unschedSim = simulateQueue(unscheduledLoads, capacity, spoilRate);
    const schedSim = simulateQueue(scheduledLoads, capacity, spoilRate);

    const activeSim = mode === 'unscheduled' ? unschedSim : schedSim;
    const totalVolume = round1(plots.reduce((sum, p) => sum + p.tons, 0));
    const preventedTons = round1(
      Math.max(0, unschedSim.totalSpoiled - schedSim.totalSpoiled)
    );

    const scheduleRows = plots.map((p) => {
      const assignedDay = assignedMap[p.id];
      const activeDay = mode === 'unscheduled' ? p.unscheduledDay : assignedDay;
      const dayLoad =
        mode === 'unscheduled'
          ? unscheduledLoads[p.unscheduledDay]
          : scheduledLoads[assignedDay];
      return {
        ...p,
        assignedDay,
        activeDay,
        overflows: dayLoad > capacity + 0.01,
      };
    });

    return {
      capacity,
      mode,
      totalVolume,
      unschedSim,
      schedSim,
      activeSim,
      preventedTons,
      scheduleRows,
    };
  }

  function getTempMultiplier(tempC) {
    for (let i = 0; i < TEMP_MULTIPLIER_BRACKETS.length; i++) {
      if (tempC <= TEMP_MULTIPLIER_BRACKETS[i].maxTemp) {
        return TEMP_MULTIPLIER_BRACKETS[i].mult;
      }
    }
    return 1.95;
  }

  function calcSpoilagePct(cropSpec, tempC, hours, useColdStore) {
    const tempMult = getTempMultiplier(tempC);
    const ambient = cropSpec.baseHourlyRate * tempMult * hours;

    if (!useColdStore || hours <= 1.5) {
      return round1(Math.min(98.0, Math.max(0, ambient)));
    }

    // First 1.5h happens during field sorting/loading; cold-chain slows decay thereafter
    const loadingLoss = cropSpec.baseHourlyRate * tempMult * 1.5;
    const cooledLoss =
      cropSpec.baseHourlyRate * tempMult * (hours - 1.5) * cropSpec.coldFactor;
    return round1(Math.min(98.0, Math.max(0, loadingLoss + cooledLoss)));
  }

  function evaluateSixHourRouter(cropKey, tempC, localHrs, hubHrs) {
    const spec = PERISHABLE_TABLE[cropKey] || PERISHABLE_TABLE.Tomatoes;
    const tempMult = getTempMultiplier(tempC);

    const localSpoilagePct = calcSpoilagePct(spec, tempC, localHrs, false);
    const localUsableKg = Math.round(spec.yieldKg * (1 - localSpoilagePct / 100));
    const localTransportNPR = Math.round(localHrs * spec.transportPerHrNPR);
    const localNetNPR = Math.round(
      localUsableKg * spec.localPriceNPR - localTransportNPR
    );

    const hubSpoilagePct = calcSpoilagePct(spec, tempC, hubHrs, true);
    const hubUsableKg = Math.round(spec.yieldKg * (1 - hubSpoilagePct / 100));
    const hubCostNPR = Math.round(
      hubHrs * spec.transportPerHrNPR + spec.coldStoreFeeNPR
    );
    const hubNetNPR = Math.round(hubUsableKg * spec.hubPriceNPR - hubCostNPR);

    const hubWins = hubNetNPR >= localNetNPR;
    const bestNetNPR = Math.max(localNetNPR, hubNetNPR);
    const worstNetNPR = Math.min(localNetNPR, hubNetNPR);
    const netDeltaNPR = bestNetNPR - worstNetNPR;
    const liftPct =
      worstNetNPR > 0 ? round1((netDeltaNPR / worstNetNPR) * 100) : 100.0;

    const spoilageAt6h = calcSpoilagePct(spec, tempC, 6, false);

    let actionHeadline = '';
    let actionExplain = '';
    let bannerType = 'green';

    if (hubWins) {
      bannerType = 'green';
      actionHeadline =
        spoilageAt6h >= 12
          ? 'HARVEST AT DAWN → ROUTE TO COLD STORE HUB'
          : 'HARVEST IN NEXT 48 HOURS → ROUTE TO COLD STORE HUB';
      actionExplain =
        'Cold Store / Regional Hub earns ' +
        formatNPR(netDeltaNPR) +
        ' (+' +
        liftPct +
        '%) more net profit than the local Haat market despite ' +
        hubHrs +
        'h transit.';
    } else {
      bannerType = 'amber';
      actionHeadline = 'SELL AT NEAREST MARKET IMMEDIATELY';
      actionExplain =
        'High ambient heat (' +
        tempC +
        '°C) & ' +
        hubHrs +
        'h long-haul distance favor local sale by ' +
        formatNPR(netDeltaNPR) +
        ' (+' +
        liftPct +
        '%).';
    }

    const curveHours = [0, 6, 12, 18, 24, 36, 48, 60, 72];
    const curvePoints = curveHours.map((hr) => ({
      label: hr + 'h',
      ambientPct: calcSpoilagePct(spec, tempC, hr, false),
      coldPct: calcSpoilagePct(spec, tempC, hr, true),
    }));

    return {
      spec,
      tempMult,
      local: {
        hrs: localHrs,
        spoilagePct: localSpoilagePct,
        usableKg: localUsableKg,
        costNPR: localTransportNPR,
        netNPR: localNetNPR,
      },
      hub: {
        hrs: hubHrs,
        spoilagePct: hubSpoilagePct,
        usableKg: hubUsableKg,
        costNPR: hubCostNPR,
        netNPR: hubNetNPR,
      },
      hubWins,
      bestNetNPR,
      netDeltaNPR,
      liftPct,
      bannerType,
      actionHeadline,
      actionExplain,
      curvePoints,
    };
  }

  // ==================== 4. CHART.JS RENDERERS ====================

  function renderDryingChart(plotComparisons) {
    const ctx = document.getElementById('dryingChart').getContext('2d');
    const labels = plotComparisons.map((p) => p.name);
    const tradData = plotComparisons.map((p) => p.tradUsable);
    const ruleData = plotComparisons.map((p) => p.ruleUsable);

    if (dryingChart) {
      dryingChart.data.labels = labels;
      dryingChart.data.datasets[0].data = tradData;
      dryingChart.data.datasets[1].data = ruleData;
      dryingChart.update();
      return;
    }

    dryingChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Traditional Fixed Date (Usable MT)',
            data: tradData,
            backgroundColor: '#d97706',
            borderRadius: 4,
          },
          {
            label: '3-Day Rule (Usable MT)',
            data: ruleData,
            backgroundColor: '#1b4332',
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { boxWidth: 12, font: { size: 12 } } },
        },
        scales: {
          x: {
            ticks: { maxRotation: 45, minRotation: 35, font: { size: 10 } },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Usable Dry Grain (MT)' },
          },
        },
      },
    });
  }

  function renderMillChart(millResult) {
    const ctx = document.getElementById('millChart').getContext('2d');
    const days = millResult.activeSim.days;
    const labels = days.map((d) => d.day);
    const intakeData = days.map((d) => d.incoming);
    const capacityLine = days.map(() => millResult.capacity);
    const barColors = days.map((d) =>
      d.incoming > millResult.capacity ? '#dc2626' : '#1b4332'
    );

    if (millChart) {
      millChart.data.labels = labels;
      millChart.data.datasets[0].data = intakeData;
      millChart.data.datasets[0].backgroundColor = barColors;
      millChart.data.datasets[1].data = capacityLine;
      millChart.data.datasets[1].label =
        'Mill Capacity Threshold (' + millResult.capacity + ' T/Day)';
      millChart.update();
      return;
    }

    millChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Daily Mill Intake (MT)',
            data: intakeData,
            backgroundColor: barColors,
            borderRadius: 5,
            order: 2,
          },
          {
            type: 'line',
            label: 'Mill Capacity Threshold (' + millResult.capacity + ' T/Day)',
            data: capacityLine,
            borderColor: '#dc2626',
            borderWidth: 2.5,
            borderDash: [6, 4],
            pointRadius: 0,
            fill: false,
            order: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { boxWidth: 12, font: { size: 12 } } },
        },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            suggestedMax: 55,
            title: { display: true, text: 'Metric Tons / Day' },
          },
        },
      },
    });
  }

  function renderRouterChart(routerResult) {
    const ctx = document.getElementById('routerChart').getContext('2d');
    const labels = routerResult.curvePoints.map((p) => p.label);
    const ambientData = routerResult.curvePoints.map((p) => p.ambientPct);
    const coldData = routerResult.curvePoints.map((p) => p.coldPct);

    if (routerChart) {
      routerChart.data.labels = labels;
      routerChart.data.datasets[0].data = ambientData;
      routerChart.data.datasets[1].data = coldData;
      routerChart.update();
      return;
    }

    routerChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Ambient Transit Spoilage (%)',
            data: ambientData,
            borderColor: '#dc2626',
            backgroundColor: 'rgba(220, 38, 38, 0.12)',
            borderWidth: 2.5,
            tension: 0.25,
            fill: true,
          },
          {
            label: 'Cold Store / Pre-Cooled Route (%)',
            data: coldData,
            borderColor: '#1b4332',
            backgroundColor: 'rgba(27, 67, 50, 0.12)',
            borderWidth: 2.5,
            tension: 0.25,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { boxWidth: 12, font: { size: 12 } } },
        },
        scales: {
          x: {
            title: { display: true, text: 'Hours Since Harvest' },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            max: 100,
            title: { display: true, text: 'Cumulative Spoilage (%)' },
          },
        },
      },
    });
  }

  // ==================== 5. DOM RENDERING & UPDATES ====================

  function renderForecastStrip(dayFlags) {
    const container = document.getElementById('forecastStrip');
    container.innerHTML = '';

    dayFlags.forEach((d, idx) => {
      const card = document.createElement('div');
      card.className = 'day-card ' + (d.isDry ? 'dry' : 'wet');
      card.innerHTML =
        '<div class="day-top">' +
          '<span class="day-name">' + d.day + '</span>' +
          '<span class="day-pill ' + (d.isDry ? 'dry' : 'wet') + '">' +
            (d.isDry ? 'DRY' : 'WET') +
          '</span>' +
        '</div>' +
        '<div class="day-stats">' +
          '<span>' + d.tempC + '°C</span>' +
          '<span>' + d.rainPct + '% rain</span>' +
        '</div>' +
        '<label class="day-slider-label">' +
          '<span>Adjust Rain</span>' +
          '<span>' + d.rainPct + '%</span>' +
        '</label>' +
        '<input type="range" class="day-slider" min="0" max="95" step="5" value="' +
          d.rainPct +
          '" data-day-index="' +
          idx +
          '" aria-label="Rain percentage for ' +
          d.day +
        '" />';
      container.appendChild(card);
    });

    container.querySelectorAll('.day-slider').forEach((slider) => {
      slider.addEventListener('input', (e) => {
        const index = Number(e.target.getAttribute('data-day-index'));
        state.forecast[index].rainPct = Number(e.target.value);
        updateAll();
      });
    });
  }

  function renderMillScheduleTable(rows) {
    const tbody = document.getElementById('millScheduleBody');
    tbody.innerHTML = '';

    rows.forEach((r) => {
      const tr = document.createElement('tr');
      const chipClass = r.overflows ? 'day-chip overflow' : 'day-chip assigned';
      tr.innerHTML =
        '<td><div class="farmer-name">' + r.farmer + '</div>' +
          '<div class="village-sub">' + r.village + '</div></td>' +
        '<td>' + r.crop.split(' ')[0] + '</td>' +
        '<td style="font-family:JetBrains Mono,monospace;font-weight:700">' + r.tons.toFixed(1) + '</td>' +
        '<td style="font-family:JetBrains Mono,monospace;color:#64748b">Day ' + r.unscheduledDay + '</td>' +
        '<td><span class="' + chipClass + '">Day ' + r.activeDay + '</span></td>';
      tbody.appendChild(tr);
    });
  }

  function updateAll() {
    const scenarioCfg = DEMO_SCENARIOS[state.scenarioId] || DEMO_SCENARIOS.normal;

    // 1. Run all 3 deterministic models
    const dryRes = evaluateThreeDryDays(
      state.dryingCrop,
      state.dryingYieldTons,
      state.forecast
    );
    const millRes = evaluateMillCoordinator(
      state.millCapacity,
      state.millMode,
      scenarioCfg
    );
    const routerRes = evaluateSixHourRouter(
      state.routerCrop,
      state.routerTempC,
      state.routerLocalHrs,
      state.routerHubHrs
    );

    // 2. Update Top Header KPI Banner
    document.getElementById('scenarioDescription').textContent = scenarioCfg.description;
    document.getElementById('kpiGrainSaved').innerHTML =
      dryRes.villageSavedTotal.toFixed(1) + ' <span class="unit">MT</span>';
    document.getElementById('kpiMillPrevented').innerHTML =
      millRes.preventedTons.toFixed(1) + ' <span class="unit">MT</span>';
    document.getElementById('kpiProfitLift').textContent = '+' + routerRes.liftPct.toFixed(1) + '%';
    document.getElementById('kpiProfitLiftSub').textContent =
      formatNPR(routerRes.netDeltaNPR) + ' net gain (' + routerRes.spec.label + ')';

    // 3. Update Module 1 DOM & Chart
    const verdictBox = document.getElementById('dryingVerdictBox');
    verdictBox.className = 'verdict-banner verdict-' + dryRes.verdictType;
    const badgeEl = document.getElementById('dryingVerdictBadge');
    badgeEl.className = 'status-badge badge-' + dryRes.verdictType;
    badgeEl.textContent = dryRes.verdictBadge;

    document.getElementById('dryingCropMeta').textContent =
      dryRes.spec.label + ' · Target ≤ ' + dryRes.spec.targetMoisture + ' Moisture';
    document.getElementById('dryingVerdictExplain').textContent = dryRes.verdictExplain;
    document.getElementById('dryingFieldSaved').textContent =
      '+' + dryRes.fieldSaved.toFixed(2) + ' MT';
    document.getElementById('dryingVillageSaved').textContent =
      '+' + dryRes.villageSavedTotal.toFixed(1) + ' MT';
    document.getElementById('dryingYieldVal').textContent =
      state.dryingYieldTons.toFixed(1) + ' MT';
    document.getElementById('lookupMaxRain').textContent = '≤ ' + dryRes.spec.maxRainProb + '%';
    document.getElementById('lookupMinTemp').textContent = '≥ ' + dryRes.spec.minTempC + '°C';
    document.getElementById('lookupMoldLoss').textContent =
      Math.round(dryRes.spec.moldLossRate * 100) + '%';
    document.getElementById('lookupDryCost').textContent =
      formatNPR(dryRes.spec.dryerCostPerTonNPR);
    document.getElementById('dryingWindowTag').textContent = dryRes.windowTag;

    renderForecastStrip(dryRes.dayFlags);
    renderDryingChart(dryRes.plotComparisons);

    // 4. Update Module 2 DOM & Chart
    document.getElementById('millCapacityVal').textContent =
      state.millCapacity + ' Tons/Day';
    document.getElementById('millTotalVolume').textContent =
      millRes.totalVolume.toFixed(1) + ' MT';
    document.getElementById('millPeakWait').textContent =
      millRes.activeSim.peakWaitHrs + ' hrs';
    document.getElementById('millActiveSpoiled').textContent =
      millRes.activeSim.totalSpoiled.toFixed(1) + ' MT';
    document.getElementById('millSavedDisplay').textContent =
      millRes.preventedTons.toFixed(1) + ' MT';

    document
      .getElementById('btnMillUnscheduled')
      .classList.toggle('active', state.millMode === 'unscheduled');
    document
      .getElementById('btnMillScheduled')
      .classList.toggle('active', state.millMode === 'scheduled');

    document.getElementById('millChartSubtitle').textContent =
      state.millMode === 'unscheduled'
        ? 'Without coordination, farmers flood Days 1–3, exceeding mill capacity and causing ' +
          millRes.unschedSim.totalSpoiled.toFixed(1) +
          ' MT queue spoilage.'
        : 'Staggered scheduling spreads 12 Nepali plots across 14 days to keep daily intake at or below ' +
          state.millCapacity +
          ' T/Day (' +
          millRes.schedSim.totalSpoiled.toFixed(1) +
          ' MT spoiled).';

    renderMillChart(millRes);
    renderMillScheduleTable(millRes.scheduleRows);

    // 5. Update Module 3 DOM & Chart
    const routerBanner = document.getElementById('routerActionBanner');
    routerBanner.className = 'verdict-banner verdict-' + routerRes.bannerType;
    const routerBadge = document.getElementById('routerActionBadge');
    routerBadge.className = 'status-badge badge-' + routerRes.bannerType;
    routerBadge.textContent = routerRes.actionHeadline;

    document.getElementById('routerActionExplain').textContent = routerRes.actionExplain;
    document.getElementById('routerBestProfit').textContent = formatNPR(routerRes.bestNetNPR);
    document.getElementById('routerNetAdvantage').textContent =
      '+' + routerRes.liftPct.toFixed(1) + '%';

    document.getElementById('routerTempVal').textContent = state.routerTempC + '°C';
    document.getElementById('routerLocalHrsVal').textContent =
      state.routerLocalHrs.toFixed(1) + ' hrs';
    document.getElementById('routerHubHrsVal').textContent =
      state.routerHubHrs.toFixed(1) + ' hrs';
    document.getElementById('routerBatchKg').textContent =
      routerRes.spec.yieldKg.toLocaleString('en-US') + ' kg';
    document.getElementById('routerTempMult').textContent =
      routerRes.tempMult.toFixed(2) + '×';
    document.getElementById('routerLocalPrice').textContent =
      'NPR ' + routerRes.spec.localPriceNPR + '/kg';
    document.getElementById('routerHubPrice').textContent =
      'NPR ' + routerRes.spec.hubPriceNPR + '/kg';

    document.getElementById('localTransitOut').textContent =
      routerRes.local.hrs.toFixed(1) + ' hrs';
    document.getElementById('localSpoilageOut').textContent =
      routerRes.local.spoilagePct.toFixed(1) + '%';
    document.getElementById('localUsableOut').textContent =
      routerRes.local.usableKg.toLocaleString('en-US') + ' kg';
    document.getElementById('localCostOut').textContent = formatNPR(routerRes.local.costNPR);
    document.getElementById('localNetOut').textContent = formatNPR(routerRes.local.netNPR);

    document.getElementById('hubTransitOut').textContent =
      routerRes.hub.hrs.toFixed(1) + ' hrs';
    document.getElementById('hubSpoilageOut').textContent =
      routerRes.hub.spoilagePct.toFixed(1) + '%';
    document.getElementById('hubUsableOut').textContent =
      routerRes.hub.usableKg.toLocaleString('en-US') + ' kg';
    document.getElementById('hubCostOut').textContent = formatNPR(routerRes.hub.costNPR);
    document.getElementById('hubNetOut').textContent = formatNPR(routerRes.hub.netNPR);

    const cardLocal = document.getElementById('cardLocalRoute');
    const cardHub = document.getElementById('cardHubRoute');
    const badgeLocal = document.getElementById('badgeLocalWinner');
    const badgeHub = document.getElementById('badgeHubWinner');

    if (routerRes.hubWins) {
      cardHub.className = 'card route-card winner-forest';
      cardLocal.className = 'card route-card';
      badgeHub.className = 'winner-pill';
      badgeLocal.className = 'winner-pill hidden';
    } else {
      cardLocal.className = 'card route-card winner-amber';
      cardHub.className = 'card route-card';
      badgeLocal.className = 'winner-pill amber';
      badgeHub.className = 'winner-pill hidden';
    }

    document.getElementById('routerCurveSubtitle').textContent =
      'Ambient transit deterioration vs. cold-chain protected curve for ' +
      routerRes.spec.label +
      ' at ' +
      state.routerTempC +
      '°C (' +
      routerRes.tempMult.toFixed(2) +
      '× temp multiplier).';

    renderRouterChart(routerRes);
  }

  function applyScenario(scenarioId) {
    const sc = DEMO_SCENARIOS[scenarioId] || DEMO_SCENARIOS.normal;
    state.scenarioId = sc.id;
    state.forecast = sc.forecast.map((d) => ({ ...d }));
    state.millCapacity = sc.millCapacity;
    state.routerCrop = sc.router.crop;
    state.routerTempC = sc.router.tempC;
    state.routerLocalHrs = sc.router.localHrs;
    state.routerHubHrs = sc.router.hubHrs;

    // Sync input elements with scenario defaults
    document.getElementById('millCapacitySlider').value = String(state.millCapacity);
    document.getElementById('routerCropSelect').value = state.routerCrop;
    document.getElementById('routerTempSlider').value = String(state.routerTempC);
    document.getElementById('routerLocalHrsSlider').value = String(state.routerLocalHrs);
    document.getElementById('routerHubHrsSlider').value = String(state.routerHubHrs);

    updateAll();
  }

  // ==================== 6. EVENT LISTENERS ====================

  function init() {
    // Scenario switcher
    document.getElementById('scenarioSelect').addEventListener('change', (e) => {
      applyScenario(e.target.value);
    });

    // Tab navigation
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-tab');
        state.activeTab = target;

        document.querySelectorAll('.tab-btn').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-tab') === target);
        });
        document.querySelectorAll('.tab-panel').forEach((panel) => {
          panel.classList.toggle('active', panel.id === 'tab-' + target);
        });

        // Resize active Chart.js instance after tab becomes visible
        if (target === 'drying' && dryingChart) dryingChart.resize();
        if (target === 'mill' && millChart) millChart.resize();
        if (target === 'router' && routerChart) routerChart.resize();
      });
    });

    // Module 1 controls
    document.getElementById('dryingCropSelect').addEventListener('change', (e) => {
      state.dryingCrop = e.target.value;
      updateAll();
    });

    document.getElementById('dryingYieldSlider').addEventListener('input', (e) => {
      state.dryingYieldTons = Number(e.target.value);
      updateAll();
    });

    // Module 2 controls
    document.getElementById('millCapacitySlider').addEventListener('input', (e) => {
      state.millCapacity = Number(e.target.value);
      updateAll();
    });

    document.getElementById('btnMillUnscheduled').addEventListener('click', () => {
      state.millMode = 'unscheduled';
      updateAll();
    });

    document.getElementById('btnMillScheduled').addEventListener('click', () => {
      state.millMode = 'scheduled';
      updateAll();
    });

    // Module 3 controls
    document.getElementById('routerCropSelect').addEventListener('change', (e) => {
      const nextCrop = e.target.value;
      const spec = PERISHABLE_TABLE[nextCrop];
      state.routerCrop = nextCrop;
      state.routerLocalHrs = spec.localDefaultHrs;
      state.routerHubHrs = spec.hubDefaultHrs;
      document.getElementById('routerLocalHrsSlider').value = String(spec.localDefaultHrs);
      document.getElementById('routerHubHrsSlider').value = String(spec.hubDefaultHrs);
      updateAll();
    });

    document.getElementById('routerTempSlider').addEventListener('input', (e) => {
      state.routerTempC = Number(e.target.value);
      updateAll();
    });

    document.getElementById('routerLocalHrsSlider').addEventListener('input', (e) => {
      state.routerLocalHrs = Number(e.target.value);
      updateAll();
    });

    document.getElementById('routerHubHrsSlider').addEventListener('input', (e) => {
      state.routerHubHrs = Number(e.target.value);
      updateAll();
    });

    // Initial render
    applyScenario('normal');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
