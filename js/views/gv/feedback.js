import { registerView } from "../registry.js";
import { getAllStudents } from "../../data/student-list.js";
import { filterStudentsForGv } from "../../data/gv-filter.js";
import { escapeHtml, escapeAttr, idSafe, pdfLinksCell } from "../helpers.js";

registerView("gv-feedback", (ctx) => {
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
        <td>${pdfLinksCell(r.data.kltnExplanationFile, r.data.kltnExplanationFileUrl, { svEmail: r.email, fileKey: "kltnExplanationFile", local: r.data.kltnExplanationFileLocal === true })}</td>
        <td><input type="number" step="0.1" id="fb-gvhd-${idSafe(r.email)}" value="${escapeHtml(r.data.kltnGvhdScore)}" style="width:72px" /></td>
        <td><input type="number" step="0.1" id="fb-gvpb-${idSafe(r.email)}" value="${escapeHtml(r.data.kltnGvpbScore)}" style="width:72px" /></td>
        <td>
          <div class="fb-comment-cell">
            <button type="button" class="btn-sm" data-action="gv-gvpb-rubric-open" data-email="${escapeAttr(r.email)}">Bảng tiêu chí (TC1–TC10)</button>
            <textarea id="fb-cmt-${idSafe(r.email)}" rows="2" style="width:100%">${escapeHtml(r.data.gvFeedbackComment)}</textarea>
          </div>
        </td>
        <td><button type="button" class="btn-sm primary" data-action="gv-feedback-save" data-email="${escapeAttr(r.email)}">Lưu</button></td>
      </tr>`
    )
    .join("");

  const revRows = rows.filter((r) => r.data.kltnFileRevised);
  const revHtml = revRows
    .map(
      (r) => `
      <tr>
        <td>${escapeHtml(r.email)}</td>
        <td>${escapeHtml(r.data.kltnTopic)}</td>
        <td>${pdfLinksCell(r.data.kltnFileRevised, r.data.kltnFileRevisedUrl, { svEmail: r.email, fileKey: "kltnFileRevised", local: r.data.kltnFileRevisedLocal === true })}</td>
        <td>
          <button type="button" class="btn-sm primary" data-action="gv-revision-gvhd" data-email="${escapeAttr(r.email)}" data-approve="1">Đồng ý sửa</button>
          <button type="button" class="btn-sm" data-action="gv-revision-gvhd" data-email="${escapeAttr(r.email)}" data-approve="0">Không</button>
        </td>
      </tr>`
    )
    .join("");

  return `
    <section>
      <p style="font-size:0.9rem;color:var(--color-text-muted)">Nhận xét / câu hỏi và điểm (lưu local).</p>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>SV</th><th>Đề tài</th><th>File</th><th>Giải trình</th><th>Điểm GVHD</th><th>Điểm GVPB</th><th>Nhận xét</th><th></th>
            </tr>
          </thead>
          <tbody>${body || `<tr><td colspan="8">Chưa có đăng ký KLTN.</td></tr>`}</tbody>
        </table>
      </div>
      <h3 style="margin-top:1.5rem">GVHD — đồng ý chỉnh sửa sau bảo vệ</h3>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>SV</th><th>Đề tài</th><th>File sửa</th><th>Hành động</th></tr>
          </thead>
          <tbody>${revHtml || `<tr><td colspan="4">Chưa có bản sửa.</td></tr>`}</tbody>
        </table>
      </div>
    </section>`;
});
