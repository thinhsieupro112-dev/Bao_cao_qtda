import { registerView } from "../registry.js";
import { getAllStudents } from "../../data/student-list.js";
import { filterStudentsForGv } from "../../data/gv-filter.js";
import { escapeHtml, escapeAttr, idSafe, pdfLinksCell } from "../helpers.js";

registerView("gv-council", (ctx) => {
  const rows = filterStudentsForGv(ctx.email, getAllStudents()).filter(
    (r) => r.data.kltnTopic
  );

  const body = rows
    .map(
      (r) => `
      <tr>
        <td>${escapeHtml(r.email)}</td>
        <td>${escapeHtml(r.data.kltnTopic)}</td>
        <td>${pdfLinksCell(r.data.kltnFile, r.data.kltnFileUrl, { svEmail: r.email, fileKey: "kltnFile", local: r.data.kltnFileLocal === true })}</td>
        <td><input type="number" step="0.1" id="council-final-${idSafe(r.email)}" value="${escapeHtml(r.data.kltnFinalScore)}" style="width:80px" /></td>
        <td><button type="button" class="btn-sm primary" data-action="gv-council-save" data-email="${escapeAttr(r.email)}">Lưu điểm</button></td>
      </tr>`
    )
    .join("");

  return `
    <section>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>SV</th><th>Đề tài</th><th>File</th><th>Điểm HĐ</th><th></th></tr>
          </thead>
          <tbody>${body || `<tr><td colspan="5">Chưa có dữ liệu.</td></tr>`}</tbody>
        </table>
      </div>
    </section>`;
});
