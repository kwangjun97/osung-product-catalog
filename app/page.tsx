
"use client";

import { useEffect, useState } from "react";
import {
  SlidersHorizontal,
  GitCompareArrows,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  Phone,
  Mail
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Product } from "@/lib/types";

const PAGE_SIZE = 50;

const categories = [
  "전체",
  "실리콘 이형필름",
  "실리콘 점착 리무벌",
  "실리콘 고점착 필름",
  "불소 이형필름",
  "비실리콘계 이형필름"
];

const contacts = [
  {
    department: "KOREA HEAD OFFICE",
    name: "송기택 상무",
    phones: ["+82 10 8243 9878"],
    emails: ["bd@osungpaper.co.kr", "osung@osungpaper.co.kr"]
  },
  {
    department: "VINA CORPORATION",
    name: "신인수 법인장",
    phones: ["+84 96 330 8667", "+82 10 9907 9086"],
    emails: ["shin.insu@osrvina.com", "osrbusiness@osrvina.com"]
  },
  {
    department: "VINA CORPORATION",
    name: "김요한 과장",
    phones: ["+84 34 847 0668", "+82 10 2230 0577"],
    emails: ["kim.yohan@osrvina.com", "osrbusiness@osrvina.com"]
  },
  {
    department: "VINA CORPORATION",
    name: "송광준 주임",
    phones: ["+84 35 615 4988", "+82 10 3904 7586"],
    emails: ["song.kwangjun@osrvina.com", "osrbusiness@osrvina.com"]
  }
];

// 회사 주소
const companyAddress =
  "Lô CN1-1, Khu công nghiệp Quế Võ 3, Phường Quế Võ, Thành phố Bắc Ninh, Việt Nam";

