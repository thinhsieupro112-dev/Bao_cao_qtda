/**
 * Chỉ hiển thị sinh viên thuộc đúng giảng viên đang đăng nhập
 * bằng cách so khớp email giảng viên.
 */
export function filterStudentsForGv(gvEmail, rows) {
  const currentEmail = String(gvEmail || "").trim().toLowerCase();

  if (!currentEmail) return [];

  return (Array.isArray(rows) ? rows : []).filter((r) => {
    const data = r && r.data ? r.data : {};

    const bcttEmail = String(data.bcttSupervisorEmail || "")
      .trim()
      .toLowerCase();

    const kltnEmail = String(data.kltnSupervisorEmail || "")
      .trim()
      .toLowerCase();

    return bcttEmail === currentEmail || kltnEmail === currentEmail;
  });
}