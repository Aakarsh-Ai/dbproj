const path = require("path");
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");

require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const app = express();
const port = process.env.PORT || 3000;
const demoUserId = 1;
const frontendDir = path.join(__dirname, "..", "frontend", "public");

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "nutritrack_db",
  port: Number(process.env.DB_PORT || 3306),
  connectTimeout: 5000,
  waitForConnections: true,
  connectionLimit: 10
});

app.use(cors());
app.use(express.json());
app.use(express.static(frontendDir));

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function calculateTargets(profile) {
  const weight = Number(profile.weight_kg || 65);
  const height = Number(profile.height_cm || 170);
  const age = Number(profile.age || 22);
  const genderOffset = profile.gender === "Female" ? -161 : 5;
  const activityMultiplier = {
    Sedentary: 1.2,
    Moderate: 1.55,
    Active: 1.725
  }[profile.activity_level] || 1.55;

  let calories = Math.round((10 * weight + 6.25 * height - 5 * age + genderOffset) * activityMultiplier);

  if (profile.goal === "Weight Loss") calories -= 400;
  if (profile.goal === "Gain") calories += 350;

  calories = Math.max(calories, 1200);

  return {
    calories,
    protein: Math.round(weight * 1.2),
    carbs: Math.round((calories * 0.5) / 4),
    fat: Math.round((calories * 0.27) / 9)
  };
}

const conditionGuidanceRules = [
  {
    keywords: ["diabetes", "diabetic", "sugar", "blood sugar", "type 1", "type 2"],
    title: "Diabetes / Blood Sugar",
    summary: "Choose low glycemic, high-fiber meals and spread carbohydrates evenly through the day.",
    prefer: ["Oats", "dal", "beans", "leafy vegetables", "curd", "nuts", "whole wheat roti"],
    limit: ["sweets", "sugary drinks", "white bread", "large rice portions", "fruit juice"],
    notes: [
      "Pair carbohydrates with protein or fiber to reduce sugar spikes.",
      "Prefer whole fruit over fruit juice and keep sweet foods occasional."
    ]
  },
  {
    keywords: ["heart", "cardiac", "cholesterol", "hypertension", "blood pressure", "bp"],
    title: "Heart / Blood Pressure",
    summary: "Focus on low-salt, high-fiber foods with mostly unsaturated fats.",
    prefer: ["oats", "fruits", "vegetables", "lentils", "fish", "nuts", "olive oil"],
    limit: ["fried foods", "processed snacks", "excess salt", "butter", "ghee", "processed meat"],
    notes: [
      "Keep packaged and salty foods low to support blood pressure control.",
      "Use grilled, steamed, boiled, or roasted preparations more often than fried foods."
    ]
  },
  {
    keywords: ["kidney", "renal", "ckd", "creatinine"],
    title: "Kidney / Renal Concern",
    summary: "Keep sodium controlled and follow doctor-specific limits for protein, potassium, and phosphorus.",
    prefer: ["rice", "apple", "cabbage", "cauliflower", "egg whites", "low-salt meals"],
    limit: ["high-salt foods", "processed foods", "cola", "excess protein supplements", "very salty pickles"],
    notes: [
      "Kidney diets vary by lab results, so confirm protein and mineral limits with a clinician.",
      "Avoid adding extra salt at the table."
    ]
  },
  {
    keywords: ["thyroid", "hypothyroid", "hyperthyroid"],
    title: "Thyroid",
    summary: "Keep meals balanced and consistent, with enough protein and micronutrient-rich foods.",
    prefer: ["eggs", "curd", "dal", "whole grains", "fruits", "vegetables", "nuts"],
    limit: ["excess soy", "highly processed foods", "sugary snacks"],
    notes: [
      "If taking thyroid medicine, follow your doctor's timing advice around meals.",
      "Support metabolism with regular meals, protein, and fiber."
    ]
  },
  {
    keywords: ["acidity", "acid reflux", "gerd", "gastritis", "ulcer"],
    title: "Acidity / Reflux",
    summary: "Choose smaller, less oily meals and avoid common reflux triggers.",
    prefer: ["oats", "banana", "curd", "rice", "boiled vegetables", "lean protein"],
    limit: ["spicy foods", "fried foods", "coffee", "carbonated drinks", "late-night heavy meals"],
    notes: [
      "Keep dinner lighter and avoid lying down immediately after eating.",
      "Track personal triggers because reflux foods differ from person to person."
    ]
  },
  {
    keywords: ["anemia", "anaemia", "low hemoglobin", "iron deficiency"],
    title: "Anemia / Low Iron",
    summary: "Add iron-rich foods with vitamin C sources to improve absorption.",
    prefer: ["spinach", "beans", "lentils", "eggs", "lean meat", "citrus fruit", "amla"],
    limit: ["tea with meals", "coffee with meals", "very low-calorie dieting"],
    notes: [
      "Take tea or coffee away from iron-rich meals because they can reduce iron absorption.",
      "Pair dal, beans, or greens with lemon, amla, orange, or tomato."
    ]
  },
  {
    keywords: ["obesity", "overweight", "weight loss"],
    title: "Weight Management",
    summary: "Build filling meals around protein, vegetables, and measured portions of carbs and fats.",
    prefer: ["eggs", "paneer in moderation", "dal", "chicken", "vegetables", "salads", "fruit"],
    limit: ["sweet drinks", "fried snacks", "large dessert portions", "mindless snacking"],
    notes: [
      "Use smaller plates and keep protein in each main meal to improve fullness.",
      "Prefer whole foods most of the time instead of liquid calories."
    ]
  }
];

