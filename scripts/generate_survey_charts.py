"""
Generate Rewear market survey charts from the latest Google Forms Excel export.
Recalculates all counts/percentages from raw data (expected N=100).
"""

from __future__ import annotations

import re
from collections import Counter
from pathlib import Path

import matplotlib.pyplot as plt
import matplotlib.font_manager as fm
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT / "survey_charts"
EXPECTED_N = 100

# Consistent academic palette
COLORS = [
    "#2E5A88",
    "#3D7EA6",
    "#5BA3B8",
    "#7EC4CF",
    "#A8DADC",
    "#457B9D",
    "#1D3557",
    "#6D597A",
    "#B56576",
    "#E56B6F",
]
HIGHLIGHT_COLOR = "#C1121F"

DPI = 300


def find_survey_file() -> Path:
    candidates = sorted(ROOT.glob("BẢNG CÂU HỎI KHẢO SÁT*.xlsx"))
    if not candidates:
        raise FileNotFoundError("No survey Excel file found in project root.")
    # Prefer (1) if present, else newest / (2)
    for preferred in ("(1)", "(2)"):
        for p in candidates:
            if preferred in p.name:
                return p
    return candidates[-1]


def setup_style() -> None:
    fonts = ["Segoe UI", "Tahoma", "Arial", "DejaVu Sans"]
    available = {f.name for f in fm.fontManager.ttflist}
    for name in fonts:
        if name in available:
            plt.rcParams["font.family"] = name
            break
    plt.rcParams.update(
        {
            "figure.facecolor": "white",
            "axes.facecolor": "white",
            "axes.edgecolor": "#333333",
            "axes.labelcolor": "#222222",
            "xtick.color": "#222222",
            "ytick.color": "#222222",
            "text.color": "#222222",
            "axes.grid": False,
            "savefig.facecolor": "white",
            "savefig.dpi": DPI,
        }
    )


def trim_series(s: pd.Series) -> pd.Series:
    return s.astype(str).str.strip().replace({"nan": np.nan, "None": np.nan})


def load_raw() -> pd.DataFrame:
    path = find_survey_file()
    xl = pd.ExcelFile(path)
    sheet = xl.sheet_names[0]
    df = pd.read_excel(path, sheet_name=sheet)
    df = df.dropna(how="all")
    df.columns = [str(c).strip() for c in df.columns]
    for col in df.columns:
        if df[col].dtype == object:
            df[col] = df[col].apply(
                lambda x: x.strip() if isinstance(x, str) else x
            )
    print(f"Loaded: {path.name} (sheet: {sheet}, rows before clean: {len(df)})")
    return df


def map_columns(df: pd.DataFrame) -> dict[str, str]:
    """Map standard variable names to actual column headers by question content."""
    col_map: dict[str, str] = {}
    patterns = {
        "age_group": r"độ tuổi|tuổi của bạn",
        "occupation": r"nghề nghiệp",
        "purchase_frequency": r"tần suất|mua quần áo mới",
        "spending_per_item": r"chi tiêu|mức chi",
        "buying_problems": r"trở ngại|không mua đồ mới",
        "underused_clothes_ratio": r"% quần áo|bỏ xó|ít sử dụng",
        "rental_willingness": r"sẵn sàng trải nghiệm|thuê 4-8",
        "rental_concerns": r"lo lắng nhất khi sử dụng dịch vụ thuê",
        "receiving_method": r"nhận đồ theo hình thức|mong muốn nhận",
        "ai_size_confidence": r"AI gợi ý size|tự tin đặt đồ",
    }
    for var, pat in patterns.items():
        for c in df.columns:
            if re.search(pat, c, re.IGNORECASE):
                col_map[var] = c
                break
    missing = set(patterns) - set(col_map)
    if missing:
        raise KeyError(f"Could not map columns: {missing}")
    return col_map


def normalize_age(val: str) -> str:
    v = val.strip()
    mapping = {
        "dưới 18": "Dưới 18 tuổi",
        "18 - 23": "18–23 tuổi",
        "18-23": "18–23 tuổi",
        "24 - 30": "24–30 tuổi",
        "24-30": "24–30 tuổi",
        "31 - 40": "31–40 tuổi",
        "trên 40": "Trên 40 tuổi",
    }
    key = v.lower().replace("–", "-")
    for k, out in mapping.items():
        if k in key:
            return out
    return f"{v} tuổi" if v and "tuổi" not in v.lower() else (v or "Khác")


