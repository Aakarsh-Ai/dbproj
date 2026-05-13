

// Toggle tabs (Sign In / Register)
const tabs = document.querySelectorAll(".tabs button");

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    tabs.forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
  });
});

// Demo button action
const demoBtn = document.querySelector(".demo");

if (demoBtn) {
  demoBtn.addEventListener("click", () => {
    //alert("Logged in as Demo User!");
    window.location.href = "dashboard.htm";
  });
}

// Login button (basic frontend only)
const loginBtn = document.querySelector(".login-btn");

if (loginBtn) {
  loginBtn.addEventListener("click", () => {
    const email = document.querySelector("input[type='email']").value;
    const password = document.querySelector("input[type='password']").value;

    if (!email || !password) {
      alert("Please enter email and password");
      return;
    }

    //alert("Login successful (frontend demo)");
    window.location.href = "profile.htm";
  });
}

// ======================= Food Log Page =======================

const addFoodBtn = document.getElementById("addFoodBtn");

if (addFoodBtn) {
  const foodCalories = {
    Apple: 52,
    Rice: 130,
    Milk: 42,
    Egg: 155,
    Chicken: 239,
    Banana: 89
  };

  addFoodBtn.addEventListener("click", () => {
    const foodItem = document.getElementById("foodItem").value;
    const quantity = document.getElementById("quantity").value;
    const mealType = document.getElementById("mealType").value;
    const tableBody = document.getElementById("foodLogTableBody");
    const emptyRow = document.getElementById("emptyRow");

    if (!foodItem || !quantity || !mealType) {
      alert("Please fill all fields");
      return;
    }

    const quantityNumber = parseFloat(quantity);

    if (quantityNumber <= 0) {
      alert("Please enter a valid quantity");
      return;
    }

    const calories = ((foodCalories[foodItem] * quantityNumber) / 100).toFixed(2);

    if (emptyRow) {
      emptyRow.remove();
    }

    const newRow = document.createElement("tr");

    newRow.innerHTML = `
      <td>${foodItem}</td>
      <td>${quantityNumber} g</td>
      <td>${mealType}</td>
      <td>${calories} cal</td>
    `;

    tableBody.appendChild(newRow);

    document.getElementById("foodItem").value = "";
    document.getElementById("quantity").value = "";
    document.getElementById("mealType").value = "";
  });
}

// ======================= Medical History Page =======================

const addMedicalBtn = document.getElementById("addMedicalBtn");

if (addMedicalBtn) {
  addMedicalBtn.addEventListener("click", () => {
    const condition = document.getElementById("condition").value.trim();
    const restriction = document.getElementById("restriction").value.trim();
    const notes = document.getElementById("notes").value.trim();
    const tableBody = document.getElementById("medicalTableBody");
    const emptyRow = document.getElementById("medicalEmptyRow");

    if (!condition || !restriction || !notes) {
      alert("Please fill all fields");
      return;
    }

    if (emptyRow) {
      emptyRow.remove();
    }

    const newRow = document.createElement("tr");

    newRow.innerHTML = `
      <td>${condition}</td>
      <td>${restriction}</td>
      <td>${notes}</td>
    `;

    tableBody.appendChild(newRow);

    document.getElementById("condition").value = "";
    document.getElementById("restriction").value = "";
    document.getElementById("notes").value = "";
  });
}

// ======================= Dynamic Dashboard Page =======================

const updateDashboardBtn = document.getElementById("updateDashboardBtn");

if (updateDashboardBtn) {
  updateDashboardBtn.addEventListener("click", () => {
    const consumed = parseFloat(document.getElementById("consumedCalories").value) || 0;
    const recommended = parseFloat(document.getElementById("recommendedCalories").value) || 0;
    const meals = parseInt(document.getElementById("mealsLogged").value) || 0;
    const plan = document.getElementById("activePlan").value;
    const summary = document.getElementById("healthSummaryText").value.trim();

    document.getElementById("dashboardConsumed").textContent = consumed;
    document.getElementById("dashboardRecommended").textContent = recommended;
    document.getElementById("dashboardMeals").textContent = meals;
    document.getElementById("dashboardPlan").textContent = plan || "Not Selected";
    document.getElementById("healthSummaryDisplay").textContent =
      summary || "No health summary added yet.";

    const note = document.getElementById("dashboardCaloriesNote");
    const progress = document.getElementById("dashboardProgressFill");

    if (recommended > 0) {
      const remaining = recommended - consumed;
      const percentage = Math.min((consumed / recommended) * 100, 100);

      if (remaining >= 0) {
        note.textContent = remaining + " kcal remaining for today";
      } else {
        note.textContent = Math.abs(remaining) + " kcal above recommended intake";
      }

      progress.style.width = percentage + "%";
    } else {
      note.textContent = "Add your calorie details above.";
      progress.style.width = "0%";
    }
  });
}

