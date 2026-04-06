/**
 * Xử lý nút / form động sau khi render view (delegation).
 */
import { AUTH_DEMO_MODE } from "../config.js";
import {
  loadUserData,
  saveUserData,
  normalizeGvpbRubric,
} from "../data/store.js";
import { saveStudentFile } from "../data/file-storage.js";
import { getGvSlots, saveGvSlots, addTopicSuggestion } from "../data/tbm-store.js";
import { idSafe } from "./helpers.js";

function reloadView() {
  location.reload();
}

function ensureGvpbRubricTableBody() {
  const tb = document.getElementById("gvpb-rubric-tbody");
  if (!tb || tb.dataset.ready === "1") return;
  const rows = [];
  for (let n = 1; n <= 10; n++) {
    rows.push(
      `<tr>
        <td>TC${n}</td>
        <td><input type="number" step="0.1" class="gvpb-rubric-score" data-tc="${n}" style="width:88px" /></td>
        <td><textarea class="gvpb-rubric-cmt" data-tc="${n}" rows="2" style="width:100%;min-width:12rem"></textarea></td>
      </tr>`
    );
  }
  rows.push(
    `<tr>
      <td><strong>Tổng điểm</strong></td>
      <td><input type="number" step="0.1" id="gvpb-rubric-total" style="width:88px" /></td>
      <td></td>
    </tr>`
  );
  tb.innerHTML = rows.join("");
  tb.dataset.ready = "1";
}

function openGvpbRubricModal(studentEmail) {
  ensureGvpbRubricTableBody();
  const modal = document.getElementById("gvpb-rubric-modal");
  const label = document.getElementById("gvpb-rubric-modal-sv");
  if (!modal || !label) return;
  modal.dataset.studentEmail = studentEmail;
  const data = loadUserData(studentEmail);
  const rubric = normalizeGvpbRubric(data.gvpbRubric);
  label.textContent = `Sinh viên: ${studentEmail}${data.studentName ? ` · ${data.studentName}` : ""}${data.studentId ? ` · MSSV ${data.studentId}` : ""}`;
  for (let n = 1; n <= 10; n++) {
    const sc = modal.querySelector(`.gvpb-rubric-score[data-tc="${n}"]`);
    const cm = modal.querySelector(`.gvpb-rubric-cmt[data-tc="${n}"]`);
    const c = rubric.criteria[n - 1];
    if (sc) sc.value = c.score;
    if (cm) cm.value = c.comment;
  }
  const totalEl = document.getElementById("gvpb-rubric-total");
  if (totalEl) totalEl.value = rubric.total;
  modal.style.display = "flex";
  modal.setAttribute("aria-hidden", "false");
}

function closeGvpbRubricModal() {
  const modal = document.getElementById("gvpb-rubric-modal");
  if (!modal) return;
  modal.style.display = "none";
  modal.setAttribute("aria-hidden", "true");
  delete modal.dataset.studentEmail;
}

function readGvpbRubricFromModal() {
  const modal = document.getElementById("gvpb-rubric-modal");
  if (!modal) return normalizeGvpbRubric(null);
  const criteria = [];
  for (let n = 1; n <= 10; n++) {
    const sc = modal.querySelector(`.gvpb-rubric-score[data-tc="${n}"]`);
    const cm = modal.querySelector(`.gvpb-rubric-cmt[data-tc="${n}"]`);
    criteria.push({
      score: sc?.value?.trim() ?? "",
      comment: cm?.value?.trim() ?? "",
    });
  }
  const totalEl = document.getElementById("gvpb-rubric-total");
  return normalizeGvpbRubric({
    criteria,
    total: totalEl?.value?.trim() ?? "",
  });
}