def normalize_occupation(val: str) -> str:
    v = val.strip()
    low = v.lower()
    if low in ("sinh viên", "học sinh"):
        return "Sinh viên/Học sinh"
    mapping = {
        "nhân viên văn phòng": "Nhân viên văn phòng",
        "freelancer": "Freelancer",
        "kinh doanh tự do": "Kinh doanh tự do",
        "đã đi làm": "Đã đi làm",
    }
    if low in mapping:
        return mapping[low]
    if low in ("hi", "lê tân", "thợ tóc"):
        return "Khác"
    return v if v else "Khác"


def group_rare_occupations(series: pd.Series, min_count: int = 3) -> pd.Series:
    counts = series.value_counts()
    rare = set(counts[counts < min_count].index) - {"Khác"}
    return series.replace({r: "Khác" for r in rare})


def normalize_frequency(val: str) -> str:
    v = val.strip()
    mapping = {
        "hàng tuần": "Hằng tuần",
        "3-4 lần/tháng": "3–4 lần/tháng",
        "1-2 lần/tháng": "1–2 lần/tháng",
        "vài tháng một lần": "Vài tháng một lần",
        "hiếm khi": "Hiếm khi",
    }
    low = v.lower()
    if "dịp đặc biệt" in low or "lễ, tết" in low:
        return "Hiếm khi"
    for k, out in mapping.items():
        if k in low:
            return out
    return v


def normalize_spending(val: str) -> str:
    raw = val.strip()
    v = raw.upper().replace("VNĐ", "VND").replace("Đ", "D")
    v = re.sub(r"\s+", " ", v)
    digits = re.sub(r"\D", "", v)
    if "DUOI" in v or "DƯỚI" in raw.upper():
        return "Dưới 300,000 VND"
    if "300" in v and "700" in v:
        return "300,000–700,000 VND"
    if "700" in v and "1500" in digits:
        return "700,000–1,500,000 VND"
    if "700" in v and ("1000" in digits or "1.000" in v):
        return "700,000–1,000,000 VND"
    if "1000" in digits and "2000" in digits:
        return "1,000,000–2,000,000 VND"
    if "TREN" in v or "TRÊN" in raw.upper() or "TRÊN" in v:
        if "1500" in digits or "1.500" in v:
            return "Trên 1,500,000 VND"
        return "Trên 2,000,000 VND"
    return raw


def normalize_underused(val: str) -> str:
    v = val.strip()
    mapping = {
        "dưới 10%": "Dưới 10%",
        "10-30%": "10%–30%",
        "10%–30%": "10%–30%",
        "30-50%": "30%–50%",
        "trên 50%": "Trên 50%",
        "không chắc": "Không chắc",
    }
    low = v.lower().replace("–", "-")
    for k, out in mapping.items():
        if k.replace("–", "-") == low:
            return out
    return v


def normalize_rental_willingness(val: str) -> str:
    low = val.strip().lower()
    if "chắc chắn" in low:
        return "Chắc chắn sẽ thử"
    if "cân nhắc" in low:
        return "Có thể cân nhắc"
    if "không quan tâm" in low:
        return "Không quan tâm"
    if "không chắc" in low:
        return "Không chắc"
    return val.strip()


def normalize_receiving(val: str) -> str:
    low = val.strip().lower()
    if "cả hai" in low:
        return "Cả hai đều được"
    if "giao hàng" in low or "tận nhà" in low:
        return "Giao hàng tận nhà/văn phòng"
    if "station" in low or "trạm" in low:
        return "Nhận tại station/điểm giao nhận"
    return val.strip()


def normalize_ai_confidence(val: str) -> str:
    low = val.strip().lower()
    if "rất tự tin" in low:
        return "Rất tự tin"
    if "bình thường" in low or "chấp nhận" in low:
        return "Có thể chấp nhận / Bình thường"
    if "thử trực tiếp" in low:
        return "Vẫn muốn thử trực tiếp"
    if "không tin" in low:
        return "Không tin tưởng"
    return val.strip()


