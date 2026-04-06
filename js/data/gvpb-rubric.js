/** Chuẩn hoá cấu trúc rubric phản biện (10 tiêu chí + tổng). */
export function normalizeGvpbRubric(raw) {
  const criteriaIn = raw && Array.isArray(raw.criteria) ? raw.criteria : [];
  const criteria = Array.from({ length: 10 }, (_, i) => ({
    score: String(criteriaIn[i]?.score ?? ""),
    comment: String(criteriaIn[i]?.comment ?? ""),
  }));
  return { criteria, total: String(raw?.total ?? "") };
}
