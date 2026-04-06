import { registerView } from "../registry.js";
import { getAllStudents } from "../../data/student-list.js";
import { filterStudentsForGv } from "../../data/gv-filter.js";
import { escapeHtml, escapeAttr, idSafe, pdfLinksCell } from "../helpers.js";

registerView("gv-secretary", (ctx) => {
  const rows = filterStudentsForGv(ctx.email, getAllStudents()).filter(
    (r) => r.data.kltnTopic
  );

  const body = rows
    .map(
      (r) => `
      <tr>
        <td>${escapeHtml(r.email)}</td>
        <td>${escapeHtml(r.data.kltnTopic)}</td>
        <td>${escapeHtml(r.data.kltnGvhdScore || "—")}</td>
        <td>${escapeHtml(r.data.kltnGvpbScore || "—")}</td>
        <td>${escapeHtml(r.data.kltnFinalScore || "—")}</td>
        <td>
          <div style="display:flex;flex-direction:column;gap:0.4rem">
            <input
              type="file"
              accept=".pdf,application/pdf"
              id="minutes-${idSafe(r.email)}"
            />
            <button
              type="button"
              class="btn-sm primary"
              data-action="gv-minutes-save"
              data-email="${escapeAttr(r.email)}"
            >
              Lưu biên bản
            </button>
            <div style="margin-top:0.25rem">${pdfLinksCell(r.data.councilMinutesFile, r.data.councilMinutesFileUrl, { svEmail: r.email, fileKey: "councilMinutesFile", local: r.data.councilMinutesFileLocal === true })}</div>
          </div>
        </td>
      </tr>`
    )
    .join("");

  return `
    <section>
      <p style="font-size:0.9rem;color:var(--color-text-muted)">Tổng hợp điểm các thành viên; nút biên bản mở mẫu (bổ sung PDF sau).</p>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>SV</th><th>Đề tài</th><th>GVHD</th><th>GVPB</th><th>Cuối</th><th>Biên bản</th></tr>
          </thead>
          <tbody>${body || `<tr><td colspan="6">Chưa có dữ liệu.</td></tr>`}</tbody>
        </table>
      </div>
    </section>`;
});