def normalize_buying_problem(val: str) -> str:
    low = val.strip().lower()
    mapping = [
        ("giá thành cao", "Giá thành cao"),
        ("tủ đồ quá chật", "Tủ đồ quá chật"),
        ("thời gian", "Không có thời gian đi thử đồ trực tiếp"),
        ("phong cách", "Khó tìm phong cách phù hợp"),
        ("size", "Khó chọn size"),
        ("ít mặc", "Mua xong ít mặc lại"),
        ("ô nhiễm", "Khác"),
    ]
    for needle, label in mapping:
        if needle in low:
            return label
    return val.strip() if val.strip() else "Khác"


RENTAL_CONCERN_OPTIONS = {
    "vệ sinh": "Vệ sinh và mùi hương",
    "mùi hương": "Vệ sinh và mùi hương",
    "độ mới": "Độ mới của sản phẩm",
    "hỏng đồ": "Sợ làm hỏng đồ và phải đền bù",
    "đền bù": "Sợ làm hỏng đồ và phải đền bù",
    "kích cỡ": "Không vừa kích cỡ",
    "size": "Không vừa kích cỡ",
    "đổi trả": "Quy trình đổi trả phức tạp",
    "giao hàng chậm": "Giao hàng chậm",
    "giá thuê": "Giá thuê không hợp lý",
    "chất lượng": "Không tin tưởng chất lượng sản phẩm",
}


def split_multiselect(cell) -> list[str]:
    if pd.isna(cell) or str(cell).strip() == "":
        return []
    text = str(cell).strip()
    parts = re.split(r"[,;\n]+", text)
    return [p.strip() for p in parts if p.strip()]


def match_rental_concern(part: str) -> str | None:
    low = part.lower()
    for needle, label in RENTAL_CONCERN_OPTIONS.items():
        if needle in low:
            return label
    return None


def count_multiselect(series: pd.Series) -> pd.Series:
    counter: Counter[str] = Counter()
    for cell in series:
        seen_in_row: set[str] = set()
        for part in split_multiselect(cell):
            label = match_rental_concern(part)
            if label:
                seen_in_row.add(label)
            elif part:
                seen_in_row.add(part)
        for label in seen_in_row:
            counter[label] += 1
    return pd.Series(dict(counter), dtype=int).sort_values(ascending=False)


def pct_label(count: int, n: int) -> str:
    """Two-line label avoids matplotlib clipping '21.0%' into '1.0%'."""
    pct = (count / n * 100) if n else 0
    return f"{count}\n({pct:.1f}%)"


def add_summary(rows: list[dict], figure: str, counts: pd.Series, n: int) -> None:
    for cat, cnt in counts.items():
        pct = round(cnt / n * 100, 2) if n else 0
        rows.append(
            {
                "figure": figure,
                "category": cat,
                "count": int(cnt),
                "percentage": pct,
                "valid_n": n,
            }
        )


def vertical_bar(
    counts: pd.Series,
    title: str,
    xlabel: str,
    ylabel: str,
    outfile: Path,
    category_order: list[str] | None = None,
    wrap_x: bool = False,
) -> None:
    n = VALID_N
    if category_order:
        present = [c for c in category_order if int(counts.get(c, 0)) > 0]
        data = pd.Series({c: int(counts.get(c, 0)) for c in present})
    else:
        data = counts

    fig, ax = plt.subplots(figsize=(10, 6))
    x = np.arange(len(data))
    bars = ax.bar(x, data.values, color=COLORS[: len(data)], edgecolor="white", linewidth=0.8)
    ax.set_title(title, fontsize=14, fontweight="bold", pad=12)
    ax.set_xlabel(xlabel, fontsize=11)
    ax.set_ylabel(ylabel, fontsize=11)
    labels = list(data.index)
    if wrap_x:
        labels = [re.sub(r"(VND)", r"\1\n", lbl) for lbl in labels]
    ax.set_xticks(x)
    ax.set_xticklabels(labels, rotation=25 if wrap_x else 15, ha="right", fontsize=9)
    y_max = float(data.values.max()) if len(data) else 1.0
    ax.set_ylim(0, y_max * 1.32 + 3)
    for bar, val in zip(bars, data.values):
        ax.text(
            bar.get_x() + bar.get_width() / 2,
            bar.get_height() + max(y_max * 0.02, 0.8),
            pct_label(int(val), n),
            ha="center",
            va="bottom",
            fontsize=9,
            clip_on=False,
            linespacing=1.1,
        )
    fig.tight_layout()
    fig.savefig(outfile, bbox_inches="tight")
    plt.close(fig)


