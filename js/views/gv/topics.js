import { registerView } from "../registry.js";
import { getTopicSuggestions } from "../../data/tbm-store.js";
import { escapeHtml } from "../helpers.js";

registerView("gv-topics", () => {
  const topics = getTopicSuggestions();
  const list = topics
    .map((t) => `<li>${escapeHtml(t.text)} <small style="color:var(--color-text-muted)">${escapeHtml(t.at)}</small></li>`)
    .join("");

  return `
    <section>
      <div class="field" style="max-width:520px">
        <label for="gv-topic-input">Ý đề tài mới</label>
        <div class="toolbar" style="align-items:flex-end">
          <input id="gv-topic-input" type="text" style="flex:1;min-width:200px;padding:0.5rem;border:1px solid var(--color-border);border-radius:8px" placeholder="Nhập đề xuất..." />
          <button type="button" class="btn-sm primary" data-action="gv-topic-add">Thêm</button>
        </div>
      </div>
      <h3>Danh sách đề xuất</h3>
      <ul>${list || "<li>Chưa có đề xuất.</li>"}</ul>
    </section>`;
});
