import * as XLSX from "xlsx";

export type ParsedProduct = {
  row_no: number | null;
  category: string;
  code: string;
  color: string | null;
  thickness: number | null;
  release_force: string | null;
  release_tolerance: string | null;
  residual_adhesion: string | null;
  tack_force: string | null;
  tack_tolerance: string | null;
  characteristics: string | null;
  details: string | null;
};

const clean = (v: unknown) => {
  if (v === undefined || v === null) return "";
  return String(v).replace(/\u00a0/g, " ").trim();
};
const normalized = (v: unknown) => clean(v).replace(/\s+/g, "").toLowerCase();
const numberOrNull = (v: unknown) => {
  const s = clean(v);
  if (!s) return null;
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
};

export async function parseProductWorkbook(file: File): Promise<{
  products: ParsedProduct[];
  sheetName: string;
  warnings: string[];
}> {
  const bytes = await file.arrayBuffer();
  const workbook = XLSX.read(bytes, { type: "array", cellDates: false });
  if (!workbook.SheetNames.length) throw new Error("엑셀 파일에 시트가 없습니다.");

  let chosen: XLSX.WorkSheet | undefined;
  let headerRow = -1;
  let sheetName = "";

  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "" });
    const idx = rows.findIndex((row) => {
      const cells = (row as unknown[]).map(normalized);
      return cells.includes("분류") && cells.includes("code");
    });
    if (idx >= 0) {
      chosen = sheet;
      headerRow = idx;
      sheetName = name;
      break;
    }
  }
  if (!chosen || headerRow < 0) {
    throw new Error("제품 데이터 헤더(분류, CODE)를 찾지 못했습니다. 기준 엑셀의 열 구성을 유지해 주세요.");
  }

  const rows = XLSX.utils.sheet_to_json<unknown[]>(chosen, {
    header: 1, range: headerRow, defval: "", blankrows: false
  });
  const headers = (rows[0] as unknown[]).map(normalized);
  const findCol = (...names: string[]) => headers.findIndex((h) => names.includes(h));
  const col = {
    row: findCol("no.", "no", "번호"),
    category: findCol("분류"),
    code: findCol("code"),
    color: findCol("색상"),
    thickness: findCol("두께(㎛)", "두께(μm)", "두께(um)"),
    release: findCol("이형력(gf/25mm)"),
    releaseTol: findCol("이형력(공차)(gf/25mm)"),
    residual: findCol("잔류점착률(%)"),
    tack: findCol("점착력(gf/25mm)"),
    tackTol: findCol("점착력(공차)(gf/25mm)"),
    characteristics: findCol("특성"),
    details: findCol("상세")
  };
  const required = ["category", "code", "thickness"] as const;
  for (const key of required) {
    if (col[key] < 0) throw new Error(`필수 열을 찾지 못했습니다: ${key}`);
  }

  const products: ParsedProduct[] = [];
  const warnings: string[] = [];
  const codeRows = new Map<string, number[]>();

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i] as unknown[];
    const code = clean(r[col.code]);
    const category = clean(r[col.category]);
    if (!code && !category) continue;
    if (!code) {
      warnings.push(`${headerRow + i + 1}행: CODE가 비어 있어 제외했습니다.`);
      continue;
    }
    const item: ParsedProduct = {
      row_no: col.row >= 0 ? numberOrNull(r[col.row]) : headerRow + i + 1,
      category,
      code,
      color: col.color >= 0 ? clean(r[col.color]) || null : null,
      thickness: numberOrNull(r[col.thickness]),
      release_force: col.release >= 0 ? clean(r[col.release]) || null : null,
      release_tolerance: col.releaseTol >= 0 ? clean(r[col.releaseTol]) || null : null,
      residual_adhesion: col.residual >= 0 ? clean(r[col.residual]) || null : null,
      tack_force: col.tack >= 0 ? clean(r[col.tack]) || null : null,
      tack_tolerance: col.tackTol >= 0 ? clean(r[col.tackTol]) || null : null,
      characteristics: col.characteristics >= 0 ? clean(r[col.characteristics]) || null : null,
      details: col.details >= 0 ? clean(r[col.details]) || null : null
    };
    if (!category) warnings.push(`${headerRow + i + 1}행 (${code}): 분류가 비어 있습니다.`);
    if (item.thickness === null) warnings.push(`${headerRow + i + 1}행 (${code}): 두께가 숫자로 인식되지 않았습니다.`);
    products.push(item);
    const arr = codeRows.get(code) ?? [];
    arr.push(headerRow + i + 1);
    codeRows.set(code, arr);
  }

  const duplicated = [...codeRows.entries()].filter(([, lineNos]) => lineNos.length > 1);
  if (duplicated.length) {
    warnings.push(`CODE 중복 ${duplicated.length}종 발견: 중복 행을 삭제하지 않고 모두 유지합니다.`);
  }
  if (!products.length) throw new Error("업로드할 제품 데이터가 없습니다.");
  return { products, sheetName, warnings };
}
