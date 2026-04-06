import { registerView } from "../registry.js";
import { getAllStudents } from "../../data/student-list.js";
import { APPS_SCRIPT_WEB_APP_URL } from "../../config.js";
import { escapeHtml, escapeAttr } from "../helpers.js";

/**
 * Hàm tạo danh sách <option> Giảng viên (Đã lọc theo bộ môn)
 */
function getGvOptions(selectedName = "", tbmField = "", placeholder = "— Chọn GV —") {
  const allGvData = window.__REAL_GV_FULL_DATA__ || [];
  
  // Lọc GV cùng bộ môn với TBM
  const filteredGvs = allGvData.filter(gv => gv.linh_vuc === tbmField);

  if (allGvData.length === 0) return '<option value="">(Đang tải...)</option>';
  if (filteredGvs.length === 0) return '<option value="">(Không có GV)</option>';
  
  return `<option value="">${placeholder}</option>` + 
    filteredGvs.map(gv => `
      <option value="${escapeAttr(gv.ho_ten)}" ${gv.ho_ten === selectedName ? 'selected' : ''}>
        ${escapeHtml(gv.ho_ten)}
      </option>
    `).join("");
}

registerView("tbm-assign-hd", (ctx) => {
  // Lấy bộ môn của TBM đang đăng nhập
  const tbmField = ctx.linh_vuc || ""; 
  
  // Lọc sinh viên cùng bộ môn và đã có đề tài KLTN
  const allStudents = getAllStudents();
  const rows = allStudents.filter((r) => {
    if (!r.data.kltnTopic) return false;
    const svField = (r.data.kltnField || r.data.bcttField || "").trim();
    if (!tbmField) return true;
    return svField === tbmField;
  });

  // Cơ chế bám đuổi: Đợi data từ Google Sheet tải về rồi bơm vào các ô Select
  if (!window.__REAL_GV_FULL_DATA__ || window.__REAL_GV_FULL_DATA__.length === 0) {
    setTimeout(() => {
      document.querySelectorAll('select[data-type="gv-hd-select"]').forEach(sel => {
        const saved = sel.dataset.saved || "";
        const ph = sel.dataset.placeholder || "— Chọn GV —";
        sel.innerHTML = getGvOptions(saved, tbmField, ph);
      });
    }, 1000);
  }

  const body = rows.map((r) => {
    const safeId = r.email.replace(/[@.]/g, "_");
    
    // Lấy data đã lưu trước đó (nếu có)
    const councilName = r.data.defenseCouncil || "";
    const savedChair = r.data.councilChair || "";
    const savedSec = r.data.committeeSecretary || "";

    return `
      <tr>
        <td>
          <strong>${escapeHtml(r.email)}</strong><br/>
          <span style="font-size:0.85em; color:var(--color-text-muted);">${escapeHtml(r.data.kltnTopic)}</span>
        </td>
        <td>${escapeHtml(r.data.kltnSupervisor)}</td>
        <td>${escapeHtml(r.data.gvpbName || r.data.kltnReviewerEmail || "Chưa có GVPB")}</td>
        <td>
          <input type="text" id="hd-name-${safeId}" value="${escapeAttr(councilName)}" placeholder="VD: HĐ 01" style="width: 80px; padding: 4px; border: 1px solid #ccc; border-radius: 4px;" />
        </td>
        <td>
          <select id="hd-chair-${safeId}" data-type="gv-hd-select" data-saved="${escapeAttr(savedChair)}" data-placeholder="— Chủ tịch —" style="margin-bottom: 6px; width: 100%; padding:4px;">
            ${getGvOptions(savedChair, tbmField, "— Chủ tịch —")}
          </select><br/>
          <select id="hd-sec-${safeId}" data-type="gv-hd-select" data-saved="${escapeAttr(savedSec)}" data-placeholder="— Thư ký —" style="width: 100%; padding:4px;">
            ${getGvOptions(savedSec, tbmField, "— Thư ký —")}
          </select>
        </td>
        <td style="text-align:center;">
          <button type="button" class="btn-sm primary" data-action="tbm-save-hd" data-email="${escapeAttr(r.email)}">Lưu HĐ</button>
        </td>
      </tr>`;
  }).join("");

  return `
    <section>
      <p style="font-size:0.85rem; color:var(--color-text-muted); margin-bottom:1rem;">Nhập Tên Hội đồng và phân vai trò Chủ tịch, Thư ký cho từng Sinh viên. Dữ liệu sẽ tự động chuyển về màn hình của các Giảng viên tương ứng.</p>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Sinh viên & Đề tài</th><th>GVHD</th><th>GVPB</th><th>Tên HĐ</th><th>Phân vai trò</th><th>Hành động</th></tr>
          </thead>
          <tbody>${body || `<tr><td colspan="6" style="text-align:center">${tbmField ? `Không có sinh viên thuộc bộ môn ${escapeHtml(tbmField)}.` : "Không có sinh viên KLTN hoặc thiếu linh_vuc TBM trên Sheet."}</td></tr>`}</tbody>
        </table>
      </div>
    </section>`;
});

// Xử lý sự kiện bấm Lưu
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action='tbm-save-hd']");
  if (!btn) return;

  const svEmail = btn.getAttribute("data-email");
  const safeId = svEmail.replace(/[@.]/g, "_");

  // Lấy dữ liệu TBM vừa nhập
  const hdName = document.getElementById(`hd-name-${safeId}`)?.value.trim() || "";
  const hdChair = document.getElementById(`hd-chair-${safeId}`)?.value.trim() || "";
  const hdSec = document.getElementById(`hd-sec-${safeId}`)?.value.trim() || "";

  if (!hdName || !hdChair || !hdSec) {
    return alert("⚠️ Vui lòng nhập Tên HĐ và chọn đầy đủ Chủ tịch, Thư ký!");
  }

  btn.textContent = "Đang lưu...";
  btn.disabled = true;

  try {
    const { getAllStudents } = await import("../../data/student-list.js");
    const { applyRemoteUserSnapshot } = await import("../../data/store.js");
    const studentInfo = getAllStudents().find((s) => s.email === svEmail);

    if (studentInfo) {
      const base = String(APPS_SCRIPT_WEB_APP_URL || "").trim();

      const updatedData = {
        ...studentInfo.data,
        defenseCouncil: hdName,
        councilChair: hdChair,
        committeeSecretary: hdSec,
      };

      const res = await fetch(base, {
        method: "POST",
        headers: { "Content-Type": "application/json;charset=UTF-8" },
        body: JSON.stringify({
          action: "saveUserData",
          email: svEmail,
          data: updatedData,
        }),
      });

      const json = await res.json();
      if (json.ok) {
        applyRemoteUserSnapshot(svEmail, {
          defenseCouncil: hdName,
          councilChair: hdChair,
          committeeSecretary: hdSec,
        });
        alert("✅ Đã lưu phân công Hội đồng thành công!");
        location.reload();
        return;
      }
      alert(json.error || "Sheet từ chối lưu.");
    }
  } catch (err) {
    alert("❌ Lỗi mạng khi lưu dữ liệu!");
  } finally {
    btn.textContent = "Lưu HĐ";
    btn.disabled = false;
  }
});