// ======================= Dynamic Recommendation Page =======================

const updateRecommendationBtn = document.getElementById("updateRecommendationBtn");

if (updateRecommendationBtn) {
  updateRecommendationBtn.addEventListener("click", () => {
    const calories = document.getElementById("recCalories").value || 0;
    const protein = document.getElementById("recProtein").value || 0;
    const carbs = document.getElementById("recCarbs").value || 0;
    const fat = document.getElementById("recFat").value || 0;

    document.getElementById("displayCalories").textContent = calories;
    document.getElementById("displayProtein").textContent = protein;
    document.getElementById("displayCarbs").textContent = carbs;
    document.getElementById("displayFat").textContent = fat;
  });
}

const addRecommendationNoteBtn = document.getElementById("addRecommendationNoteBtn");

if (addRecommendationNoteBtn) {
  addRecommendationNoteBtn.addEventListener("click", () => {
    const noteInput = document.getElementById("recommendationNoteInput");
    const noteText = noteInput.value.trim();
    const notesList = document.getElementById("recommendationNotesList");
    const emptyNote = document.getElementById("recommendationEmptyNote");

    if (!noteText) {
      alert("Please enter a note");
      return;
    }

    if (emptyNote) {
      emptyNote.remove();
    }

    const noteItem = document.createElement("div");
    noteItem.className = "recommendation-note-item";
    noteItem.textContent = noteText;

    notesList.appendChild(noteItem);
    noteInput.value = "";
  });
}


// PROFILE 


// Pill selection (gender, activity, goal)
function selectPill(btn, group) {
  document.querySelectorAll(`.pill[onclick*="${group}"]`)
    .forEach(p => p.classList.remove("selected"));

  btn.classList.add("selected");
}

// Save Profile
function saveProfile() {
  const inputs = document.querySelectorAll("input");

  const profile = {
    name: inputs[0]?.value,
    age: inputs[1]?.value,
    height: inputs[2]?.value,
    weight: inputs[3]?.value
  };

  if (!profile.name || !profile.age) {
    alert("Please fill required details");
    return;
  }

  // Store data locally (makes app feel real)
  localStorage.setItem("userProfile", JSON.stringify(profile));

  alert("Profile saved successfully!");

  // OPTIONAL: redirect to dashboard
   window.location.href = "dashboard.htm";
}

// ======================= Subscription Page =======================

const subscriptionPlans = [
  {
    name: "Free",
    description: "Basic meal logging and daily calorie overview.",
    durationDays: 30,
    price: "Rs. 0",
    benefits: [
      "Food log access",
      "Basic calorie tracking",
      "Profile setup"
    ]
  },
  {
    name: "Basic",
    description: "Diet recommendations with medical history support.",
    durationDays: 30,
    price: "Rs. 199",
    benefits: [
      "Everything in Free",
      "Diet recommendations",
      "Medical history support",
      "Monthly nutrition summary"
    ]
  },
  {
    name: "Premium",
    description: "Advanced nutrition guidance enabled.",
    durationDays: 30,
    price: "Rs. 499",
    benefits: [
      "Everything in Basic",
      "Advanced plan insights",
      "Priority renewal benefits",
      "Complete health panel access",
      "Personalized nutrition guidance"
    ]
  }
];

