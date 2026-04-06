import { APPS_SCRIPT_WEB_APP_URL } from "../../config.js";
import { registerView } from "../registry.js";
import { loadUserData, saveUserData, canRegisterKltn } from "../../data/store.js";
import { syncAfterBcttSubmit, syncAfterKltnSubmit } from "../../data/sheets-sync.js";
import { escapeHtml, escapeAttr, pdfLinksCell } from "../helpers.js";

let lecturersCache = [];
let isDataLoaded = false;

// 1. Kéo dữ liệu Giảng viên từ Google Sheets
async function fetchLecturersFromSheet() {
  console.log("🚀 Bắt đầu gọi API kéo Giảng viên...");
  const base = String(APPS_SCRIPT_WEB_APP_URL || "").trim();
  if (!base) return;

  const sep = base.includes("?") ? "&" : "?";
  const url = `${base}${sep}action=lecturers`;

  try {
    const res = await fetch(url, { method: "GET", mode: "cors" });
    const json = await res.json();
    if (json.ok && Array.isArray(json.lecturers)) {
      lecturersCache = json.lecturers;
      isDataLoaded = true;
      console.log("✅ Kéo data thành công!", lecturersCache);
      refreshAllDropdowns();
    }
  } catch (err) {
    console.error("Lỗi tải danh sách GV:", err);
  }
}

// 2. Cập nhật lại dữ liệu cho các thẻ Select
function refreshAllDropdowns() {
  const fieldSelect = document.getElementById("bctt-field");
  const gvSelect = document.getElementById("bctt-sv");
  
  if (!fieldSelect) {
    // Cơ chế bám đuổi nếu HTML chưa kịp vẽ
    setTimeout(refreshAllDropdowns, 100);
    return;
  }

  const currentField = fieldSelect.dataset.saved || "";
  const currentGv = gvSelect ? gvSelect.dataset.saved : "";

  const uniqueFields = [...new Set(lecturersCache.map(g => g.linh_vuc).filter(Boolean))];

  fieldSelect.innerHTML = '<option value="">— Chọn Lĩnh vực —</option>' + 
    uniqueFields.map(f => `<option value="${escapeAttr(f)}" ${f === currentField ? 'selected' : ''}>${escapeHtml(f)}</option>`).join("");
  
  if (gvSelect) updateGvDropdown(currentField, currentGv);
}

// 3. Lọc Giảng viên theo Lĩnh vực (Có lưu Email Giảng viên)
function updateGvDropdown(fieldValue, selectedGv = "") {
  const gvSelect = document.getElementById("bctt-sv");
  if (!gvSelect) return;

  const filtered = lecturersCache.filter(g => String(g.linh_vuc || "").trim() === String(fieldValue || "").trim());
  
  gvSelect.innerHTML = '<option value="">— Chọn Giảng viên —</option>' + 
    filtered.map(g => `<option value="${escapeAttr(g.ho_ten)}" data-email="${escapeAttr(g.email)}" ${g.ho_ten === selectedGv ? 'selected' : ''}>${escapeHtml(g.ho_ten)}</option>`).join("");
}

fetchLecturersFromSheet();

// --- UI Helpers ---
function labelBctt(s) { const m = { none: "Chưa đăng ký", pending: "Chờ duyệt", approved: "Đã duyệt", rejected: "Không duyệt", passed: "Đạt" }; return m[s] || s; }
function badgeBctt(s) { if (s === "passed" || s === "approved") return "badge--ok"; if (s === "rejected") return "badge--no"; return "badge--wait"; }
function labelKltnProgress(d) { if (d.kltnFinalScore) return "Đã có điểm HĐ"; if (d.kltnFileRevised || d.revisionRequested) return "Đã nộp bản sửa"; if (d.kltnFile) return "Đã nộp KLTN"; if (d.kltnUnlocked) return "Đã đăng ký KLTN"; return "Chưa mở đăng ký KLTN"; }
function badgeKltnProgress(d) { if (d.kltnFinalScore) return "badge--ok"; if (d.kltnFileRevised || d.revisionRequested) return "badge--wait"; if (d.kltnFile) return "badge--wait"; if (d.kltnUnlocked) return "badge--wait"; return "badge--no"; }
function revisionStatus(d) { if (!d.kltnFinalScore) return "—"; if (d.revisionConfirmed) return "Đã xác nhận"; if (d.kltnFileRevised) return "Chờ xác nhận"; return "Chưa nộp bản sửa"; }