const generalGuidance = {
  title: "General Healthy Eating",
  summary: "Use balanced meals with vegetables, protein, whole grains, and healthy fats.",
  prefer: ["vegetables", "fruits", "dal", "eggs", "curd", "oats", "whole grains"],
  limit: ["sugary drinks", "deep-fried foods", "highly processed snacks"],
  notes: [
    "Complete your medical history for more specific diet guidance.",
    "This guidance supports planning and does not replace advice from a doctor or dietitian."
  ]
};

const planRank = { Free: 0, Basic: 1, Premium: 2 };

const planBenefits = {
  Free: [
    "Profile setup",
    "Basic food search",
    "Daily calorie dashboard",
    "Up to 5 food logs per day"
  ],
  Basic: [
    "Everything in Free",
    "Up to 30 food logs per day",
    "Medical history based guidance",
    "Personalized calorie and macro targets",
    "Food recommendations to prefer and limit"
  ],
  Premium: [
    "Everything in Basic",
    "Water intake tracking",
    "Detailed macro progress panel",
    "Unlimited-style daily food logging",
    "Advanced health focus insights"
  ]
};

const planLimits = {
  Free: { dailyFoodLogs: 5, waterTracking: false, recommendations: false, medicalHistory: false, advancedMacros: false },
  Basic: { dailyFoodLogs: 30, waterTracking: false, recommendations: true, medicalHistory: true, advancedMacros: false },
  Premium: { dailyFoodLogs: 999, waterTracking: true, recommendations: true, medicalHistory: true, advancedMacros: true }
};

function normalizePlanName(planName) {
  return planRank[planName] !== undefined ? planName : "Free";
}

function canUsePlan(planName, requiredPlan) {
  return planRank[normalizePlanName(planName)] >= planRank[requiredPlan];
}

function planAccessPayload(planName) {
  const normalizedPlan = normalizePlanName(planName);

  return {
    currentPlan: normalizedPlan,
    rank: planRank[normalizedPlan],
    limits: planLimits[normalizedPlan],
    benefits: planBenefits[normalizedPlan],
    allPlans: Object.entries(planBenefits).map(([name, benefits]) => ({
      name,
      rank: planRank[name],
      benefits,
      limits: planLimits[name]
    }))
  };
}

async function getUserPlan(userId) {
  const [rows] = await pool.query(
    `SELECT sp.plan_name
     FROM subscriptions s
     JOIN subscription_plans sp ON sp.plan_id = s.plan_id
     WHERE s.user_id = ? AND s.payment_status = 'Active' AND s.end_date >= CURRENT_DATE
     ORDER BY s.subscription_id DESC
     LIMIT 1`,
    [userId]
  );

  return normalizePlanName(rows[0]?.plan_name || "Free");
}