function formatSubscriptionDate(dateValue) {
  const date = new Date(dateValue);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function addDays(dateValue, days) {
  const date = new Date(dateValue);
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function getStoredSubscription() {
  const storedSubscription = localStorage.getItem("nutriTrackSubscription");

  if (storedSubscription) {
    return JSON.parse(storedSubscription);
  }

  const today = new Date().toISOString();

  return {
    plan: "Free",
    startDate: today,
    endDate: addDays(today, 30),
    paymentStatus: "Active",
    autoRenew: true
  };
}

function saveSubscription(subscription) {
  localStorage.setItem("nutriTrackSubscription", JSON.stringify(subscription));
}

function getPlanDetails(planName) {
  return subscriptionPlans.find(plan => plan.name === planName) || subscriptionPlans[0];
}

function getPlanLevel(planName) {
  return subscriptionPlans.findIndex(plan => plan.name === planName);
}

function renderDashboardSubscriptionPlan() {
  const dashboardPlan = document.getElementById("dashboardPlan");

  if (!dashboardPlan) {
    return;
  }

  const subscription = getStoredSubscription();
  dashboardPlan.textContent = subscription.plan + " Plan";
}

function renderSubscriptionPage() {
  const currentPlanName = document.getElementById("currentPlanName");

  if (!currentPlanName) {
    renderDashboardSubscriptionPlan();
    renderManagePlanPage();
    return;
  }

  const subscription = getStoredSubscription();
  const planDetails = getPlanDetails(subscription.plan);
  const statusIsActive = subscription.paymentStatus === "Active";

  currentPlanName.textContent = subscription.plan;
  document.getElementById("currentPlanDescription").textContent = planDetails.description;
  document.getElementById("subscriptionStartDate").textContent = formatSubscriptionDate(subscription.startDate);
  document.getElementById("subscriptionEndDate").textContent = formatSubscriptionDate(subscription.endDate);
  document.getElementById("paymentStatus").textContent = subscription.paymentStatus;
  document.getElementById("paymentStatusNote").textContent = statusIsActive
    ? "Your payment is up to date."
    : "Renew your subscription to reactivate plan benefits.";
  document.getElementById("subscriptionHeroStatus").textContent = statusIsActive
    ? "Subscription Active"
    : "Subscription Needs Attention";
  document.getElementById("currentPlanBadge").textContent = statusIsActive
    ? "Active Plan"
    : subscription.paymentStatus;

  document.querySelectorAll(".subscription-plan-card").forEach(card => {
    const isCurrentPlan = card.dataset.plan === subscription.plan;
    const isHigherPlan = getPlanLevel(card.dataset.plan) > getPlanLevel(subscription.plan);
    const button = card.querySelector(".subscription-action-btn");

    card.classList.toggle("active", isCurrentPlan);

    if (isCurrentPlan) {
      button.textContent = "Current Plan";
      button.disabled = true;
    } else if (isHigherPlan) {
      button.textContent = "Upgrade to " + card.dataset.plan;
      button.disabled = false;
    } else {
      button.textContent = "Included in " + subscription.plan;
      button.disabled = true;
    }
  });
}

function upgradeSubscription(planName) {
  const today = new Date().toISOString();
  const planDetails = getPlanDetails(planName);

  const subscription = {
    plan: planName,
    startDate: today,
    endDate: addDays(today, planDetails.durationDays),
    paymentStatus: "Active",
    autoRenew: true
  };

  saveSubscription(subscription);
  renderSubscriptionPage();
}

function renewSubscription() {
  const subscription = getStoredSubscription();
  const planDetails = getPlanDetails(subscription.plan);
  const today = new Date().toISOString();
  const renewalBaseDate = new Date(subscription.endDate) > new Date()
    ? subscription.endDate
    : today;

  subscription.endDate = addDays(renewalBaseDate, planDetails.durationDays);
  subscription.paymentStatus = "Active";

  saveSubscription(subscription);
  renderSubscriptionPage();
}

document.querySelectorAll(".subscription-action-btn").forEach(button => {
  button.addEventListener("click", () => {
    upgradeSubscription(button.dataset.plan);
  });
});

const renewSubscriptionBtn = document.getElementById("renewSubscriptionBtn");

if (renewSubscriptionBtn) {
  renewSubscriptionBtn.addEventListener("click", renewSubscription);
}

renderSubscriptionPage();

function renderManagePlanPage() {
  const managePlanName = document.getElementById("managePlanName");

  if (!managePlanName) {
    return;
  }

  const subscription = getStoredSubscription();
  const planDetails = getPlanDetails(subscription.plan);
  const autoRenew = subscription.autoRenew !== false;
  const benefitsList = document.getElementById("manageBenefitsList");

  managePlanName.textContent = subscription.plan + " Plan";
  document.getElementById("managePlanDescription").textContent = planDetails.description;
  document.getElementById("managePlanStatus").textContent = subscription.paymentStatus;
  document.getElementById("managePlanPrice").textContent = planDetails.price;
  document.getElementById("manageStartDate").textContent = formatSubscriptionDate(subscription.startDate);
  document.getElementById("manageNextBillingDate").textContent = formatSubscriptionDate(subscription.endDate);
  document.getElementById("manageAutoRenewStatus").textContent = autoRenew ? "On" : "Off";
  document.getElementById("manageAutoRenewBadge").textContent = autoRenew ? "Auto Renew On" : "Auto Renew Off";
  document.getElementById("managePlanHeroStatus").textContent =
    subscription.paymentStatus === "Active" ? "Plan Active" : "Plan Needs Attention";

  benefitsList.innerHTML = "";

  planDetails.benefits.forEach(benefit => {
    const benefitItem = document.createElement("div");
    benefitItem.className = "manage-benefit-item";
    benefitItem.textContent = benefit;
    benefitsList.appendChild(benefitItem);
  });
}

const toggleAutoRenewBtn = document.getElementById("toggleAutoRenewBtn");

if (toggleAutoRenewBtn) {
  toggleAutoRenewBtn.addEventListener("click", () => {
    const subscription = getStoredSubscription();
    subscription.autoRenew = subscription.autoRenew === false;
    saveSubscription(subscription);
    renderManagePlanPage();
  });
}

const manageRenewBtn = document.getElementById("manageRenewBtn");

if (manageRenewBtn) {
  manageRenewBtn.addEventListener("click", renewSubscription);
}

renderManagePlanPage();