document.getElementById("gvpb-rubric-modal")?.addEventListener("click", (e) => {
  if (e.target && e.target.id === "gvpb-rubric-modal") closeGvpbRubricModal();
});

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-action]");
  if (!t) return;
  const action = t.dataset.action;
  const email = t.dataset.email;

  if (action === "sv-account-toggle") {
    const wrap = document.getElementById("sv-account-form-inline");
    if (wrap) {
      const cur = wrap.style.display || "none";
      wrap.style.display = cur === "none" ? "block" : "none";
    }
    return;
  }

  if (action === "sv-revision-open") {
    const modal = document.getElementById("revision-modal");
    if (modal) modal.style.display = "flex";
    return;
  }

  if (action === "sv-revision-close") {
    const modal = document.getElementById("revision-modal");
    if (modal) modal.style.display = "none";
    return;
  }

  if (action === "sv-upload-kltn-open") {
    const el = document.getElementById("upload-kltn");
    if (el) {
      el.style.display = "block";
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    return;
  }

  if (action === "sv-revision-confirm") {
    const me = window.__DASHBOARD_EMAIL__;
    if (!me) return;
    const cb = document.getElementById("revision-confirm-check");
    if (!cb?.checked) {
      alert("Vui lòng tick xác nhận trước khi bấm Xác nhận.");
      return;
    }
    const prev = loadUserData(me);
    saveUserData(me, { ...prev, revisionConfirmed: true });
    const modal = document.getElementById("revision-modal");
    if (modal) modal.style.display = "none";
    reloadView();
    return;
  }

  if (action === "demo-pass-bctt") {
    const me = window.__DASHBOARD_EMAIL__;
    if (!me || !AUTH_DEMO_MODE) return;
    const prev = loadUserData(me);
    saveUserData(me, {
      ...prev,
      bcttStatus: "passed",
      kltnUnlocked: true,
    });
    location.hash = "#sv-track";
    reloadView();
    return;
  }

  if (action === "gv-bctt-approve" && email) {
    const prev = loadUserData(email);
    const topicEl = document.getElementById(`topic-${idSafe(email)}`);
    const topic = topicEl?.value?.trim() || prev.bcttTopic;
    saveUserData(email, {
      ...prev,
      bcttTopic: topic,
      bcttStatus: "passed",
      kltnUnlocked: true,
    });
    reloadView();
    return;
  }

  if (action === "gv-bctt-reject" && email) {
    const prev = loadUserData(email);
    saveUserData(email, {
      ...prev,
      bcttStatus: "rejected",
      kltnUnlocked: false,
    });
    reloadView();
    return;
  }

  if (action === "gv-bctt-batch-approve") {
    document
      .querySelectorAll('input[name="gv-bctt-sel"]:checked')
      .forEach((cb) => {
        const em = cb.value;
        const prev = loadUserData(em);
        const topicEl = document.getElementById(`topic-${idSafe(em)}`);
        const topic = topicEl?.value?.trim() || prev.bcttTopic;
        saveUserData(em, {
          ...prev,
          bcttTopic: topic,
          bcttStatus: "passed",
          kltnUnlocked: true,
        });
      });
    reloadView();
    return;
  }

  if (action === "gv-gvpb-rubric-open" && email) {
    openGvpbRubricModal(email);
    return;
  }

  if (action === "gv-gvpb-rubric-close") {
    closeGvpbRubricModal();
    return;
  }

  if (action === "gv-gvpb-rubric-save") {
    const modal = document.getElementById("gvpb-rubric-modal");
    const studentEmail = modal?.dataset?.studentEmail;
    if (!studentEmail) return;
    const rubric = readGvpbRubricFromModal();
    const prev = loadUserData(studentEmail);
    const gvhd = document.getElementById(`fb-gvhd-${idSafe(studentEmail)}`)?.value ?? prev.kltnGvhdScore;
    const gvpb = document.getElementById(`fb-gvpb-${idSafe(studentEmail)}`)?.value ?? prev.kltnGvpbScore;
    const cmt = document.getElementById(`fb-cmt-${idSafe(studentEmail)}`)?.value ?? prev.gvFeedbackComment;
    const merged = {
      ...prev,
      kltnGvhdScore: gvhd,
      kltnGvpbScore: gvpb,
      gvFeedbackComment: cmt,
      gvpbRubric: rubric,
    };
    saveUserData(studentEmail, merged);
    alert("Đã lưu bảng tiêu chí (local).");
    closeGvpbRubricModal();
    return;
  }

  if (action === "gv-feedback-save" && email) {
    const prev = loadUserData(email);
    const gvhd = document.getElementById(`fb-gvhd-${idSafe(email)}`)?.value ?? "";
    const gvpb = document.getElementById(`fb-gvpb-${idSafe(email)}`)?.value ?? "";
    const cmt = document.getElementById(`fb-cmt-${idSafe(email)}`)?.value ?? "";
    saveUserData(email, {
      ...prev,
      kltnGvhdScore: gvhd,
      kltnGvpbScore: gvpb,
      gvFeedbackComment: cmt,
    });
    alert("Đã lưu điểm / nhận xét phản biện (local).");
    return;
  }

  if (action === "gv-council-save" && email) {
    const prev = loadUserData(email);
    const final = document.getElementById(`council-final-${idSafe(email)}`)?.value ?? "";
    saveUserData(email, { ...prev, kltnFinalScore: final });
    alert("Đã lưu điểm hội đồng.");
    return;
  }

  if (action === "gv-revision-gvhd" && email) {
    const prev = loadUserData(email);
    const ok = t.dataset.approve === "1";
    saveUserData(email, { ...prev, revisionGvhdApproved: ok });
    reloadView();
    return;
  }

  if (action === "gv-revision-chair" && email) {
    const prev = loadUserData(email);
    const ok = t.dataset.approve === "1";
    if (ok && !prev.revisionGvhdApproved) {
      alert("Cần GVHD đồng ý chỉnh sửa trước.");
      return;
    }
    saveUserData(email, { ...prev, revisionChairApproved: ok });
    reloadView();
    return;
  }

  if (action === "gv-turnitin-save" && email) {
    const prev = loadUserData(email);
    const name =
      document.getElementById(`turnitin-${idSafe(email)}`)?.value?.trim() || "";
    saveUserData(email, { ...prev, turnitinFile: name });
    alert("Đã ghi file Turnitin (tên file, demo).");
    return;
  }

  if (action === "tbm-slot-toggle" && t.dataset.name) {
    const gvName = t.dataset.name;
    let slots = getGvSlots();
    const existing = slots.find((s) => s.name === gvName);
    if (existing) {
      slots = slots.map((s) =>
        s.name === gvName ? { ...s, approved: !s.approved } : s
      );
    } else {
      slots = [...slots, { name: gvName, capacity: 5, approved: true }];
    }
    saveGvSlots(slots);
    reloadView();
    return;
  }

  if (action === "tbm-cap-edit" && t.dataset.name) {
    const gvName = t.dataset.name;
    const cap = parseInt(
      document.getElementById(`slot-cap-${idSafe(gvName)}`)?.value || "0",
      10
    );
    const nextCap = Number.isFinite(cap) ? cap : 5;
    let slots = getGvSlots();
    const existing = slots.find((s) => s.name === gvName);
    if (existing) {
      slots = slots.map((s) =>
        s.name === gvName ? { ...s, capacity: nextCap } : s
      );
    } else {
      slots = [...slots, { name: gvName, capacity: nextCap, approved: false }];
    }
    saveGvSlots(slots);
    reloadView();
    return;
  }

  if (action === "gv-topic-add") {
    const inp = document.getElementById("gv-topic-input");
    const v = inp?.value?.trim();
    if (!v) return;
    addTopicSuggestion(v);
    inp.value = "";
    reloadView();
    return;
  }

  if (action === "gv-minutes-save" && email) {
    const input = document.getElementById(`minutes-${idSafe(email)}`);
    const file = input?.files?.[0];
    if (!file) {
      alert("Chọn file PDF biên bản trước khi lưu.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert("File quá lớn (tối đa 10MB).");
      return;
    }
    (async () => {
      try {
        await saveStudentFile(email, "councilMinutesFile", file);
        const prev = loadUserData(email);
        saveUserData(email, {
          ...prev,
          councilMinutesFile: file.name,
          councilMinutesFileUrl: "",
          councilMinutesFileLocal: true,
        });
        alert("Đã lưu biên bản (file lưu trên trình duyệt này).");
        reloadView();
      } catch (err) {
        console.error(err);
        alert("Không lưu được file.");
      }
    })();
    return;
  }
});