async function requirePlan(userId, requiredPlan, res, featureName) {
  const currentPlan = await getUserPlan(userId);

  if (canUsePlan(currentPlan, requiredPlan)) {
    return currentPlan;
  }

  res.status(403).json({
    message: `${featureName} is included in ${requiredPlan}. Upgrade your plan to continue.`,
    currentPlan,
    requiredPlan,
    upgradeRequired: true
  });

  return null;
}

function uniqueItems(items) {
  return [...new Set(items.filter(Boolean).map(item => String(item).trim()).filter(Boolean))];
}

function getConditionGuidance(records) {
  const matched = [];

  records.forEach(record => {
    const text = `${record.condition_name || ""} ${record.dietary_restriction || ""} ${record.notes || ""}`.toLowerCase();
    conditionGuidanceRules.forEach(rule => {
      if (rule.keywords.some(keyword => text.includes(keyword)) && !matched.some(item => item.title === rule.title)) {
        matched.push(rule);
      }
    });
  });

  const conditionGuidance = matched.length ? matched : [generalGuidance];

  return {
    conditionGuidance,
    foodsToPrefer: uniqueItems(conditionGuidance.flatMap(rule => rule.prefer)).slice(0, 14),
    foodsToLimit: uniqueItems(conditionGuidance.flatMap(rule => rule.limit)).slice(0, 14),
    notes: uniqueItems(conditionGuidance.flatMap(rule => rule.notes))
  };
}

function buildDashboardHealthSummary(records) {
  const guidance = getConditionGuidance(records);
  const matchedTitles = guidance.conditionGuidance
    .map(rule => rule.title)
    .filter(title => title !== generalGuidance.title);
  const savedConditionNames = uniqueItems(records.map(record => record.condition_name));
  const titles = matchedTitles.length ? matchedTitles : savedConditionNames;
  const conditionText = titles.length
    ? titles.join(", ")
    : "your general health profile";
  const prefer = guidance.foodsToPrefer.slice(0, 3).join(", ");
  const limit = guidance.foodsToLimit.slice(0, 3).join(", ");

  return {
    focus: titles.length
      ? `Today's focus for ${conditionText}: prefer ${prefer || "balanced meals"} and limit ${limit || "processed foods"}.`
      : "Add your medical history to get a condition-specific health summary on the dashboard.",
    details: titles.length
      ? `Based on your saved medical history, keep meals aligned with ${conditionText}. Prefer ${prefer || "whole foods"} and be careful with ${limit || "highly processed foods"}.`
      : "No medical condition is saved yet. Add diabetes, heart issues, thyroid, acidity, anemia, kidney concerns, or other history to personalize this summary.",
    focusPoints: guidance.notes.slice(0, 3)
  };
}

async function ensureDemoUser() {
  await pool.query("ALTER TABLE medical_records MODIFY dietary_restriction TEXT NOT NULL");
  await pool.query(`
    CREATE TABLE IF NOT EXISTS water_logs (
      water_log_id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      intake_ml INT NOT NULL,
      log_date DATE NOT NULL DEFAULT (CURRENT_DATE),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_water_logs_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    )
  `);

  await pool.query(
    `INSERT INTO subscription_plans (plan_name, price, duration_days, description) VALUES
      ('Free', 0, 30, 'Starter tracking with profile setup, daily calories, and up to 5 food logs per day.'),
      ('Basic', 199, 30, 'Guided nutrition with 30 daily food logs, medical history, and personalized diet recommendations.'),
      ('Premium', 499, 30, 'Complete health panel with unlimited-style logging, macro insights, water tracking, and advanced guidance.')
     ON DUPLICATE KEY UPDATE
      price = VALUES(price),
      duration_days = VALUES(duration_days),
      description = VALUES(description)`
  );

  await pool.query(
    "INSERT IGNORE INTO users (user_id, full_name, email, password_hash) VALUES (?, ?, ?, ?)",
    [demoUserId, "Demo User", "demo@nutritrack.local", "demo123"]
  );

  await pool.query(
    `INSERT IGNORE INTO user_profiles
      (user_id, age, gender, height_cm, weight_kg, activity_level, goal, daily_calorie_target)
      VALUES (?, 22, 'Other', 170, 65, 'Moderate', 'Maintain', 2000)`,
    [demoUserId]
  );
}

app.get("/api/health", asyncHandler(async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok", database: process.env.DB_NAME || "nutritrack_db" });
}));

