import { registerView } from "../registry.js";
import { loadUserData } from "../../data/store.js";
import { escapeHtml } from "../helpers.js";

registerView("sv-general", (ctx) => {
  const d = loadUserData(ctx.email);
  const firstTime = !d.studentName || !d.studentId;
  const btnLabel = firstTime ? "Đăng ký thông tin" : "Cập nhật thông tin";
  return `
    <section>
      <div class="panel">
        <p><strong>Email đăng nhập:</strong> ${escapeHtml(ctx.email)}</p>
        <p><strong>Họ tên:</strong> ${d.studentName ? escapeHtml(d.studentName) : "—"}</p>
        <p><strong>MSSV:</strong> ${d.studentId ? escapeHtml(d.studentId) : "—"}</p>
        <p><strong>Điện thoại:</strong> ${d.phone ? escapeHtml(d.phone) : "—"}</p>
        <p style="margin: 0.75rem 0 0.25rem">
          <button type="button" class="btn-sm primary" data-action="sv-account-toggle">${btnLabel}</button>
        </p>
        <div id="sv-account-form-inline" style="display:none;margin-top:1rem">
          <form id="form-sv-account" class="form-grid" style="max-width:520px">
            <div class="field">
              <label for="studentName">Họ và tên</label>
              <input id="studentName" name="studentName" type="text" value="${escapeHtml(d.studentName)}" required />
            </div>
            <div class="field">
              <label for="studentId">MSSV</label>
              <input id="studentId" name="studentId" type="text" value="${escapeHtml(d.studentId)}" required />
            </div>
            <div class="field">
              <label for="phone">Điện thoại</label>
              <input id="phone" name="phone" type="text" value="${escapeHtml(d.phone)}" placeholder="VD: 09xxxxxxxx" />
            </div>
            <div class="toolbar">
              <button type="submit" class="btn-sm primary">Lưu thông tin</button>
            </div>
          </form>
        </div>
        <p style="color:var(--color-text-muted);font-size:0.9rem;margin-top:0.75rem">
          Hoàn thành thông tin để hệ thống sử dụng cho BCTT/KLTN.
        </p>
      </div>
    </section>`;
});
