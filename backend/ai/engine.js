// AI Engine for Diabetes Management
// Uses simple algorithms: moving average, trend detection, anomaly detection

const NORMAL_LOW = 70;
const NORMAL_HIGH = 140;
const HYPO_THRESHOLD = 54;
const HYPER_THRESHOLD = 250;
const TARGET = 100;

function predictGlucose(readings) {
  if (!readings || readings.length === 0) return { predicted: TARGET, trend: 'stable', confidence: 0 };

  const values = readings.map(r => parseFloat(r.value));

  // Simple moving average (last 5 readings)
  const window = values.slice(-5);
  const avg = window.reduce((a, b) => a + b, 0) / window.length;

  // Calculate trend (slope of last readings)
  let trend = 'stable';
  let slope = 0;
  if (values.length >= 3) {
    const recent = values.slice(-3);
    slope = (recent[recent.length - 1] - recent[0]) / recent.length;
    if (slope > 3) trend = 'rising';
    else if (slope < -3) trend = 'falling';
  }

  // Predicted value (next reading estimate)
  const predicted = Math.round((avg + slope * 2) * 10) / 10;

  // Confidence based on data count
  const confidence = Math.min(values.length / 10, 1) * 100;

  return {
    predicted: Math.max(30, Math.min(400, predicted)),
    trend,
    slope: Math.round(slope * 10) / 10,
    movingAverage: Math.round(avg * 10) / 10,
    confidence: Math.round(confidence),
    dataPoints: values.length
  };
}

function detectAnomalies(readings) {
  if (!readings || readings.length === 0) return [];

  const anomalies = [];
  const values = readings.map(r => ({ value: parseFloat(r.value), time: r.recorded_at, id: r.id }));

  // Calculate mean and std deviation
  const mean = values.reduce((a, b) => a + b.value, 0) / values.length;
  const stdDev = Math.sqrt(values.reduce((a, b) => a + Math.pow(b.value - mean, 2), 0) / values.length);

  for (const reading of values) {
    const reasons = [];

    if (reading.value <= HYPO_THRESHOLD) {
      reasons.push('Severe hypoglycemia');
    } else if (reading.value < NORMAL_LOW) {
      reasons.push('Hypoglycemia');
    }

    if (reading.value >= HYPER_THRESHOLD) {
      reasons.push('Severe hyperglycemia');
    } else if (reading.value > NORMAL_HIGH) {
      reasons.push('Hyperglycemia');
    }

    // Statistical anomaly (beyond 2 std deviations)
    if (stdDev > 0 && Math.abs(reading.value - mean) > 2 * stdDev) {
      reasons.push('Statistical outlier');
    }

    if (reasons.length > 0) {
      anomalies.push({
        readingId: reading.id,
        value: reading.value,
        time: reading.time,
        reasons,
        severity: reading.value <= HYPO_THRESHOLD || reading.value >= HYPER_THRESHOLD ? 'critical' : 'warning'
      });
    }
  }

  return anomalies;
}

function suggestMeals(currentGlucose) {
  const glucose = parseFloat(currentGlucose);

  if (glucose < NORMAL_LOW) {
    return {
      status: 'low',
      message: 'Your glucose is low. Eat fast-acting carbs immediately.',
      meals: [
        { name: 'Orange juice (1 cup)', carbs: 26, gi: 'high', reason: 'Fast sugar boost' },
        { name: 'Glucose tablets (3-4)', carbs: 16, gi: 'high', reason: 'Immediate glucose' },
        { name: 'Banana with peanut butter', carbs: 30, gi: 'medium', reason: 'Quick energy + sustained release' },
        { name: 'Honey (1 tbsp) on toast', carbs: 30, gi: 'high', reason: 'Rapid absorption' }
      ]
    };
  }

  if (glucose > NORMAL_HIGH && glucose <= 200) {
    return {
      status: 'slightly_high',
      message: 'Your glucose is slightly elevated. Choose low-GI foods.',
      meals: [
        { name: 'Grilled chicken salad', carbs: 10, gi: 'low', reason: 'High protein, low carb' },
        { name: 'Steamed broccoli with salmon', carbs: 8, gi: 'low', reason: 'Omega-3 + fiber' },
        { name: 'Greek yogurt with nuts', carbs: 15, gi: 'low', reason: 'Protein-rich, low sugar' },
        { name: 'Lentil soup', carbs: 20, gi: 'low', reason: 'Slow-digesting carbs' }
      ]
    };
  }

  if (glucose > 200) {
    return {
      status: 'high',
      message: 'Your glucose is high. Avoid carbs and consult your doctor.',
      meals: [
        { name: 'Grilled fish with spinach', carbs: 3, gi: 'very low', reason: 'Almost zero carb' },
        { name: 'Egg whites with avocado', carbs: 4, gi: 'very low', reason: 'Healthy fats, no sugar spike' },
        { name: 'Cucumber and celery sticks', carbs: 5, gi: 'very low', reason: 'Hydrating, near-zero impact' },
        { name: 'Grilled turkey breast', carbs: 0, gi: 'none', reason: 'Pure protein' }
      ]
    };
  }

  // Normal range
  return {
    status: 'normal',
    message: 'Your glucose is in normal range. Maintain a balanced diet.',
    meals: [
      { name: 'Quinoa bowl with vegetables', carbs: 35, gi: 'medium', reason: 'Balanced nutrition' },
      { name: 'Whole grain pasta with chicken', carbs: 40, gi: 'medium', reason: 'Sustained energy' },
      { name: 'Brown rice with grilled fish', carbs: 35, gi: 'medium', reason: 'Complete meal' },
      { name: 'Oatmeal with berries', carbs: 30, gi: 'medium', reason: 'Fiber-rich breakfast' }
    ]
  };
}