app.get("/api/access/:userId", asyncHandler(async (req, res) => {
  const currentPlan = await getUserPlan(req.params.userId);
  res.json(planAccessPayload(currentPlan));
}));

app.post("/api/auth/register", asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.body;

  if (!fullName || !email || !password) {
    return res.status(400).json({ message: "Name, email and password are required." });
  }

  const [existingUsers] = await pool.query("SELECT user_id FROM users WHERE email = ?", [email]);

  if (existingUsers.length) {
    return res.status(409).json({ message: "This email is already registered. Please sign in instead." });
  }

  const [result] = await pool.query(
    "INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)",
    [fullName, email, password]
  );

  await pool.query("INSERT INTO user_profiles (user_id) VALUES (?)", [result.insertId]);

  res.status(201).json({ userId: result.insertId, fullName, email });
}));

app.post("/api/auth/login", asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const [rows] = await pool.query(
    "SELECT user_id, full_name, email FROM users WHERE email = ? AND password_hash = ?",
    [email, password]
  );

  if (!rows.length) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  res.json(rows[0]);
}));

app.get("/api/profile/:userId", asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT u.user_id, u.full_name, u.email, p.age, p.gender, p.height_cm, p.weight_kg,
      p.activity_level, p.goal, p.daily_calorie_target
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.user_id
     WHERE u.user_id = ?`,
    [req.params.userId]
  );

  if (!rows.length) return res.status(404).json({ message: "User not found." });

  res.json(rows[0]);
}));

app.put("/api/profile/:userId", asyncHandler(async (req, res) => {
  const profile = req.body;
  const targets = calculateTargets(profile);

  await pool.query("UPDATE users SET full_name = ? WHERE user_id = ?", [
    profile.full_name || "NutriTrack User",
    req.params.userId
  ]);

  await pool.query(
    `INSERT INTO user_profiles
      (user_id, age, gender, height_cm, weight_kg, activity_level, goal, daily_calorie_target)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
      age = VALUES(age),
      gender = VALUES(gender),
      height_cm = VALUES(height_cm),
      weight_kg = VALUES(weight_kg),
      activity_level = VALUES(activity_level),
      goal = VALUES(goal),
      daily_calorie_target = VALUES(daily_calorie_target)`,
    [
      req.params.userId,
      profile.age || null,
      profile.gender || "Other",
      profile.height_cm || null,
      profile.weight_kg || null,
      profile.activity_level || "Moderate",
      profile.goal || "Maintain",
      targets.calories
    ]
  );

  await pool.query(
    `INSERT INTO nutrition_recommendations (user_id, recommended_calories, protein_g, carbs_g, fat_g)
     VALUES (?, ?, ?, ?, ?)`,
    [req.params.userId, targets.calories, targets.protein, targets.carbs, targets.fat]
  );

  res.json({ message: "Profile saved.", targets });
}));

app.get("/api/foods", asyncHandler(async (_req, res) => {
  const [rows] = await pool.query("SELECT * FROM foods ORDER BY food_name");
  res.json(rows);
}));

app.get("/api/foods/search", asyncHandler(async (req, res) => {
  const searchTerm = String(req.query.q || "").trim();

  if (searchTerm.length < 2) {
    return res.json([]);
  }

  const [localFoods] = await pool.query(
    `SELECT food_id, food_name, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g,
      'Local Database' AS brand, 'local' AS source
     FROM foods
     WHERE food_name LIKE ?
     ORDER BY food_name
     LIMIT 12`,
    [`%${searchTerm}%`]
  );

  const params = new URLSearchParams({
    search_terms: searchTerm,
    search_simple: "1",
    action: "process",
    json: "1",
    page_size: "30",
    fields: "code,product_name,brands,nutriments"
  });

  let apiFoods = [];

  try {
    const response = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?${params.toString()}`, {
      headers: {
        "User-Agent": "NutriTrack-DBMS-Project/1.0"
      }
    });

    if (response.ok) {
      const data = await response.json();
      apiFoods = (data.products || [])
        .map(product => {
          const nutriments = product.nutriments || {};
          const foodName = product.product_name?.trim();
          const calories = Number(nutriments["energy-kcal_100g"] || nutriments["energy-kcal"] || 0);

          if (!foodName || !calories) return null;

          return {
            externalCode: product.code || null,
            food_name: foodName,
            brand: product.brands || "Open Food Facts",
            calories_per_100g: calories,
            protein_per_100g: Number(nutriments.proteins_100g || 0),
            carbs_per_100g: Number(nutriments.carbohydrates_100g || 0),
            fat_per_100g: Number(nutriments.fat_100g || 0),
            source: "Open Food Facts"
          };
        })
        .filter(Boolean);
    }
  } catch (_error) {
    apiFoods = [];
  }

  const seen = new Set();
  const foods = [...localFoods, ...apiFoods].filter(food => {
    const key = `${food.food_name}-${food.brand}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  res.json(foods.slice(0, 35));
}));

app.get("/api/food-logs/:userId", asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT fl.log_id, f.food_name, fl.meal_type, fl.quantity_g, fl.calories,
      fl.protein_g, fl.carbs_g, fl.fat_g, fl.log_date
     FROM food_logs fl
     JOIN foods f ON f.food_id = fl.food_id
     WHERE fl.user_id = ?
     ORDER BY fl.log_date DESC, fl.created_at DESC`,
    [req.params.userId]
  );

  res.json(rows);
}));