def horizontal_bar(
    counts: pd.Series,
    title: str,
    xlabel: str,
    ylabel: str,
    outfile: Path,
    percent_x: bool = False,
    highlight_top: int = 0,
    footnote: str | None = None,
) -> None:
    n = VALID_N
    data = counts.sort_values(ascending=True)
    bottom_pad = 0.14 if footnote else 0.08
    fig_h = max(3.5, 0.5 * len(data) + 1.8)
    fig, ax = plt.subplots(figsize=(10, fig_h))
    fig.subplots_adjust(bottom=bottom_pad)
    y = np.arange(len(data))
    colors = [COLORS[i % len(COLORS)] for i in range(len(data))]
    if highlight_top:
        top_labels = set(counts.sort_values(ascending=False).head(highlight_top).index)
        colors = [
            HIGHLIGHT_COLOR if lbl in top_labels else COLORS[i % len(COLORS)]
            for i, lbl in enumerate(data.index)
        ]
    bars = ax.barh(y, data.values, color=colors, edgecolor="white", linewidth=0.8)
    ax.set_title(title, fontsize=14, fontweight="bold", pad=12)
    ax.set_xlabel(xlabel, fontsize=11)
    ax.set_ylabel(ylabel, fontsize=11)
    ax.set_yticks(y)
    ax.set_yticklabels(data.index, fontsize=9)
    xmax = data.values.max() * 1.38 if len(data) else 1
    ax.set_xlim(0, xmax)
    for bar, val in zip(bars, data.values):
        ax.text(
            bar.get_width() + xmax * 0.02,
            bar.get_y() + bar.get_height() / 2,
            pct_label(int(val), n),
            va="center",
            ha="left",
            fontsize=9,
            clip_on=False,
            linespacing=1.1,
        )
    if percent_x:
        ax.set_xlabel("Số người chọn (tỷ lệ % trên tổng 100 người trả lời)")
    if footnote:
        fig.text(
            0.5,
            0.02,
            footnote,
            ha="center",
            va="bottom",
            fontsize=8,
            style="italic",
            wrap=True,
        )
    fig.savefig(outfile, bbox_inches="tight")
    plt.close(fig)


VALID_N = 0
summary_rows: list[dict] = []