function fmtScore(v) {
  const s = String(v ?? "").trim();
  return s ? escapeHtml(s) : "—";
}

// --- HIỂN THỊ GIAO DIỆN CHÍNH ---
registerView("sv-register", (ctx) => {
  const d = loadUserData(ctx.email);
  const canKltn = canRegisterKltn(d);
  const initType = d.bcttStatus === "none" ? "bctt" : canKltn ? "kltn" : "bctt";
  const showKltnStatus =
    canKltn ||
    d.kltnStatus === "registered" ||
    String(d.kltnTopic || "").trim() !== "";

  const registeredKltn =
    d.kltnStatus === "registered" || String(d.kltnTopic || "").trim() !== "";
  const submittedMain = String(d.kltnFile || "").trim() !== "";

  if (isDataLoaded) setTimeout(refreshAllDropdowns, 50);

  const typeSelect = `
    <div class="field">
      <label for="dt-type">Loại đề tài</label>
      <select id="dt-type" name="dtType">
        <option value="bctt" ${initType === "bctt" ? "selected" : ""}>BCTT (báo cáo thực tập)</option>
        <option value="kltn" ${initType === "kltn" ? "selected" : ""} ${canKltn ? "" : "disabled"}>KLTN (khóa luận tốt nghiệp)</option>
      </select>
    </div>`;

  const bcttForm = `
    <form id="form-register-bctt" style="${initType === "bctt" ? "" : "display:none"}" class="form-grid">
      <div class="field">
        <label for="bctt-topic">Tên đề tài</label>
        <input id="bctt-topic" name="topic" type="text" value="${escapeHtml(d.bcttTopic)}" required />
      </div>
      <div class="field">
        <label for="bctt-field">Lĩnh vực</label>
        <select id="bctt-field" name="field" data-saved="${escapeAttr(d.bcttField)}" required>
          <option value="">Đang tải dữ liệu...</option>
        </select>
      </div>
      <div class="field">
        <label for="bctt-sv">Giảng viên hướng dẫn</label>
        <select id="bctt-sv" name="supervisor" data-saved="${escapeAttr(d.bcttSupervisor)}" required>
          <option value="">Chọn lĩnh vực trước</option>
        </select>
      </div>
      <div class="field">
        <label for="bctt-period">Đợt / thời gian thực tập</label>
        <input id="bctt-period" name="period" type="text" value="${escapeHtml(d.bcttPeriod)}" placeholder="VD: HK2 2025-2026" required/>
      </div>
      <div class="toolbar">
        <button type="submit" class="btn-sm primary">Gửi đăng ký BCTT</button>
      </div>
    </form>`;

  const kltnForm = `
    <form id="form-register-kltn" style="${initType === "kltn" ? "" : "display:none"}" class="form-grid">
      <div class="field">
        <label for="kltn-topic">Tên đề tài</label>
        <input id="kltn-topic" name="topic" type="text" value="${escapeHtml(d.kltnTopic)}" required />
      </div>
      <div class="field">
        <label for="kltn-field">Lĩnh vực</label>
        <input id="kltn-field" name="field" type="text" value="${escapeHtml(d.kltnField || d.bcttField)}" disabled />
      </div>
      <div class="field">
        <label for="kltn-sv">Giảng viên hướng dẫn</label>
        <input id="kltn-sv" name="supervisor" type="text" value="${escapeHtml(d.kltnSupervisor || d.bcttSupervisor)}" disabled />
      </div>
      <div class="field">
        <label for="kltn-slot">Đợt / thời gian bảo vệ</label>
        <input id="kltn-slot" name="slot" type="text" value="${escapeHtml(d.kltnSlot)}" required/>
      </div>
      <div class="toolbar">
        <button type="submit" class="btn-sm primary" ${canKltn ? "" : "disabled"}>Gửi đăng ký KLTN</button>
      </div>
    </form>`;

  return `
    <section>
      <div class="panel" style="margin-bottom:1rem">
        ${typeSelect}
        <div style="margin-top:1rem">${bcttForm}</div>
        <div style="margin-top:1rem">${kltnForm}</div>
      </div>
      ${
        showKltnStatus
          ? `
      <div class="panel" style="margin-top:1.25rem">
        <h3 style="margin-top:0">Trạng thái KLTN</h3>
        <p style="font-size:0.88rem;color:var(--color-text-muted);margin:0 0 1rem">
          Bài KLTN chính nộp tại mục <strong>Nộp bài / Báo cáo</strong>. Điểm do GV cập nhật; biên bản hội đồng do thư ký đăng (bạn xem/tải tại đây khi đã có).
        </p>
        <div class="table-wrap">
          <table class="data-table" style="max-width:720px">
            <tbody>
              <tr>
                <th scope="row" style="width:40%">Đăng ký KLTN</th>
                <td>${
                  registeredKltn
                    ? `<span class="badge badge--ok">Đã gửi đăng ký</span>`
                    : `<span class="badge badge--no">Chưa đăng ký</span>`
                }</td>
              </tr>
              <tr>
                <th scope="row">Nộp bài KLTN (file chính)</th>
                <td>${
                  submittedMain
                    ? `<span class="badge badge--ok">Đã nộp</span> <small style="color:var(--color-text-muted)">${escapeHtml(d.kltnFile)}</small>`
                    : `<span class="badge badge--wait">Chưa nộp</span>`
                }</td>
              </tr>
              <tr>
                <th scope="row">Điểm GVHD</th>
                <td>${fmtScore(d.kltnGvhdScore)}</td>
              </tr>
              <tr>
                <th scope="row">Điểm GVPB</th>
                <td>${fmtScore(d.kltnGvpbScore)}</td>
              </tr>
              <tr>
                <th scope="row">Điểm cuối (hội đồng)</th>
                <td>${fmtScore(d.kltnFinalScore)}</td>
              </tr>
              <tr>
                <th scope="row">Biên bản hội đồng (thư ký)</th>
                <td>${pdfLinksCell(d.councilMinutesFile, d.councilMinutesFileUrl, {
                  svEmail: ctx.email,
                  fileKey: "councilMinutesFile",
                  local: d.councilMinutesFileLocal === true,
                })}</td>
              </tr>
            </tbody>
          </table>
        </div>

        ${
          registeredKltn
            ? `
        <hr style="margin:1.25rem 0;border:none;border-top:1px solid var(--color-border)" />
        <h4 style="margin:0 0 0.75rem">Nộp thêm (sau bảo vệ / bổ sung)</h4>
        <div class="form-grid" style="max-width:560px">
          <div class="field">
            <label>File đã chỉnh sửa (PDF)</label>
            <input type="file" accept=".pdf,application/pdf" data-sv-file="kltnFileRevised" />
            <div style="margin-top:0.35rem;font-size:0.88rem">${pdfLinksCell(d.kltnFileRevised, d.kltnFileRevisedUrl, {
              svEmail: ctx.email,
              fileKey: "kltnFileRevised",
              local: d.kltnFileRevisedLocal === true,
            })}</div>
          </div>
          <div class="field">
            <label>Biên bản giải trình (PDF)</label>
            <input type="file" accept=".pdf,application/pdf" data-sv-file="kltnExplanationFile" />
            <div style="margin-top:0.35rem;font-size:0.88rem">${pdfLinksCell(d.kltnExplanationFile, d.kltnExplanationFileUrl, {
              svEmail: ctx.email,
              fileKey: "kltnExplanationFile",
              local: d.kltnExplanationFileLocal === true,
            })}</div>
          </div>
        </div>`
            : ""
        }
      </div>`
          : ""
      }
    </section>`;
});

