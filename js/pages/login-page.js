import { loginWithSheet } from "../auth/sheets-auth.js";
import { saveUserData, loadUserData } from "../data/store.js";
import { setSession } from "../auth/session.js";

const form = document.getElementById("form-login");
const errEl = document.getElementById("login-error");
const btn = document.getElementById("btn-login");

function showError(msg) {
  errEl.textContent = msg;
  errEl.classList.add("is-visible");
}

function hideError() {
  errEl.classList.remove("is-visible");
  errEl.textContent = "";
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  btn.disabled = true;
  try {
    const result = await loginWithSheet(email, password);

    if (!result.ok) {
      showError(result.error || "Đăng nhập thất bại.");
      return;
    }

    const oldData = loadUserData(result.email);
    saveUserData(result.email, {
      ...oldData,
      studentName: result.name || oldData.studentName,
      studentId: result.studentId || oldData.studentId,
      phone: result.phone || oldData.phone,
    });

    setSession({
      email: result.email,
      role: result.role,
      linh_vuc: result.linh_vuc || "",
      name: result.name || "",
    });
    window.location.href = "dashboard.html";
  } finally {
    btn.disabled = false;
  }
});
