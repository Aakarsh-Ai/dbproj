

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