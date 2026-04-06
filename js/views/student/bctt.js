import { registerView } from "../registry.js";
import { loadUserData, saveUserData } from "../../data/store.js";
import { syncAfterBcttSubmit } from "../../data/sheets-sync.js";
import { escapeHtml, escapeAttr } from "../helpers.js";
import { APPS_SCRIPT_WEB_APP_URL } from "../../config.js";

// Biến lưu trữ dữ liệu giảng viên lấy từ database
let lecturersCache = [];
let isDataLoaded = false;

/**
 * Hàm lấy danh sách giảng viên từ Google Sheets
 */
async function fetchLecturers() {
  try {
    const res = await fetch(`${APPS_SCRIPT_WEB_APP_URL}?action=lecturers`);
    const json = await res.json();
    if (json.ok) {
      lecturersCache = json.lecturers;
      isDataLoaded = true;
      // Cập nhật giao diện nếu đang ở trang BCTT
      refreshBcttDropdowns();
    }
  } catch (err) {
    console.error("Không thể tải danh sách giảng viên:", err);
  }
}

/**
 * Cập nhật danh sách Lĩnh vực và GV dựa trên data từ database
 */
function refreshBcttDropdowns() {
  const fieldSelect = document.getElementById("bctt-field");
  if (!fieldSelect) return;

  const currentField = fieldSelect.dataset.savedValue || "";
  
  // Tự động lấy danh sách Lĩnh vực không trùng lặp từ database
  const fields = [...new Set(lecturersCache.map(g => g.linh_vuc).filter(Boolean))];
  
  fieldSelect.innerHTML = '<option value="">— Chọn Lĩnh vực —</option>' + 
    fields.map(f => `<option value="${escapeAttr(f)}" ${f === currentField ? 'selected' : ''}>${escapeHtml(f)}</option>`).join("");

  // Nếu đã có lĩnh vực được chọn trước đó, cập nhật luôn list GV
  if (currentField) {
    updateGvSelect(currentField);
  }
}

function updateGvSelect(fieldValue) {
  const gvSelect = document.getElementById("bctt-sv");
  if (!gvSelect) return;

  const savedGv = gvSelect.dataset.savedGv || "";

  // Lọc giảng viên theo lĩnh vực từ lecturersCache
  const filtered = lecturersCache.filter(g => g.linh_vuc === fieldValue);
  
  gvSelect.innerHTML = '<option value="">— Chọn Giảng viên —</option>' + 
    filtered.map(g => `<option value="${escapeAttr(g.ho_ten)}" ${g.ho_ten === savedGv ? 'selected' : ''}>${escapeHtml(g.ho_ten)}</option>`).join("");
}

// Gọi lấy dữ liệu ngay khi load file
fetchLecturers();

registerView("sv-bctt", (ctx) => {
  const d = loadUserData(ctx.email);

  // Sau khi render xong HTML, đợi một chút để DOM sẵn sàng rồi đổ data vào dropdown
  setTimeout(refreshBcttDropdowns, 100);

  return `
    <section>
      <p style="color:var(--color-text-muted);font-size:0.9rem">Hoàn thành BCTT trước khi đăng ký KLTN.</p>
      
      <form id="form-bctt" class="form-grid" style="max-width:560px;margin-top:1rem">
        <div class="field form-grid cols-2">
          <div>
            <label for="bctt-topic">Tên đề tài</label>
            <input id="bctt-topic" name="topic" type="text" value="${escapeHtml(d.bcttTopic)}" required />
          </div>
          <div>
            <label for="bctt-field">Lĩnh vực</label>
            <select id="bctt-field" name="field" data-saved-value="${escapeAttr(d.bcttField)}" required>
              <option value="">Đang tải...</option>
            </select>
          </div>
        </div>
        
        <div class="field">
          <label for="bctt-sv">Giảng viên hướng dẫn</label>
          <select id="bctt-sv" name="supervisor" data-saved-gv="${escapeAttr(d.bcttSupervisor)}" required>
            <option value="">Chọn lĩnh vực trước</option>
          </select>
        </div>

        <div class="field">
          <label for="bctt-period">Thời gian thực tập</label>
          <input id="bctt-period" name="period" type="text" placeholder="VD: HK2 2025-2026" value="${escapeHtml(d.bcttPeriod)}" required />
        </div>
        
        <div class="toolbar">
          <button type="submit" class="btn-sm primary">Gửi đăng ký</button>
        </div>
      </form>

      <hr style="margin:1.5rem 0;border:none;border-top:1px solid var(--color-border)" />
      <h3>Nộp file (PDF)</h3>
      <div class="form-grid" style="max-width:560px">
        <div class="field">
          <label>Báo cáo BCTT</label>
          <input type="file" accept=".pdf,application/pdf" data-sv-file="bcttReportFile" />
          <small>${escapeHtml(d.bcttReportFile) || "Chưa có"}</small>
        </div>
        <div class="field">
          <label>Phiếu xác nhận thực tập</label>
          <input type="file" accept=".pdf,application/pdf" data-sv-file="bcttConfirmFile" />
          <small>${escapeHtml(d.bcttConfirmFile) || "Chưa có"}</small>
        </div>
      </div>
    </section>`;
});

// Xử lý sự kiện thay đổi Lĩnh vực để lọc GV
document.addEventListener("change", (e) => {
  if (e.target && e.target.id === "bctt-field") {
    updateGvSelect(e.target.value);
  }
});

// Xử lý Gửi form đăng ký
if (form.id === "form-register-bctt") {
    e.preventDefault();
    const fd = new FormData(form);
    const d = loadUserData(email);
    
    // THÊM 3 DÒNG NÀY ĐỂ LẤY EMAIL GIẢNG VIÊN ĐÃ CHỌN
    const svSelect = document.getElementById("bctt-sv");
    const selectedOption = svSelect.options[svSelect.selectedIndex];
    const gvEmail = selectedOption.getAttribute("data-email") || "";

    const data = {
      ...d,
      bcttTopic: String(fd.get("topic") || "").trim(),
      bcttField: String(fd.get("field") || "").trim(),
      bcttSupervisor: String(fd.get("supervisor") || "").trim(),
      bcttSupervisorEmail: gvEmail, // LƯU EMAIL GIẢNG VIÊN VÀO ĐÂY
      bcttPeriod: String(fd.get("period") || "").trim(),
      bcttStatus: "pending",
      kltnUnlocked: false,
    };
    
    saveUserData(email, data);
    syncAfterBcttSubmit(email, data).catch(() => {});
    alert("Đã lưu đăng ký BCTT thành công.");
    location.reload(); 
    return;
};