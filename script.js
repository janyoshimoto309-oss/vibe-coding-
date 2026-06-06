const BTN_INITIAL = "开启祝福";
const BTN_LOADING = "正在想祝福语";
const BTN_READY = "收取祝福";

const API_URL = "/api/blessings";

const screenHome = document.getElementById("screen-home");
const screenBlessings = document.getElementById("screen-blessings");
const nameForm = document.getElementById("name-form");
const nameInput = document.getElementById("name-input");
const errorMsg = document.getElementById("error-msg");
const submitBtn = document.getElementById("submit-btn");
const greetingTitle = document.getElementById("greeting-title");
const blessingList = document.getElementById("blessing-list");
const btnReplay = document.getElementById("btn-replay");

let pendingBlessings = null;
let isLoading = false;

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.hidden = false;
  nameInput.setAttribute("aria-invalid", "true");
}

function clearError() {
  errorMsg.textContent = "";
  errorMsg.hidden = true;
  nameInput.removeAttribute("aria-invalid");
}

function setSubmitButtonState(state) {
  if (state === "loading") {
    isLoading = true;
    submitBtn.textContent = BTN_LOADING;
    submitBtn.disabled = true;
    return;
  }

  isLoading = false;

  if (state === "ready") {
    submitBtn.textContent = BTN_READY;
    submitBtn.disabled = false;
    return;
  }

  submitBtn.textContent = BTN_INITIAL;
  submitBtn.disabled = false;
}

function resetFormState() {
  pendingBlessings = null;
  setSubmitButtonState("idle");
}

async function fetchBlessings(name) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `请求失败（${response.status}）`);
  }

  if (!Array.isArray(data.blessings) || data.blessings.length === 0) {
    throw new Error("未能解析出祝福语，请稍后重试");
  }

  return data.blessings;
}

function showBlessings(name, blessings) {
  greetingTitle.textContent = `${name}，新年快乐！`;
  blessingList.innerHTML = "";

  blessings.forEach((text, i) => {
    const p = document.createElement("p");
    p.className = "blessing-item";
    p.textContent = text;
    p.style.animationDelay = `${i * 0.4}s`;
    blessingList.appendChild(p);
  });

  screenHome.classList.remove("active");
  screenHome.setAttribute("aria-hidden", "true");

  screenBlessings.classList.add("active");
  screenBlessings.setAttribute("aria-hidden", "false");
}

function showHome() {
  screenBlessings.classList.remove("active");
  screenBlessings.setAttribute("aria-hidden", "true");

  screenHome.classList.add("active");
  screenHome.setAttribute("aria-hidden", "false");

  nameInput.value = "";
  clearError();
  resetFormState();
  nameInput.focus();
}

nameForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (isLoading) {
    return;
  }

  const name = nameInput.value.trim();

  if (pendingBlessings) {
    clearError();
    showBlessings(name, pendingBlessings);
    resetFormState();
    if (typeof window.fireworksBurst === "function") {
      window.fireworksBurst(3);
    }
    return;
  }

  if (!name) {
    showError("请输入你的名字哦～");
    nameInput.focus();
    return;
  }

  clearError();
  setSubmitButtonState("loading");

  try {
    pendingBlessings = await fetchBlessings(name);
    setSubmitButtonState("ready");
  } catch (err) {
    pendingBlessings = null;
    setSubmitButtonState("idle");
    showError(err.message || "生成祝福语失败，请稍后重试");
    nameInput.focus();
  }
});

nameInput.addEventListener("input", () => {
  if (nameInput.value.trim()) {
    clearError();
  }

  if (pendingBlessings && !isLoading) {
    pendingBlessings = null;
    setSubmitButtonState("idle");
  }
});

btnReplay.addEventListener("click", showHome);