app.post("/api/food-logs", asyncHandler(async (req, res) => {
  const { userId = demoUserId, foodId, food: incomingFood, mealType, quantityG, logDate } = req.body;
  let selectedFoodId = foodId;
  const savedLogDate = /^\d{4}-\d{2}-\d{2}$/.test(String(logDate || "")) ? logDate : new Date();
  const currentPlan = await getUserPlan(userId);
  const limits = planLimits[currentPlan];
  const savedLogDateString = savedLogDate instanceof Date ? savedLogDate.toISOString().slice(0, 10) : savedLogDate;

  const [dailyLogs] = await pool.query(
    "SELECT COUNT(*) AS count FROM food_logs WHERE user_id = ? AND log_date = ?",
    [userId, savedLogDateString]
  );

  if (Number(dailyLogs[0]?.count || 0) >= limits.dailyFoodLogs) {
    return res.status(403).json({
      message: `${currentPlan} plan allows ${limits.dailyFoodLogs} food logs per day. Upgrade to continue logging more meals today.`,
      currentPlan,
      requiredPlan: currentPlan === "Free" ? "Basic" : "Premium",
      upgradeRequired: true
    });
  }

  if (!selectedFoodId && incomingFood?.food_name) {
    await pool.query(
      `INSERT INTO foods
        (food_name, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        calories_per_100g = VALUES(calories_per_100g),
        protein_per_100g = VALUES(protein_per_100g),
        carbs_per_100g = VALUES(carbs_per_100g),
        fat_per_100g = VALUES(fat_per_100g)`,
      [
        incomingFood.brand ? `${incomingFood.food_name} - ${incomingFood.brand}`.slice(0, 100) : incomingFood.food_name.slice(0, 100),
        Number(incomingFood.calories_per_100g || 0),
        Number(incomingFood.protein_per_100g || 0),
        Number(incomingFood.carbs_per_100g || 0),
        Number(incomingFood.fat_per_100g || 0)
      ]
    );

    const [insertedFood] = await pool.query(
      "SELECT food_id FROM foods WHERE food_name = ?",
      [incomingFood.brand ? `${incomingFood.food_name} - ${incomingFood.brand}`.slice(0, 100) : incomingFood.food_name.slice(0, 100)]
    );
    selectedFoodId = insertedFood[0]?.food_id;
  }

  const [foods] = await pool.query("SELECT * FROM foods WHERE food_id = ?", [selectedFoodId]);

  if (!foods.length || !mealType || Number(quantityG) <= 0) {
    return res.status(400).json({ message: "Valid food, meal type and quantity are required." });
  }

  const food = foods[0];
  const factor = Number(quantityG) / 100;
  const calories = Number(food.calories_per_100g) * factor;
  const protein = Number(food.protein_per_100g) * factor;
  const carbs = Number(food.carbs_per_100g) * factor;
  const fat = Number(food.fat_per_100g) * factor;

  const [result] = await pool.query(
    `INSERT INTO food_logs
      (user_id, food_id, meal_type, quantity_g, calories, protein_g, carbs_g, fat_g, log_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [userId, selectedFoodId, mealType, quantityG, calories, protein, carbs, fat, savedLogDateString]
  );

  res.status(201).json({ logId: result.insertId, calories, protein, carbs, fat });
}));

app.get("/api/medical-records/:userId", asyncHandler(async (req, res) => {
  const allowedPlan = await requirePlan(req.params.userId, "Basic", res, "Medical history guidance");
  if (!allowedPlan) return;

  const [rows] = await pool.query(
    "SELECT * FROM medical_records WHERE user_id = ? ORDER BY recorded_at DESC",
    [req.params.userId]
  );

  res.json(rows);
}));

app.post("/api/medical-records", asyncHandler(async (req, res) => {
  const { userId = demoUserId, conditionName, dietaryRestriction, notes } = req.body;
  const allowedPlan = await requirePlan(userId, "Basic", res, "Medical history guidance");
  if (!allowedPlan) return;

  if (!conditionName || !dietaryRestriction) {
    return res.status(400).json({ message: "Condition and restriction are required." });
  }

  const [result] = await pool.query(
    "INSERT INTO medical_records (user_id, condition_name, dietary_restriction, notes) VALUES (?, ?, ?, ?)",
    [userId, conditionName, dietaryRestriction, notes || ""]
  );

  res.status(201).json({ recordId: result.insertId });
}));

app.delete("/api/medical-records/:recordId", asyncHandler(async (req, res) => {
  const userId = Number(req.query.userId || demoUserId);
  const allowedPlan = await requirePlan(userId, "Basic", res, "Medical history guidance");
  if (!allowedPlan) return;

  const [result] = await pool.query(
    "DELETE FROM medical_records WHERE record_id = ? AND user_id = ?",
    [req.params.recordId, userId]
  );

  if (!result.affectedRows) {
    return res.status(404).json({ message: "Medical record not found for this user." });
  }

  res.json({ message: "Medical record removed." });
}));

app.get("/api/recommendations/:userId", asyncHandler(async (req, res) => {
  const currentPlan = await requirePlan(req.params.userId, "Basic", res, "Diet recommendations");
  if (!currentPlan) return;

  const [recommendations] = await pool.query(
    `SELECT * FROM nutrition_recommendations
     WHERE user_id = ?
     ORDER BY generated_at DESC
     LIMIT 1`,
    [req.params.userId]
  );

  let recommendation = recommendations[0];

  if (!recommendation) {
    const [profileRows] = await pool.query(
      "SELECT * FROM user_profiles WHERE user_id = ?",
      [req.params.userId]
    );
    const targets = calculateTargets(profileRows[0] || {});
    const [createdRecommendation] = await pool.query(
      `INSERT INTO nutrition_recommendations (user_id, recommended_calories, protein_g, carbs_g, fat_g)
       VALUES (?, ?, ?, ?, ?)`,
      [req.params.userId, targets.calories, targets.protein, targets.carbs, targets.fat]
    );
    recommendation = {
      recommendation_id: createdRecommendation.insertId,
      user_id: Number(req.params.userId),
      recommended_calories: targets.calories,
      protein_g: targets.protein,
      carbs_g: targets.carbs,
      fat_g: targets.fat
    };
  }

  const [notes] = await pool.query(
    "SELECT note_text FROM recommendation_notes WHERE recommendation_id = ?",
    [recommendation.recommendation_id]
  );

  const [medical] = await pool.query(
    "SELECT condition_name, dietary_restriction, notes FROM medical_records WHERE user_id = ? ORDER BY recorded_at DESC LIMIT 8",
    [req.params.userId]
  );
  const healthGuidance = getConditionGuidance(medical);

  res.json({
    ...recommendation,
    notes: [
      ...notes.map(note => note.note_text),
      ...medical.map(record => `For ${record.condition_name}, consider: ${record.dietary_restriction}.`),
      ...healthGuidance.notes
    ],
    conditionGuidance: healthGuidance.conditionGuidance.map(rule => ({
      title: rule.title,
      summary: rule.summary
    })),
    foodsToPrefer: healthGuidance.foodsToPrefer,
    foodsToLimit: healthGuidance.foodsToLimit
  });
}));

app.get("/api/subscription-plans", asyncHandler(async (_req, res) => {
  const [rows] = await pool.query("SELECT * FROM subscription_plans ORDER BY price");
  res.json(rows.map(row => ({
    ...row,
    benefits: planBenefits[normalizePlanName(row.plan_name)],
    limits: planLimits[normalizePlanName(row.plan_name)]
  })));
}));

app.get("/api/subscriptions/:userId", asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT s.*, sp.plan_name, sp.price, sp.duration_days, sp.description,
       CASE
         WHEN s.payment_status = 'Active' AND s.end_date >= CURRENT_DATE THEN 1
         ELSE 0
       END AS is_active
     FROM subscriptions s
     JOIN subscription_plans sp ON sp.plan_id = s.plan_id
     WHERE s.user_id = ?
     ORDER BY is_active DESC, s.subscription_id DESC
     LIMIT 1`,
    [req.params.userId]
  );

  res.json(rows[0] || null);
}));