// Google Maps 회사 장소 공유 링크
const googleMapsUrl =
  "https://maps.app.goo.gl/Na33vR9ujVCkaQhH6?g_st=ic";

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [category, setCategory] = useState("전체");
  const [color, setColor] = useState("전체");
  const [thickness, setThickness] = useState("전체");
  const [query, setQuery] = useState("");

  const [releaseMin, setReleaseMin] = useState("");
  const [releaseMax, setReleaseMax] = useState("");
  const [residual, setResidual] = useState("전체");

  const [tackMin, setTackMin] = useState("");
  const [tackMax, setTackMax] = useState("");

  const [selectedProducts, setSelectedProducts] = useState<Product[]>([]);
  const [detail, setDetail] = useState<Product | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);

  async function loadProducts(nextPage = page) {
    setLoading(true);
    setError("");

    let req = supabase
      .from("products")
      .select("*", { count: "exact" })
      .order("row_no", { ascending: true })
      .range(
        nextPage * PAGE_SIZE,
        nextPage * PAGE_SIZE + PAGE_SIZE - 1
      );

    if (category !== "전체") {
      req = req.eq("category", category);
    }

    if (color !== "전체") {
      req = req.eq("color", color);
    }

    if (thickness !== "전체") {
      req = req.eq("thickness", Number(thickness));
    }

    if (query.trim()) {
      req = req.ilike("code", `%${query.trim()}%`);
    }

    if (releaseMin) {
      req = req.gte("release_force_num", Number(releaseMin));
    }

    if (releaseMax) {
      req = req.lte("release_force_num", Number(releaseMax));
    }

    if (residual !== "전체") {
      req = req.eq("residual_adhesion", residual);
    }

    if (tackMin) {
      req = req.gte("tack_force_num", Number(tackMin));
    }

    if (tackMax) {
      req = req.lte("tack_force_num", Number(tackMax));
    }

    const {
      data,
      count: total,
      error: err
    } = await req;

    if (err) {
      setError(
        "제품 정보를 불러오지 못했습니다. Supabase 설정을 확인해 주세요. " +
        err.message
      );
    } else {
      setProducts((data ?? []) as Product[]);
      setCount(total ?? 0);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadProducts(0);
    setPage(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    category,
    color,
    thickness,
    query,
    releaseMin,
    releaseMax,
    residual,
    tackMin,
    tackMax
  ]);

  useEffect(() => {
    loadProducts(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const [summary, setSummary] = useState({
    total: 0,
    cats: 0
  });

  useEffect(() => {
    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .then(({ count }) => {
        setSummary(s => ({
          ...s,
          total: count ?? 0
        }));
      });
  }, []);

  const colors = [
    "전체",
    "BLUE",
    "GRAY",
    "GREEN",
    "YELLOW",
    "RED",
    "CLEAR",
    "MATT",
    "WHITE"
  ];

  const thicknesses = [
    "전체",
    "12",
    "25",
    "38",
    "50",
    "75",
    "100",
    "125",
    "150",
    "188",
    "250"
  ];

  function toggleSelected(product: Product) {
    setSelectedProducts(old =>
      old.some(p => p.id === product.id)
        ? old.filter(p => p.id !== product.id)
        : old.length < 4
          ? [...old, product]
          : old
    );
  }

  function resetFilters() {
    setCategory("전체");
    setColor("전체");
    setThickness("전체");
    setQuery("");
    setReleaseMin("");
    setReleaseMax("");
    setResidual("전체");
    setTackMin("");
    setTackMax("");
    setPage(0);
  }

  return (
    <main>
      <header className="topbar">
        <div className="shell topinner">
          <div className="brand">
            <img
              className="brand-logo"
              src="/osr-logo.png.png"
              alt="OSR Logo"
            />
            <div>
              <div className="brandname">O SUNG RF VINA</div>
              <div className="brandsub">
                RELEASE FILM · ADHESIVE FILM
              </div>
            </div>
          </div>

          <nav className="toplinks">
            <a href="#catalog">PRODUCT CATALOG</a>
            <a href="/admin">
              ADMIN{" "}
              <ExternalLink
                size={11}
                style={{
                  display: "inline",
                  verticalAlign: "middle"
                }}
              />
            </a>
          </nav>
        </div>

        <section className="contact-section">
          <div className="shell">
            <div className="contact-title-row">
              <div>
                <div className="contact-main-title">
                  COMPANY CONTACT
                </div>
                <div className="contact-sub-title">
                  O SUNG RF VINA · BUSINESS CONTACT INFORMATION
                </div>
              </div>
              <div className="contact-title-line" />
            </div>

            <div className="contact-department">
              <div className="contact-department-title">
                <span className="department-number">01</span>
                KOREA HEAD OFFICE
                <span className="department-korean">
                  한국 본사
                </span>
              </div>

              <div className="contact-card-grid korea-grid">
                {contacts
                  .filter(person => person.department === "KOREA HEAD OFFICE")
                  .map(person => (
                    <ContactCard key={person.name} person={person} />
                  ))}
              </div>
            </div>

            <div className="contact-department">
              <div className="contact-department-title">
                <span className="department-number">02</span>
                VINA CORPORATION
                <span className="department-korean">
                  베트남 법인
                </span>
              </div>

              <div className="contact-card-grid vina-grid">
                {contacts
                  .filter(person => person.department === "VINA CORPORATION")
                  .map(person => (
                    <ContactCard key={person.name} person={person} />
                  ))}
              </div>
            </div>

            {/* 회사 주소 및 Google Maps 링크 */}
            <div
              className="company-address-box"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                flexWrap: "wrap",
                width: "100%"
              }}
            >
              <div className="address-icon">
                <MapPin size={19} />
              </div>

              <div
                className="address-content"
                style={{
                  flex: "1 1 300px",
                  minWidth: 0
                }}
              >
                <div className="address-title">
                  COMPANY ADDRESS
                  <span>법인 소재지</span>
                </div>

                <address
                  style={{
                    fontStyle: "normal",
                    whiteSpace: "nowrap",
                    overflowX: "auto",
                    maxWidth: "100%",
                    display: "block"
                  }}
                >
                  {companyAddress}
                </address>

                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Google Maps에서 회사 위치 보기"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    marginTop: "9px",
                    color: "#2875d0",
                    fontSize: "13px",
                    fontWeight: 600,
                    textDecoration: "none"
                  }}
                >
                  <MapPin size={14} />
                  Google Maps에서 보기
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>
          </div>
        </section>
      </header>

      <section className="hero">
        <div className="shell">
          <div className="eyebrow">
            PRODUCT INFORMATION CENTER
          </div>

          <h1>필요한 필름을, 정확한 물성으로.</h1>

          <p>
            O SUNG RF VINA의 이형필름 및 점착필름 제품 정보를 확인하고
            <br />
            원하는 사양을 검색·비교해 보세요.
          </p>

          <div className="stats">
            <div className="stat">
              <strong>
                {summary.total.toLocaleString("ko-KR")}
              </strong>
              <span>등록 제품 데이터</span>
            </div>

            <div className="stat">
              <strong>5가지</strong>
              <span>제품 라인업</span>
            </div>

            <div className="stat">
              <strong>24시간</strong>
              <span>상시 조회 가능</span>
            </div>
          </div>
        </div>
      </section>

      <section className="main shell" id="catalog">
        <div className="sectionhead">
          <div>
            <h2>제품 검색</h2>
            <div className="muted small">
              제품 CODE와 물성 조건으로 원하는 제품을 찾아보세요.
            </div>
          </div>

          <button className="btn" onClick={resetFilters}>
            <SlidersHorizontal
              size={13}
              style={{
                display: "inline",
                verticalAlign: "middle",
                marginRight: 5
              }}
            />
            조건 초기화
          </button>
        </div>

        <div className="panel">
          <div className="filters">
            <div className="field">
              <label>제품 CODE 검색</label>
              <input
                value={query}
                onChange={e => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder="예: OSR-61FLH"
              />
            </div>

            <div className="field">
              <label>제품 분류</label>
              <select
                value={category}
                onChange={e => {
                  setCategory(e.target.value);
                  setPage(0);
                }}
              >
                {categories.map(c => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>색상</label>
              <select
                value={color}
                onChange={e => {
                  setColor(e.target.value);
                  setPage(0);
                }}
              >
                {colors.map(c => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>두께 (㎛)</label>
              <select
                value={thickness}
                onChange={e => {
                  setThickness(e.target.value);
                  setPage(0);
                }}
              >
                {thicknesses.map(c => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>이형력 범위 (gf/25mm)</label>
              <div style={{ display: "flex", gap: 5 }}>
                <input
                  aria-label="최소 이형력"
                  type="number"
                  value={releaseMin}
                  onChange={e => setReleaseMin(e.target.value)}
                  placeholder="최소"
                />

                <input
                  aria-label="최대 이형력"
                  type="number"
                  value={releaseMax}
                  onChange={e => setReleaseMax(e.target.value)}
                  placeholder="최대"
                />
              </div>
            </div>

            <div className="field">
              <label>잔류점착률</label>
              <select
                value={residual}
                onChange={e => {
                  setResidual(e.target.value);
                  setPage(0);
                }}
              >
                {[
                  "전체",
                  "OVER 90",
                  "OVER 85",
                  "OVER 80",
                  "90±5",
                  "OVER 70"
                ].map(v => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>점착력 범위 (gf/25mm)</label>
              <div style={{ display: "flex", gap: 5 }}>
                <input
                  aria-label="최소 점착력"
                  type="number"
                  value={tackMin}
                  onChange={e => setTackMin(e.target.value)}
                  placeholder="최소"
                />

                <input
                  aria-label="최대 점착력"
                  type="number"
                  value={tackMax}
                  onChange={e => setTackMax(e.target.value)}
                  placeholder="최대"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="resultbar">
          <div className="resultcount">
            검색 결과 <b>{count.toLocaleString("ko-KR")}</b>건
          </div>

          <div className="muted small">
            한 번에 최대 4개 제품 비교 가능
          </div>
        </div>

        {error && (
          <div className="notice error">{error}</div>
        )}

        <div className="tablewrap">
          <table className="products">
            <thead>
              <tr>
                <th>비교</th>
                <th>제품 분류</th>
                <th>제품 CODE</th>
                <th>색상</th>
                <th>두께<br />(㎛)</th>
                <th>이형력<br />(gf/25mm)</th>
                <th>이형력 공차<br />(gf/25mm)</th>
                <th>잔류점착률<br />(%)</th>
                <th>점착력<br />(gf/25mm)</th>
                <th>점착력 공차<br />(gf/25mm)</th>
                <th>특성</th>
                <th>상세</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={12}>
                    <div className="empty">
                      제품 정보를 불러오는 중입니다...
                    </div>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={12}>
                    <div className="empty">
                      검색 조건에 해당하는 제품이 없습니다.
                    </div>
                  </td>
                </tr>
              ) : (
                products.map(p => (
                  <tr key={p.id}>
                    <td>
                      <input
                        className="checkbox"
                        type="checkbox"
                        checked={selectedProducts.some(
                          item => item.id === p.id
                        )}
                        onChange={() => toggleSelected(p)}
                        aria-label={`${p.code} 비교 선택`}
                      />
                    </td>

                    <td>
                      <span className="tag">{p.category}</span>
                    </td>

                    <td>
                      <span className="code">{p.code}</span>
                    </td>

                    <td>{p.color || "-"}</td>

                    <td className="num">
                      {p.thickness ?? "-"}
                    </td>

                    <td className="num">
                      {p.release_force || "-"}
                    </td>

                    <td className="num tolerance-cell">
                      {p.release_tolerance || "-"}
                    </td>

                    <td className="num">
                      {p.residual_adhesion || "-"}
                    </td>

                    <td className="num">
                      {p.tack_force || "-"}
                    </td>

                    <td className="num tolerance-cell">
                      {p.tack_tolerance || "-"}
                    </td>

                    <td>{p.characteristics || "-"}</td>

                    <td>
                      <button
                        className="btn"
                        onClick={() => setDetail(p)}
                      >
                        상세보기
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <button
            className="btn"
            disabled={page === 0}
            onClick={() => setPage(p => Math.max(0, p - 1))}
          >
            <ChevronLeft size={14} />
          </button>

          <span className="small">
            {page + 1} / {Math.max(1, Math.ceil(count / PAGE_SIZE))} 페이지
          </span>

          <button
            className="btn"
            disabled={(page + 1) * PAGE_SIZE >= count}
            onClick={() => setPage(p => p + 1)}
          >
            <ChevronRight size={14} />
          </button>
        </div>

        {selectedProducts.length > 0 && (
          <div className="comparebar">
            <div>
              <b>{selectedProducts.length}개 제품 선택</b>
              <span
                className="small"
                style={{
                  display: "block",
                  color: "#c4d3df"
                }}
              >
                최대 4개까지 비교할 수 있습니다.
              </span>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="btn"
                onClick={() => setSelectedProducts([])}
              >
                선택 해제
              </button>

              <button
                className="btn primary"
                onClick={() => setCompareOpen(true)}
              >
                <GitCompareArrows
                  size={13}
                  style={{
                    display: "inline",
                    verticalAlign: "middle",
                    marginRight: 5
                  }}
                />
                제품 비교
              </button>
            </div>
          </div>
        )}
      </section>

      <footer className="footer">
        <div className="shell">
          <b>O SUNG RF VINA</b>

          <div style={{ marginTop: 7 }}>
            Release Film · Adhesive Film Product Catalog
          </div>

          <div
            style={{
              marginTop: 12,
              color: "#c4aeb3"
            }}
          >
            본 자료는 제품 사양 확인을 위한 참고 정보이며,
            상세 적용 및 최신 사양은 담당 영업부에 문의해 주시기 바랍니다.
          </div>
        </div>
      </footer>

      {detail && (
        <ProductModal
          product={detail}
          onClose={() => setDetail(null)}
        />
      )}

      {compareOpen && (
        <CompareModal
          products={selectedProducts}
          onClose={() => setCompareOpen(false)}
        />
      )}
    </main>
  );
}

/* 가로형 담당자 연락처 */
function ContactCard({
  person
}: {
  person: {
    department: string;
    name: string;
    phones: string[];
    emails: string[];
  };
}) {
  return (
    <div className="contact-card">
      <div className="contact-card-top">
        <div className="contact-avatar">
          {person.name.charAt(0)}
        </div>

        <div className="contact-person-info">
          <span className="contact-person-department">
            {person.department === "KOREA HEAD OFFICE"
              ? "KOREA"
              : "VINA"}
          </span>
          <strong>{person.name}</strong>
        </div>
      </div>

      <div className="contact-detail-list">
        <div className="contact-detail-group">
          <span className="contact-detail-label">
            <Phone size={13} />
            M.
          </span>

          <div className="contact-detail-values">
            {person.phones.map(phone => (
              <a
                className="contact-detail-link"
                href={`tel:${phone.replace(/\s/g, "")}`}
                key={phone}
              >
                {phone}
              </a>
            ))}
          </div>
        </div>

        <div className="contact-detail-group email-group">
          <span className="contact-detail-label">
            <Mail size={13} />
            E.
          </span>

          <div className="contact-detail-values">
            {person.emails.map(email => (
              <a
                className="contact-detail-link email-link"
                href={`mailto:${email}`}
                key={email}
              >
                {email}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductModal({
  product: p,
  onClose
}: {
  product: Product;
  onClose: () => void;
}) {
  const specs = [
    ["제품 분류", p.category],
    ["제품 CODE", p.code],
    ["색상", p.color],
    ["두께 (㎛)", p.thickness],
    ["이형력 (gf/25mm)", p.release_force],
    ["이형력 공차", p.release_tolerance],
    ["잔류점착률 (%)", p.residual_adhesion],
    ["점착력 (gf/25mm)", p.tack_force],
    ["점착력 공차", p.tack_tolerance]
  ];

  return (
    <div className="modalback" onClick={onClose}>
      <div
        className="modal"
        onClick={e => e.stopPropagation()}
      >
        <div className="modalhead">
          <div>
            <div
              className="eyebrow"
              style={{ color: "#6485a2" }}
            >
              PRODUCT SPECIFICATION
            </div>

            <h2>{p.code}</h2>
            <span className="tag">{p.category}</span>
          </div>

          <button className="btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="specgrid">
          {specs.map(([k, v]) => (
            <div className="spec" key={String(k)}>
              <span>{k}</span>
              <strong>
                {v === null || v === "" || v === undefined
                  ? "-"
                  : String(v)}
              </strong>
            </div>
          ))}
        </div>

        <div className="detailtext">
          <b>특성</b>
          <div>{p.characteristics || "-"}</div>
        </div>

        <div className="detailtext">
          <b>상세 설명</b>
          <div>{p.details || "-"}</div>
        </div>

        <p className="muted small">
          물성 표기는 기준 엑셀에 기재된 내용을 그대로 표시합니다.
        </p>
      </div>
    </div>
  );
}

function CompareModal({
  products,
  onClose
}: {
  products: Product[];
  onClose: () => void;
}) {
  const rows: [string, (p: Product) => string][] = [
    ["제품 분류", p => p.category],
    ["CODE", p => p.code],
    ["색상", p => p.color || "-"],
    ["두께 (㎛)", p => String(p.thickness ?? "-")],
    ["이형력 (gf/25mm)", p => p.release_force || "-"],
    ["이형력 공차", p => p.release_tolerance || "-"],
    ["잔류점착률 (%)", p => p.residual_adhesion || "-"],
    ["점착력 (gf/25mm)", p => p.tack_force || "-"],
    ["점착력 공차", p => p.tack_tolerance || "-"],
    ["특성", p => p.characteristics || "-"],
    ["상세", p => p.details || "-"]
  ];

  return (
    <div className="modalback" onClick={onClose}>
      <div
        className="modal"
        style={{ maxWidth: 1000 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="modalhead">
          <div>
            <div
              className="eyebrow"
              style={{ color: "#6485a2" }}
            >
              PRODUCT COMPARISON
            </div>

            <h2>제품 물성 비교</h2>
          </div>

          <button className="btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="tablewrap">
          <table
            className="products"
            style={{ minWidth: 600 }}
          >
            <thead>
              <tr>
                <th>항목</th>
                {products.map(p => (
                  <th key={p.id}>{p.code}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {rows.map(([label, get]) => (
                <tr key={label}>
                  <td>
                    <b>{label}</b>
                  </td>

                  {products.map(p => (
                    <td key={p.id}>{get(p)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
