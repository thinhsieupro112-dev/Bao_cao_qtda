import { registerView } from "../registry.js";
import { getAllStudents } from "../../data/student-list.js";
import { filterStudentsForGv } from "../../data/gv-filter.js";
import { escapeHtml, escapeAttr, idSafe, bcttFilesBlockHtml, pdfLinksCell } from "../helpers.js";
import { APPS_SCRIPT_WEB_APP_URL } from "../../config.js";

registerView("gv-guide", (ctx) => {
  // Lấy danh sách SV của GV này
  const rows = filterStudentsForGv(ctx.email, getAllStudents());
  
  // Phân loại sinh viên
  const pending = rows.filter((r) => r.data.bcttStatus === "pending");
  const approved = rows.filter((r) => r.data.bcttStatus === "approved" || r.data.bcttStatus === "passed"); // DANH SÁCH ĐÃ DUYỆT
  const withKltnFile = rows.filter((r) => r.data.kltnFile);

  // 1. Bảng chờ duyệt
  const rowsHtml = pending
    .map(
      (r) => `
      <tr>
        <td><input type="checkbox" name="gv-bctt-sel" value="${escapeAttr(r.email)}" /></td>
        <td>${escapeHtml(r.email)}</td>
        <td><input type="text" id="topic-${idSafe(r.email)}" value="${escapeHtml(r.data.bcttTopic)}" style="min-width:200px" /></td>
        <td>${escapeHtml(r.data.bcttField)}</td>
        <td>${escapeHtml(r.data.bcttSupervisor)}</td>
        <td>${bcttFilesBlockHtml(r.data, r.email)}</td>
        <td>
          <button type="button" class="btn-sm primary" data-action="gv-bctt-approve" data-email="${escapeAttr(r.email)}">Đồng ý</button>
          <button type="button" class="btn-sm" data-action="gv-bctt-reject" data-email="${escapeAttr(r.email)}">Từ chối</button>
        </td>
      </tr>`
    )
    .join("");

  // 2. BẢNG MỚI: Danh sách đã duyệt
  const approvedHtml = approved
    .map(
      (r) => `
      <tr>
        <td>${escapeHtml(r.email)}</td>
        <td>${escapeHtml(r.data.bcttTopic)}</td>
        <td>${escapeHtml(r.data.bcttField)}</td>
        <td>${bcttFilesBlockHtml(r.data, r.email)}</td>
        <td><span class="badge badge--ok">Đã duyệt</span></td>
      </tr>`
    )
    .join("");

  // 3. Bảng nộp KLTN (Turnitin)
  const turnHtml = withKltnFile
    .map(
      (r) => `
      <tr>
        <td>${escapeHtml(r.email)}</td>
        <td>${escapeHtml(r.data.kltnTopic)}</td>
        <td>${pdfLinksCell(r.data.kltnFile, r.data.kltnFileUrl, { svEmail: r.email, fileKey: "kltnFile", local: r.data.kltnFileLocal === true })}</td>
        <td>
          <input type="text" id="turnitin-${idSafe(r.email)}" placeholder="Tên file Turnitin" value="${escapeHtml(r.data.turnitinFile || '')}" style="min-width:160px" />
          <button type="button" class="btn-sm primary" data-action="gv-turnitin-save" data-email="${escapeAttr(r.email)}">Lưu</button>
        </td>
      </tr>`
    )
    .join("");

  // VẼ GIAO DIỆN
  return `
    <section>
      <p style="font-size:0.9rem;color:var(--color-text-muted)">Sửa tên đề tài trong ô, chọn nhiều dòng rồi <strong>Đồng ý hàng loạt</strong>. Đồng ý = SV được coi là đạt BCTT và mở KLTN.</p>
      
      <div class="toolbar">
        <button type="button" class="btn-sm primary" data-action="gv-bctt-batch-approve">Đồng ý đã chọn</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th></th><th>Email SV</th><th>Đề tài</th><th>Lĩnh vực</th><th>GVHD</th><th>File PDF BCTT</th><th>Hành động</th>
            </tr>
          </thead>
          <tbody>${rowsHtml || `<tr><td colspan="7">Không có SV chờ duyệt.</td></tr>`}</tbody>
        </table>
      </div>

      <h3 style="margin-top:2rem">Danh sách đề tài ĐÃ DUYỆT</h3>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Email SV</th><th>Đề tài</th><th>Lĩnh vực</th><th>File PDF BCTT</th><th>Trạng thái</th></tr>
          </thead>
          <tbody>${approvedHtml || `<tr><td colspan="5">Chưa có SV nào được duyệt.</td></tr>`}</tbody>
        </table>
      </div>

      <h3 style="margin-top:2rem">Sau hạn nộp KLTN — Turnitin</h3>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Email</th><th>Đề tài KLTN</th><th>File SV</th><th>Turnitin</th></tr>
          </thead>
          <tbody>${turnHtml || `<tr><td colspan="4">Chưa có SV nộp file KLTN.</td></tr>`}</tbody>
        </table>
      </div>
    </section>`;
});