function suggestInsulin(currentGlucose, weight = 70, diabetesType = 'type2') {
  const glucose = parseFloat(currentGlucose);

  // Correction factor (simplified: 1800 rule for type1, 1500 for type2)
  const totalDailyInsulin = diabetesType === 'type1' ? weight * 0.55 : weight * 0.3;
  const correctionFactor = diabetesType === 'type1' ? 1800 / totalDailyInsulin : 1500 / totalDailyInsulin;
  const correctionDose = (glucose - TARGET) / correctionFactor;

  let suggestion = {
    warning: '⚠️ This is NOT medical advice. Always consult your doctor before adjusting insulin.',
    currentGlucose: glucose,
    targetGlucose: TARGET,
    estimatedCorrectionFactor: Math.round(correctionFactor),
    suggestedDose: null,
    action: '',
    urgency: 'normal'
  };

  if (glucose < NORMAL_LOW) {
    suggestion.suggestedDose = 0;
    suggestion.action = 'Do NOT take insulin. Eat fast-acting carbs immediately. If below 54 mg/dL, seek emergency help.';
    suggestion.urgency = 'critical';
  } else if (glucose >= NORMAL_LOW && glucose <= NORMAL_HIGH) {
    suggestion.suggestedDose = 0;
    suggestion.action = 'Glucose is in normal range. No correction needed. Take mealtime insulin as prescribed.';
    suggestion.urgency = 'normal';
  } else if (glucose > NORMAL_HIGH && glucose <= 200) {
    suggestion.suggestedDose = Math.round(Math.max(0, correctionDose) * 10) / 10;
    suggestion.action = 'Slightly elevated. A small correction may help. Monitor closely.';
    suggestion.urgency = 'low';
  } else if (glucose > 200 && glucose < HYPER_THRESHOLD) {
    suggestion.suggestedDose = Math.round(Math.max(0, correctionDose) * 10) / 10;
    suggestion.action = 'High glucose. Correction dose recommended. Check again in 2 hours.';
    suggestion.urgency = 'medium';
  } else {
    suggestion.suggestedDose = Math.round(Math.max(0, correctionDose) * 10) / 10;
    suggestion.action = 'Very high glucose! Take correction dose and contact your doctor immediately.';
    suggestion.urgency = 'critical';
  }

  return suggestion;
}

function getAlertType(glucose) {
  const val = parseFloat(glucose);
  if (val <= HYPO_THRESHOLD) return { type: 'hypo', severity: 'critical', message: `CRITICAL: Severe hypoglycemia detected (${val} mg/dL). Seek help immediately!` };
  if (val < NORMAL_LOW) return { type: 'hypo', severity: 'high', message: `WARNING: Low blood sugar (${val} mg/dL). Eat fast-acting carbs.` };
  if (val >= HYPER_THRESHOLD) return { type: 'hyper', severity: 'critical', message: `CRITICAL: Severe hyperglycemia (${val} mg/dL). Contact your doctor!` };
  if (val > 200) return { type: 'hyper', severity: 'high', message: `WARNING: High blood sugar (${val} mg/dL). Consider correction insulin.` };
  if (val > NORMAL_HIGH) return { type: 'hyper', severity: 'medium', message: `NOTICE: Glucose slightly elevated (${val} mg/dL). Monitor closely.` };
  return null;
}

module.exports = {
  predictGlucose,
  detectAnomalies,
  suggestMeals,
  suggestInsulin,
  getAlertType,
  NORMAL_LOW,
  NORMAL_HIGH,
  HYPO_THRESHOLD,
  HYPER_THRESHOLD
};
