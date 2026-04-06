import { registerView } from "../registry.js";
import { getAllStudents } from "../../data/student-list.js";
import { filterStudentsForGv } from "../../data/gv-filter.js";
import { escapeHtml, escapeAttr, pdfLinksCell } from "../helpers.js";

registerView("gv-chair", (ctx) => {
  const rows = filterStudentsForGv(ctx.email, getAllStudents()).filter(
    (r) => r.data.kltnFileRevised
  );

  const body = rows
    .map(
      (r) => `
      <tr>
        <td>${escapeHtml(r.email)}</td>
        <td>${escapeHtml(r.data.kltnTopic)}</td>
        <td>${pdfLinksCell(r.data.kltnFileRevised, r.data.kltnFileRevisedUrl, { svEmail: r.email, fileKey: "kltnFileRevised", local: r.data.kltnFileRevisedLocal === true })}</td>
        <td>${r.data.revisionGvhdApproved ? "✓" : "—"}</td>
        <td>
          <button type="button" class="btn-sm primary" data-action="gv-revision-chair" data-email="${escapeAttr(r.email)}" data-approve="1" ${r.data.revisionChairApproved ? "disabled" : ""}>Duyệt chỉnh sửa</button>
          <button type="button" class="btn-sm" data-action="gv-revision-chair" data-email="${escapeAttr(r.email)}" data-approve="0">Từ chối</button>
        </td>
      </tr>`
    )
    .join("");

  return `
    <section>
      <p style="font-size:0.9rem;color:var(--color-text-muted)">Chỉ duyệt sau khi GVHD đã đồng ý.</p>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>SV</th><th>Đề tài</th><th>File sửa</th><th>GVHD</th><th>Chủ tịch</th></tr>
          </thead>
          <tbody>${body || `<tr><td colspan="5">Chưa có SV nộp bản sửa.</td></tr>`}</tbody>
        </table>
      </div>
    </section>`;
});