app.post("/api/subscriptions", asyncHandler(async (req, res) => {
  const { userId = demoUserId, planName, paymentMethod = "Demo Payment" } = req.body;
  const [plans] = await pool.query("SELECT * FROM subscription_plans WHERE plan_name = ?", [planName]);

  if (!plans.length) return res.status(400).json({ message: "Plan not found." });

  const plan = plans[0];
  await pool.query(
    `INSERT INTO subscriptions (user_id, plan_id, start_date, end_date, payment_status, auto_renew)
     VALUES (?, ?, CURRENT_DATE, DATE_ADD(CURRENT_DATE, INTERVAL ? DAY), 'Active', TRUE)`,
    [userId, plan.plan_id, plan.duration_days]
  );

  const [rows] = await pool.query(
    "SELECT subscription_id FROM subscriptions WHERE user_id = ? ORDER BY subscription_id DESC LIMIT 1",
    [userId]
  );

  await pool.query(
    "INSERT INTO payments (subscription_id, amount, payment_method, payment_status) VALUES (?, ?, ?, 'Success')",
    [rows[0].subscription_id, plan.price, paymentMethod]
  );

  res.status(201).json({ message: "Subscription updated." });
}));

app.patch("/api/subscriptions/:subscriptionId", asyncHandler(async (req, res) => {
  const fields = [];
  const values = [];

  if (typeof req.body.autoRenew === "boolean") {
    fields.push("auto_renew = ?");
    values.push(req.body.autoRenew);
  }

  if (req.body.renewDays) {
    fields.push("end_date = DATE_ADD(GREATEST(end_date, CURRENT_DATE), INTERVAL ? DAY)");
    values.push(req.body.renewDays);
  }

  if (!fields.length) return res.status(400).json({ message: "No subscription update provided." });

  values.push(req.params.subscriptionId);
  await pool.query(`UPDATE subscriptions SET ${fields.join(", ")} WHERE subscription_id = ?`, values);
  res.json({ message: "Subscription saved." });
}));