// --- XỬ LÝ SỰ KIỆN NÚT BẤM CỦA GIẢNG VIÊN ---
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const action = btn.getAttribute("data-action");
  const svEmail = btn.getAttribute("data-email");

  if (action === "gv-bctt-approve") {
    if (!confirm(`Bạn có chắc muốn duyệt đề tài cho sinh viên ${svEmail}?`)) return;
    
    // Lấy tên đề tài nếu GV có chỉnh sửa trong ô text
    const topicInput = document.getElementById(`topic-${svEmail.replace(/[@.]/g, "_")}`);
    const updatedTopic = topicInput ? topicInput.value : "";

    // Gửi lệnh cập nhật lên Google Sheets
    await updateStudentDataFromGv(svEmail, {
      bcttStatus: "approved", 
      bcttTopic: updatedTopic,
      kltnUnlocked: true // 
    });

    alert("Đã duyệt thành công! Sinh viên này hiện có thể đăng ký KLTN.");
    location.reload(); 
  }

  // 2. CHỨC NĂNG: GV TỪ CHỐI ĐỀ TÀI BCTT
  if (action === "gv-bctt-reject") {
    if (!confirm(`Từ chối đề tài của sinh viên ${svEmail}?`)) return;
    
    await updateStudentDataFromGv(svEmail, {
      bcttStatus: "rejected"
    });

    alert("Đã từ chối đề tài.");
    location.reload();
  }

  // 3. CHỨC NĂNG: LƯU TÊN FILE/LINK TURNITIN
  if (action === "gv-turnitin-save") {
    const turnitinInput = document.getElementById(`turnitin-${svEmail.replace(/[@.]/g, "_")}`);
    if (!turnitinInput || !turnitinInput.value.trim()) {
      return alert("Vui lòng nhập thông tin Turnitin trước khi lưu!");
    }

    await updateStudentDataFromGv(svEmail, {
      turnitinFile: turnitinInput.value.trim()
    });

    alert("Đã lưu thông tin Turnitin thành công!");
  }
});

/**
 * Hàm hỗ trợ: Gọi API lên Google Sheets để cập nhật dữ liệu cho 1 sinh viên bất kỳ
 */
async function updateStudentDataFromGv(targetEmail, partialData) {
  const base = String(APPS_SCRIPT_WEB_APP_URL || "").trim();
  if (!base) return alert("Thiếu cấu hình URL API");

  // Lấy dữ liệu hiện tại của sinh viên đó từ cache (đã load khi hiển thị bảng)
  const { getAllStudents } = await import("../../data/student-list.js");
  const allStudents = getAllStudents();
  const studentInfo = allStudents.find(s => s.email === targetEmail);
  
  if (!studentInfo) return alert("Không tìm thấy thông tin sinh viên!");

  // Trộn dữ liệu cũ và dữ liệu mới GV vừa duyệt
  const updatedData = { ...studentInfo.data, ...partialData };

  // Đẩy lên Google Sheets thông qua action saveUserData
  try {
    const res = await fetch(base, {
      method: "POST",
      body: JSON.stringify({
        action: "saveUserData",
        email: targetEmail,
        data: updatedData
      })
    });
    const json = await res.json();
    if (!json.ok) console.error("Lỗi cập nhật:", json.error);
  } catch (err) {
    console.error("Lỗi mạng:", err);
  }
}