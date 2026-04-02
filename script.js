const API_URL = "https://script.google.com/macros/s/AKfycbxgDkk7RSqTQIZj3tkGm1bCJiSwJ5tEcornpfcfdXUvfjQr3EPVMVgzNWghNSmw9zLK-Q/exec";

const form = document.getElementById("selection-form");
const teamNameInput = document.getElementById("teamName");
const problemSelect = document.getElementById("problemSelect");
const submitBtn = document.getElementById("submitBtn");
const messageEl = document.getElementById("message");
const successAnimEl = document.getElementById("successAnim");
const problemListEl = document.getElementById("problemList");
const menuToggle = document.getElementById("menuToggle");
const mobileNav = document.getElementById("mobileNav");
const navLinks = document.querySelectorAll(".nav-link");
const pageSections = document.querySelectorAll(".page-section");

let problemMap = new Map();

function jsonpRequest(params = {}) {
  return new Promise((resolve, reject) => {
    const callbackName = `jsonp_cb_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    const url = new URL(API_URL);

    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
    url.searchParams.set("callback", callbackName);

    const script = document.createElement("script");
    script.src = url.toString();
    script.async = true;

    const cleanup = () => {
      delete window[callbackName];
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };

    window[callbackName] = (data) => {
      cleanup();
      resolve(data || {});
    };

    script.onerror = () => {
      cleanup();
      reject(new Error("Unable to reach Apps Script endpoint."));
    };

    document.body.appendChild(script);
  });
}

function setMessage(text, type = "success") {
  messageEl.textContent = text;
  messageEl.classList.remove("error", "success", "show");
  if (text) {
    messageEl.classList.add(type, "show");
  }
}

function toggleLoading(isLoading) {
  submitBtn.classList.toggle("loading", isLoading);
  submitBtn.disabled = isLoading;
}

function showSuccessAnimation() {
  successAnimEl.classList.remove("show");
  void successAnimEl.offsetWidth;
  successAnimEl.classList.add("show");
  setTimeout(() => successAnimEl.classList.remove("show"), 1600);
}

function normalizeProblem(problem) {
  return {
    psId: String(problem.psId ?? "").trim(),
    problemStatement: String(problem.problemStatement ?? "").trim(),
    description: String(problem.description ?? "").trim()
  };
}

function renderProblems(problems) {
  const available = problems
    .map(normalizeProblem)
    .filter((p) => p.psId && p.problemStatement);

  problemMap = new Map(available.map((p) => [p.psId, p]));

  problemSelect.innerHTML = '<option value="">-- Select --</option>';
  for (const problem of available) {
    const option = document.createElement("option");
    option.value = problem.psId;
    option.textContent = `${problem.psId} - ${problem.problemStatement}`;
    option.title = problem.description || problem.problemStatement;
    problemSelect.appendChild(option);
  }

  problemListEl.innerHTML = "";
  for (const problem of available) {
    const item = document.createElement("article");
    item.className = "problem-item";
    item.dataset.psId = problem.psId;

    const heading = document.createElement("h3");
    heading.textContent = `${problem.psId} - ${problem.problemStatement}`;

    const desc = document.createElement("p");
    desc.textContent = problem.description;

    item.appendChild(heading);
    item.appendChild(desc);
    problemListEl.appendChild(item);
  }

  if (!available.length) {
    const emptyState = document.createElement("p");
    emptyState.className = "contact-line";
    emptyState.textContent = "No available problem statements right now.";
    problemListEl.appendChild(emptyState);
  }
}

async function fetchProblems() {
  if (!API_URL || API_URL.includes("PASTE_YOUR")) {
    setMessage("Set your Google Apps Script Web App URL in script.js first.", "error");
    return;
  }

  try {
    setMessage("Loading available problems...");
    const data = await jsonpRequest({ action: "list" });

    if (!data.success) {
      throw new Error(data.message || "Unable to load problems.");
    }

    renderProblems(data.problems || []);

    if ((data.problems || []).length === 0 || problemMap.size === 0) {
      setMessage("No available problem statements right now.", "error");
      return;
    }

    setMessage("Problems loaded successfully.");
  } catch (error) {
    setMessage(error.message || "Failed to fetch problems.", "error");
  }
}

function validateForm() {
  const teamName = teamNameInput.value.trim();
  const psId = problemSelect.value.trim();

  if (!teamName) {
    setMessage("Team Name is required.", "error");
    teamNameInput.focus();
    return null;
  }

  if (!psId) {
    setMessage("Please select a problem statement.", "error");
    problemSelect.focus();
    return null;
  }

  const selectedProblem = problemMap.get(psId);
  if (!selectedProblem) {
    setMessage("This problem is no longer available. Please choose another.", "error");
    return null;
  }

  return {
    teamName,
    psId,
    problemStatement: selectedProblem.problemStatement
  };
}

function removeSelectedProblemFromDropdown(psId) {
  const option = problemSelect.querySelector(`option[value="${CSS.escape(psId)}"]`);
  if (option) {
    option.remove();
  }

  const item = problemListEl.querySelector(`.problem-item[data-ps-id="${CSS.escape(psId)}"]`);
  if (item) {
    item.remove();
  }

  problemMap.delete(psId);

  if (problemListEl.children.length === 0) {
    const emptyState = document.createElement("p");
    emptyState.className = "contact-line";
    emptyState.textContent = "No available problem statements right now.";
    problemListEl.appendChild(emptyState);
  }
}

function toggleMenu(forceOpen) {
  const open = typeof forceOpen === "boolean" ? forceOpen : !mobileNav.classList.contains("open");
  mobileNav.classList.toggle("open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  mobileNav.setAttribute("aria-hidden", String(!open));
}

menuToggle.addEventListener("click", () => toggleMenu());

for (const link of navLinks) {
  link.addEventListener("click", () => {
    const targetId = link.dataset.target;
    if (targetId) {
      for (const section of pageSections) {
        section.classList.toggle("active", section.id === targetId);
      }
    }
    toggleMenu(false);
  });
}

document.addEventListener("click", (event) => {
  if (!mobileNav.classList.contains("open")) {
    return;
  }

  const clickedInsideMenu = mobileNav.contains(event.target);
  const clickedToggle = menuToggle.contains(event.target);
  if (!clickedInsideMenu && !clickedToggle) {
    toggleMenu(false);
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = validateForm();
  if (!payload) {
    return;
  }

  toggleLoading(true);
  setMessage("Submitting selection...");

  try {
    const data = await jsonpRequest({
      action: "select",
      teamName: payload.teamName,
      psId: payload.psId,
      problemStatement: payload.problemStatement
    });

    if (!data.success) {
      throw new Error(data.message || "Failed to submit selection.");
    }

    removeSelectedProblemFromDropdown(payload.psId);
    form.reset();
    setMessage(data.message || "Problem selected successfully!", "success");
    showSuccessAnimation();
  } catch (error) {
    setMessage(error.message || "Something went wrong while submitting.", "error");
  } finally {
    toggleLoading(false);
  }
});

window.addEventListener("DOMContentLoaded", fetchProblems);