// --- LẮNG NGHE SỰ KIỆN GIAO DIỆN ---
document.addEventListener("change", (e) => {
  const t = e.target;
  if (!(t instanceof HTMLInputElement) && !(t instanceof HTMLSelectElement)) return;

  if (t.id === "dt-type") {
    const type = t.value;
    document.getElementById("form-register-bctt").style.display = type === "bctt" ? "block" : "none";
    document.getElementById("form-register-kltn").style.display = type === "kltn" ? "block" : "none";
  }

  if (t.id === "bctt-field") updateGvDropdown(t.value, "");
});

// --- LẮNG NGHE SỰ KIỆN LƯU FORM ---
document.addEventListener("submit", (e) => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement)) return;
  const email = window.__DASHBOARD_EMAIL__;
  if (!email) return;

  if (form.id === "form-register-bctt") {
    e.preventDefault();
    const fd = new FormData(form);
    const d = loadUserData(email);
    
    // TRÍCH XUẤT EMAIL GIẢNG VIÊN ĐỂ LƯU VÀO SHEET
    const svSelect = document.getElementById("bctt-sv");
    const selectedOption = svSelect.options[svSelect.selectedIndex];
    const gvEmail = selectedOption ? selectedOption.getAttribute("data-email") || "" : "";

    const data = {
      ...d,
      bcttTopic: String(fd.get("topic") || "").trim(),
      bcttField: String(fd.get("field") || "").trim(),
      bcttSupervisor: String(fd.get("supervisor") || "").trim(),
      bcttSupervisorEmail: gvEmail, // LƯU EMAIL GIẢNG VIÊN VÀO ĐÂY ĐỂ GV THẤY ĐƯỢC
      bcttPeriod: String(fd.get("period") || "").trim(),
      bcttStatus: "pending",
      kltnUnlocked: false,
    };
    saveUserData(email, data);
    syncAfterBcttSubmit(email, data).catch(() => {});
    alert("Đã lưu đăng ký BCTT thành công.");
    location.reload(); 
    return;
  }
});
// --- LẮNG NGHE SỰ KIỆN LƯU FORM (Bản sửa lỗi thiếu KLTN) ---
document.addEventListener("submit", async (e) => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement)) return;
  
  const email = window.__DASHBOARD_EMAIL__;
  if (!email) return;

  // 1. XỬ LÝ ĐĂNG KÝ BCTT
  if (form.id === "form-register-bctt") {
    e.preventDefault();
    const fd = new FormData(form);
    const d = loadUserData(email);
    
    const svSelect = document.getElementById("bctt-sv");
    const selectedOption = svSelect.options[svSelect.selectedIndex];
    const gvEmail = selectedOption ? selectedOption.getAttribute("data-email") || "" : "";

    const data = {
      ...d,
      bcttTopic: String(fd.get("topic") || "").trim(),
      bcttField: String(fd.get("field") || "").trim(),
      bcttSupervisor: String(fd.get("supervisor") || "").trim(),
      bcttSupervisorEmail: gvEmail, 
      bcttPeriod: String(fd.get("period") || "").trim(),
      bcttStatus: "pending",
    };

    try {
      const btn = form.querySelector('button[type="submit"]');
      btn.textContent = "Đang gửi...";
      btn.disabled = true;

      saveUserData(email, data);
      await syncAfterBcttSubmit(email, data);
      
      alert("✅ Đã gửi đăng ký BCTT thành công!");
      location.reload(); 
    } catch (err) {
      alert("❌ Lỗi khi gửi dữ liệu BCTT!");
    }
  }

  // 2. XỬ LÝ ĐĂNG KÝ KLTN
  if (form.id === "form-register-kltn") {
    e.preventDefault();
    const fd = new FormData(form);
    const d = loadUserData(email);

    // KLTN thường lấy lại thông tin từ BCTT đã được duyệt
    const data = {
      ...d,
      kltnTopic: String(fd.get("topic") || "").trim(),
      kltnField: d.bcttField, // Lấy lại lĩnh vực từ BCTT
      kltnSupervisor: d.bcttSupervisor, // Lấy lại GVHD từ BCTT
      kltnSupervisorEmail: d.bcttSupervisorEmail, // Quan trọng để GV thấy bài
      kltnSlot: String(fd.get("slot") || "").trim(),
      kltnStatus: "registered", // Đánh dấu trạng thái đã đăng ký
    };

    try {
      const btn = form.querySelector('button[type="submit"]');
      btn.textContent = "Đang gửi...";
      btn.disabled = true;

      saveUserData(email, data);
      // Gọi hàm sync dành riêng cho KLTN (Đảm bảo file sheets-sync.js của bạn có hàm này)
      await syncAfterKltnSubmit(email, data);
      
      alert("✅ Chúc mừng! Bạn đã đăng ký Khóa luận Tốt nghiệp thành công.");
      location.reload();
    } catch (err) {
      console.error(err);
      alert("❌ Lỗi khi gửi dữ liệu KLTN!");
      btn.textContent = "Gửi đăng ký KLTN";
      btn.disabled = false;
    }
  }
});