def main() -> None:
    global VALID_N
    setup_style()
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    df = load_raw()
    col_map = map_columns(df)

    # Valid responses: all key single-choice fields present
    required = [
        "age_group",
        "occupation",
        "purchase_frequency",
        "spending_per_item",
        "underused_clothes_ratio",
        "rental_willingness",
        "receiving_method",
        "ai_size_confidence",
    ]
    mask = pd.Series(True, index=df.index)
    for key in required:
        mask &= df[col_map[key]].notna() & (trim_series(df[col_map[key]]) != "")
    clean = df.loc[mask].copy()
    VALID_N = len(clean)

    if VALID_N != EXPECTED_N:
        print(
            f"WARNING: Expected {EXPECTED_N} valid responses, got {VALID_N}. "
            f"Percentages use N={VALID_N}."
        )
    else:
        print(f"Valid responses: {VALID_N}")

    # --- Figure 1.1 Age ---
    age = trim_series(clean[col_map["age_group"]]).map(normalize_age)
    age_order = [
        "Dưới 18 tuổi",
        "18–23 tuổi",
        "24–30 tuổi",
        "31–40 tuổi",
        "Trên 40 tuổi",
        "Khác",
    ]
    age_counts = age.value_counts()
    add_summary(summary_rows, "Figure 1.1", age_counts, VALID_N)
    vertical_bar(
        age_counts,
        "Phân bố độ tuổi của người tham gia khảo sát",
        "Nhóm tuổi",
        "Số lượng người trả lời",
        OUTPUT_DIR / "figure_1_1_age_distribution.png",
        category_order=[c for c in age_order if c in age_counts.index or age_counts.get(c, 0)],
    )

    # --- Figure 1.2 Occupation ---
    occ = trim_series(clean[col_map["occupation"]]).map(normalize_occupation)
    occ = group_rare_occupations(occ, min_count=3)
    occ_counts = occ.value_counts().sort_values(ascending=False)
    add_summary(summary_rows, "Figure 1.2", occ_counts, VALID_N)
    horizontal_bar(
        occ_counts,
        "Phân bố nghề nghiệp của người tham gia khảo sát",
        "Số lượng người trả lời",
        "Nghề nghiệp",
        OUTPUT_DIR / "figure_1_2_occupation_distribution.png",
    )

    # --- Figure 1.3 Purchase frequency ---
    freq = trim_series(clean[col_map["purchase_frequency"]]).map(normalize_frequency)
    freq_order = [
        "Hằng tuần",
        "3–4 lần/tháng",
        "1–2 lần/tháng",
        "Vài tháng một lần",
        "Hiếm khi",
        "Khác",
    ]
    freq_counts = freq.value_counts()
    add_summary(summary_rows, "Figure 1.3", freq_counts, VALID_N)
    vertical_bar(
        freq_counts,
        "Tần suất mua sắm quần áo của người tham gia khảo sát",
        "Tần suất mua sắm",
        "Số lượng người trả lời",
        OUTPUT_DIR / "figure_1_3_clothing_purchase_frequency.png",
        category_order=[c for c in freq_order if c in freq_counts.index],
    )

    # --- Figure 1.4 Spending ---
    spend = trim_series(clean[col_map["spending_per_item"]]).map(normalize_spending)
    spend_order = [
        "Dưới 300,000 VND",
        "300,000–700,000 VND",
        "700,000–1,000,000 VND",
        "700,000–1,500,000 VND",
        "1,000,000–2,000,000 VND",
        "Trên 1,500,000 VND",
        "Trên 2,000,000 VND",
        "Khác",
    ]
    spend_counts = spend.value_counts()
    add_summary(summary_rows, "Figure 1.4", spend_counts, VALID_N)
    vertical_bar(
        spend_counts,
        "Mức chi tiêu cho mỗi món quần áo",
        "Mức chi tiêu",
        "Số lượng người trả lời",
        OUTPUT_DIR / "figure_1_4_spending_per_item.png",
        category_order=[c for c in spend_order if c in spend_counts.index],
        wrap_x=True,
    )

    # --- Figure 1.5 Buying problems (may be single or multi in form) ---
    prob_series = trim_series(clean[col_map["buying_problems"]])
    prob_counter: Counter[str] = Counter()
    for cell in prob_series:
        parts = split_multiselect(cell) if "," in str(cell) else [str(cell)]
        if len(parts) == 1:
            prob_counter[normalize_buying_problem(parts[0])] += 1
        else:
            for p in parts:
                prob_counter[normalize_buying_problem(p)] += 1
    prob_counts = pd.Series(dict(prob_counter)).sort_values(ascending=False)
    add_summary(summary_rows, "Figure 1.5", prob_counts, VALID_N)
    horizontal_bar(
        prob_counts,
        "Các trở ngại khi mua quần áo mới",
        "Tỷ lệ người lựa chọn (%)",
        "Trở ngại",
        OUTPUT_DIR / "figure_1_5_buying_problems.png",
        percent_x=True,
    )

    # --- Figure 1.6 Underused ---
    under = trim_series(clean[col_map["underused_clothes_ratio"]]).map(normalize_underused)
    under_order = ["Dưới 10%", "10%–30%", "30%–50%", "Trên 50%", "Không chắc"]
    under_counts = under.value_counts()
    add_summary(summary_rows, "Figure 1.6", under_counts, VALID_N)
    vertical_bar(
        under_counts,
        "Tỷ lệ quần áo ít sử dụng trong tủ đồ",
        "Tỷ lệ quần áo ít sử dụng",
        "Số lượng người trả lời",
        OUTPUT_DIR / "figure_1_6_underused_clothes_ratio.png",
        category_order=[c for c in under_order if c in under_counts.index],
    )

    # --- Figure 1.7 Rental willingness ---
    rent = trim_series(clean[col_map["rental_willingness"]]).map(normalize_rental_willingness)
    rent_order = [
        "Chắc chắn sẽ thử",
        "Có thể cân nhắc",
        "Không chắc",
        "Không quan tâm",
    ]
    rent_counts = rent.value_counts()
    positive = int(
        rent_counts.get("Chắc chắn sẽ thử", 0)
        + rent_counts.get("Có thể cân nhắc", 0)
    )
    pos_pct = positive / VALID_N * 100 if VALID_N else 0
    print(
        f"Rental positive interest (Chắc chắn + Cân nhắc): "
        f"{positive}/{VALID_N} ({pos_pct:.1f}%)"
    )
    add_summary(summary_rows, "Figure 1.7", rent_counts, VALID_N)
    vertical_bar(
        rent_counts,
        "Mức độ sẵn sàng thử dịch vụ thuê quần áo",
        "Mức độ sẵn sàng",
        "Số lượng người trả lời",
        OUTPUT_DIR / "figure_1_7_rental_willingness.png",
        category_order=[c for c in rent_order if c in rent_counts.index],
    )

    # --- Figure 1.8 Rental concerns (multi-select) ---
    concern_col = clean[col_map["rental_concerns"]]
    selections_per_row = [len(split_multiselect(c)) for c in concern_col]
    sel_dist = Counter(selections_per_row)
    print(
        "Rental concerns: selections per respondent — "
        + ", ".join(f"{k} lựa chọn: {v} người" for k, v in sorted(sel_dist.items()))
    )
    concern_counts = count_multiselect(concern_col)
    concern_counts = concern_counts[concern_counts > 0]
    add_summary(summary_rows, "Figure 1.8", concern_counts, VALID_N)
    multiselect_note = (
        "Ghi chú: Câu hỏi cho phép chọn nhiều đáp án (multiple-response); "
        "% = tỷ lệ người trả lời chọn từng mục trên N=100 — tổng % có thể > 100%. "
        "Note: Respondents could select more than one concern."
    )
    horizontal_bar(
        concern_counts,
        "Những lo ngại chính khi sử dụng quần áo thuê",
        "Số người chọn",
        "Lo ngại",
        OUTPUT_DIR / "figure_1_8_rental_concerns.png",
        percent_x=True,
        highlight_top=3,
        footnote=multiselect_note,
    )

    # --- Figure 1.9 Receiving method (horizontal bar) ---
    recv = trim_series(clean[col_map["receiving_method"]]).map(normalize_receiving)
    recv_counts = recv.value_counts().sort_values(ascending=True)
    add_summary(summary_rows, "Figure 1.9", recv_counts.sort_values(ascending=False), VALID_N)
    horizontal_bar(
        recv_counts,
        "Hình thức nhận sản phẩm mong muốn",
        "Số lượng người trả lời",
        "Hình thức nhận đồ",
        OUTPUT_DIR / "figure_1_9_receiving_method.png",
    )

    # --- Figure 1.10 AI confidence ---
    ai = trim_series(clean[col_map["ai_size_confidence"]]).map(normalize_ai_confidence)
    ai_order = [
        "Rất tự tin",
        "Có thể chấp nhận / Bình thường",
        "Vẫn muốn thử trực tiếp",
        "Không tin tưởng",
        "Khác",
    ]
    ai_counts = ai.value_counts()
    add_summary(summary_rows, "Figure 1.10", ai_counts, VALID_N)
    vertical_bar(
        ai_counts,
        "Mức độ tin tưởng AI gợi ý kích cỡ",
        "Mức độ tin tưởng",
        "Số lượng người trả lời",
        OUTPUT_DIR / "figure_1_10_ai_size_confidence.png",
        category_order=[c for c in ai_order if c in ai_counts.index],
    )

    summary_path = OUTPUT_DIR / "survey_chart_summary.csv"
    pd.DataFrame(summary_rows).to_csv(summary_path, index=False, encoding="utf-8-sig")
    print(f"Saved {len(list(OUTPUT_DIR.glob('figure_*.png')))} charts to {OUTPUT_DIR}")
    print(f"Summary: {summary_path}")


if __name__ == "__main__":
    main()