app.get("/api/water-logs/:userId", asyncHandler(async (req, res) => {
  const currentPlan = await requirePlan(req.params.userId, "Premium", res, "Water intake tracking");
  if (!currentPlan) return;

  const logDate = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date || ""))
    ? req.query.date
    : new Date().toISOString().slice(0, 10);

  const [rows] = await pool.query(
    `SELECT COALESCE(SUM(intake_ml), 0) AS total_ml, COUNT(*) AS entries
     FROM water_logs
     WHERE user_id = ? AND log_date = ?`,
    [req.params.userId, logDate]
  );

  res.json({
    date: logDate,
    totalMl: Number(rows[0]?.total_ml || 0),
    targetMl: 2500,
    entries: Number(rows[0]?.entries || 0)
  });
}));

app.post("/api/water-logs", asyncHandler(async (req, res) => {
  const { userId = demoUserId, intakeMl, logDate } = req.body;
  const currentPlan = await requirePlan(userId, "Premium", res, "Water intake tracking");
  if (!currentPlan) return;

  const amount = Number(intakeMl);
  const savedLogDate = /^\d{4}-\d{2}-\d{2}$/.test(String(logDate || ""))
    ? logDate
    : new Date().toISOString().slice(0, 10);

  if (!amount || amount <= 0 || amount > 5000) {
    return res.status(400).json({ message: "Enter a valid water amount in ml." });
  }

  const [result] = await pool.query(
    "INSERT INTO water_logs (user_id, intake_ml, log_date) VALUES (?, ?, ?)",
    [userId, Math.round(amount), savedLogDate]
  );

  res.status(201).json({ waterLogId: result.insertId, intakeMl: Math.round(amount), logDate: savedLogDate });
}));

