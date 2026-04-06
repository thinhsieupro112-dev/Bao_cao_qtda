import { GV_LIST } from "../config.js";

const SLOTS_KEY = "bctt_kltn_gv_slots";
const TOPICS_KEY = "bctt_kltn_topic_suggestions";

function defaultSlots() {
  return GV_LIST.map((name) => ({
    name,
    capacity: 5,
    approved: false,
  }));
}

export function getGvSlots() {
  try {
    const raw = localStorage.getItem(SLOTS_KEY);
    if (!raw) return defaultSlots();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) && arr.length ? arr : defaultSlots();
  } catch {
    return defaultSlots();
  }
}

/**
 * Hàng hiển thị trang TBM slot: ưu tiên GV từ Sheet (__REAL_GV_FULL_DATA__) cùng bộ môn, gộp hạn ngạch local.
 */
export function getGvSlotRowsForTbm(tbmField) {
  const sheetGvs =
    (typeof window !== "undefined" && window.__REAL_GV_FULL_DATA__) || [];
  const field = String(tbmField || "").trim();
  const filtered = field
    ? sheetGvs.filter((g) => String(g.linh_vuc || "").trim() === field)
    : sheetGvs;
  const stored = getGvSlots();
  if (filtered.length) {
    return filtered.map((g) => {
      const name = String(g.ho_ten || g.name || "").trim();
      const s = stored.find((x) => x.name === name);
      return s || { name, capacity: 5, approved: false };
    });
  }
  return stored.length ? stored : defaultSlots();
}

export function saveGvSlots(slots) {
  localStorage.setItem(SLOTS_KEY, JSON.stringify(slots));
}

export function getTopicSuggestions() {
  try {
    const raw = localStorage.getItem(TOPICS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addTopicSuggestion(text) {
  const arr = getTopicSuggestions();
  arr.push({ text, at: new Date().toISOString() });
  localStorage.setItem(TOPICS_KEY, JSON.stringify(arr));
}