document.addEventListener("submit", (e) => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement) || form.id !== "form-sv-account") return;
  e.preventDefault();
  const me = window.__DASHBOARD_EMAIL__;
  if (!me) return;
  const prev = loadUserData(me);
  const fd = new FormData(form);
  saveUserData(me, {
    ...prev,
    studentName: String(fd.get("studentName") || "").trim(),
    studentId: String(fd.get("studentId") || "").trim(),
    phone: String(fd.get("phone") || "").trim(),
  });
  alert("Đã lưu thông tin.");
  reloadView();
});

document.addEventListener("change", (e) => {
  const inp = e.target;
  if (!(inp instanceof HTMLInputElement) || inp.type !== "file") return;
  const field = inp.dataset.svFile;
  if (!field) return;
  const me = window.__DASHBOARD_EMAIL__;
  if (!me) return;
  const f = inp.files?.[0];
  if (!f) return;
  if (f.size > 10 * 1024 * 1024) {
    alert("File quá lớn (tối đa 10MB).");
    inp.value = "";
    return;
  }
  (async () => {
    try {
      await saveStudentFile(me, field, f);
      const prev = loadUserData(me);
      const next = {
        ...prev,
        [field]: f.name,
        [`${field}Url`]: "",
        [`${field}Local`]: true,
      };
      if (field === "kltnFileRevised") next.revisionRequested = true;
      saveUserData(me, next);
      alert(`Đã lưu file: ${f.name}`);
    } catch (err) {
      console.error(err);
      alert("Không lưu được file.");
    }
  })();
});

document.addEventListener("change", (e) => {
  const sel = e.target;
  if (!(sel instanceof HTMLSelectElement)) return;
  if (sel.dataset.tbmPb != null) {
    const studentEmail = sel.dataset.tbmPb;
    const prev = loadUserData(studentEmail);
    saveUserData(studentEmail, { ...prev, gvpbName: sel.value });
    return;
  }
  if (sel.dataset.tbmChair != null) {
    const studentEmail = sel.dataset.tbmChair;
    const prev = loadUserData(studentEmail);
    saveUserData(studentEmail, { ...prev, councilChair: sel.value });
    return;
  }
});

document.addEventListener("change", (e) => {
  const inp = e.target;
  if (!(inp instanceof HTMLInputElement)) return;
  if (inp.dataset.tbmDefense != null) {
    const studentEmail = inp.dataset.tbmDefense;
    const prev = loadUserData(studentEmail);
    saveUserData(studentEmail, { ...prev, defenseDate: inp.value });
  }
});