app.get("/api/dashboard/:userId", asyncHandler(async (req, res) => {
  const dashboardDate = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date || ""))
    ? req.query.date
    : new Date().toISOString().slice(0, 10);

  const [summary] = await pool.query(
    `SELECT
      COALESCE(SUM(calories), 0) AS consumed_calories,
      COUNT(*) AS meals_logged,
      COALESCE(SUM(protein_g), 0) AS protein_g,
      COALESCE(SUM(carbs_g), 0) AS carbs_g,
      COALESCE(SUM(fat_g), 0) AS fat_g
     FROM food_logs
     WHERE user_id = ? AND log_date = ?`,
    [req.params.userId, dashboardDate]
  );

  const [profile] = await pool.query(
    "SELECT daily_calorie_target, weight_kg, goal FROM user_profiles WHERE user_id = ?",
    [req.params.userId]
  );

  const [subscription] = await pool.query(
    `SELECT sp.plan_name
     FROM subscriptions s
     JOIN subscription_plans sp ON sp.plan_id = s.plan_id
     WHERE s.user_id = ? AND s.payment_status = 'Active' AND s.end_date >= CURRENT_DATE
     ORDER BY s.subscription_id DESC
     LIMIT 1`,
    [req.params.userId]
  );
  const currentPlan = normalizePlanName(subscription[0]?.plan_name || "Free");

  const [medical] = await pool.query(
    "SELECT condition_name, dietary_restriction, notes FROM medical_records WHERE user_id = ? ORDER BY recorded_at DESC LIMIT 8",
    [req.params.userId]
  );
  const healthSummary = buildDashboardHealthSummary(medical);

  const row = summary[0];
  const recommended = profile[0]?.daily_calorie_target || 2000;
  const proteinTarget = Math.round(Number(profile[0]?.weight_kg || 65) * 1.2);
  const carbsTarget = Math.round((recommended * 0.5) / 4);
  const fatTarget = Math.round((recommended * 0.27) / 9);

  const [waterRows] = await pool.query(
    `SELECT COALESCE(SUM(intake_ml), 0) AS total_ml
     FROM water_logs
     WHERE user_id = ? AND log_date = ?`,
    [req.params.userId, dashboardDate]
  );

  res.json({
    consumedCalories: Number(row.consumed_calories || 0),
    recommendedCalories: recommended,
    mealsLogged: Number(row.meals_logged || 0),
    proteinG: Number(row.protein_g || 0),
    carbsG: Number(row.carbs_g || 0),
    fatG: Number(row.fat_g || 0),
    proteinTarget,
    carbsTarget,
    fatTarget,
    waterMl: Number(waterRows[0]?.total_ml || 0),
    waterTargetMl: 2500,
    plan: currentPlan,
    access: planAccessPayload(currentPlan),
    date: dashboardDate,
    summary: canUsePlan(currentPlan, "Basic")
      ? healthSummary.focus
      : "Upgrade to Basic to unlock medical-history based daily focus and personalized recommendations.",
    healthSummary: canUsePlan(currentPlan, "Basic")
      ? healthSummary.details
      : "Free includes calorie tracking. Basic adds medical history and personalized diet guidance; Premium adds macro and water insights.",
    healthFocusPoints: canUsePlan(currentPlan, "Premium")
      ? healthSummary.focusPoints
      : []
  });
}));

app.get("/", (_req, res) => {
  res.sendFile(path.join(frontendDir, "index.htm"));
});

app.use((err, _req, res, _next) => {
  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ message: "This record already exists." });
  }

  if (err.code === "ER_DATA_TOO_LONG") {
    return res.status(400).json({ message: "One of the entered values is too long for the database column." });
  }

  console.error(err);
  res.status(500).json({
    message: "Server error. Check MySQL connection, schema, and .env settings.",
    detail: err.message
  });
});

ensureDemoUser()
  .then(() => {
    app.listen(port, () => {
      console.log(`NutriTrack running at http://localhost:${port}`);
    });
  })
  .catch(error => {
    console.error("Could not start NutriTrack:", error.message);
    process.exit(1);
  });
