"""
Generate academic logistics process diagram for Rewear graduation report.
Output: survey_charts/logistics_process_rewear.png (and .svg)
"""

from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch

ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT / "survey_charts"
DPI = 300

# Academic blue/teal palette (aligned with survey charts)
PRIMARY = "#2E5A88"
SECONDARY = "#3D7EA6"
TEAL = "#5BA3B8"
LIGHT = "#E8F4F8"
ACCENT = "#1D3557"
REVERSE = "#457B9D"
TEXT = "#222222"
BORDER = "#2E5A88"
SIDE_BG = "#F4F9FB"
SIDE_BORDER = "#7EC4CF"


def rounded_box(
    ax,
    xy,
    width,
    height,
    text,
    *,
    facecolor="white",
    edgecolor=BORDER,
    fontsize=9,
    fontweight="normal",
    linewidth=1.2,
    subtext: str | None = None,
    subfontsize=7.5,
):
    x, y = xy
    box = FancyBboxPatch(
        (x, y),
        width,
        height,
        boxstyle="round,pad=0.02,rounding_size=0.08",
        facecolor=facecolor,
        edgecolor=edgecolor,
        linewidth=linewidth,
        zorder=2,
    )
    ax.add_patch(box)
    if subtext:
        ax.text(
            x + width / 2,
            y + height * 0.62,
            text,
            ha="center",
            va="center",
            fontsize=fontsize,
            fontweight=fontweight,
            color=TEXT,
            zorder=3,
        )
        ax.text(
            x + width / 2,
            y + height * 0.28,
            subtext,
            ha="center",
            va="center",
            fontsize=subfontsize,
            color="#444444",
            zorder=3,
            linespacing=1.35,
        )
    else:
        ax.text(
            x + width / 2,
            y + height / 2,
            text,
            ha="center",
            va="center",
            fontsize=fontsize,
            fontweight=fontweight,
            color=TEXT,
            zorder=3,
        )
    return box


def side_box(ax, xy, width, height, title, lines: list[str]):
    x, y = xy
    box = FancyBboxPatch(
        (x, y),
        width,
        height,
        boxstyle="round,pad=0.02,rounding_size=0.06",
        facecolor=SIDE_BG,
        edgecolor=SIDE_BORDER,
        linewidth=1.0,
        linestyle="--",
        zorder=1,
    )
    ax.add_patch(box)
    ax.text(
        x + width / 2,
        y + height - 0.22,
        title,
        ha="center",
        va="top",
        fontsize=8,
        fontweight="bold",
        color=ACCENT,
        zorder=3,
    )
    body = "\n".join(f"• {line}" for line in lines)
    ax.text(
        x + width / 2,
        y + height * 0.42,
        body,
        ha="center",
        va="center",
        fontsize=7,
        color="#444444",
        zorder=3,
        linespacing=1.4,
    )


def arrow(
    ax,
    start,
    end,
    *,
    color=PRIMARY,
    style="-|>",
    connectionstyle="arc3,rad=0",
    linewidth=1.3,
    linestyle="solid",
):
    arr = FancyArrowPatch(
        start,
        end,
        arrowstyle=style,
        mutation_scale=12,
        color=color,
        linewidth=linewidth,
        linestyle=linestyle,
        connectionstyle=connectionstyle,
        shrinkA=4,
        shrinkB=4,
        zorder=1,
    )
    ax.add_patch(arr)


def branch_arrow(ax, start, end, rad=0.2, color=PRIMARY):
    arrow(
        ax,
        start,
        end,
        color=color,
        connectionstyle=f"arc3,rad={rad}",
    )


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    fig, ax = plt.subplots(figsize=(12, 20))
    ax.set_xlim(0, 12)
    ax.set_ylim(-0.5, 19.5)
    ax.axis("off")
    fig.patch.set_facecolor("white")

    cx = 6.0  # center x for main column
    bw = 4.0  # main box width
    bh = 0.68  # standard box height
    sub_bh = 0.98  # box with sub-bullets
    step_gap = 1.22  # vertical gap between main steps

    # Title
    ax.text(
        6,
        18.85,
        "Logistics Process of Rewear",
        ha="center",
        va="center",
        fontsize=16,
        fontweight="bold",
        color=ACCENT,
    )
    ax.text(
        6,
        18.35,
        "End-to-end delivery, use, return & completion",
        ha="center",
        va="center",
        fontsize=10,
        color="#555555",
        style="italic",
    )

    # Legend strip
    leg_y = 17.85
    ax.add_patch(
        FancyBboxPatch(
            (1.8, leg_y - 0.18),
            8.4,
            0.36,
            boxstyle="round,pad=0.01,rounding_size=0.04",
            facecolor="#FAFAFA",
            edgecolor="#CCCCCC",
            linewidth=0.8,
        )
    )
    ax.plot([3.0, 3.8], [leg_y, leg_y], color=PRIMARY, linewidth=2)
    ax.text(4.0, leg_y, "Forward logistics", fontsize=8, va="center", color=TEXT)
    ax.plot([6.8, 7.6], [leg_y, leg_y], color=REVERSE, linewidth=2, linestyle="--")
    ax.text(7.8, leg_y, "Reverse logistics", fontsize=8, va="center", color=TEXT)

    y = 17.0

    # --- Forward logistics section label ---
    ax.text(
        0.55,
        y + 0.35,
        "FORWARD\nLOGISTICS",
        ha="center",
        va="center",
        fontsize=7.5,
        fontweight="bold",
        color=PRIMARY,
        rotation=90,
    )

    # Side: Inventory
    side_box(
        ax,
        (0.35, y - 0.35),
        2.35,
        2.4,
        "Inventory system",
        ["Stock levels", "Item availability", "Reservation"],
    )

    # 1
    rounded_box(
        ax,
        (cx - bw / 2, y),
        bw,
        bh,
        "1. Rental order confirmed",
        facecolor=LIGHT,
        fontweight="bold",
        fontsize=9.5,
    )
    arrow(ax, (cx, y), (cx, y - 0.5))
    y -= step_gap

    # 2
    rounded_box(
        ax,
        (cx - bw / 2, y),
        bw,
        sub_bh,
        "2. Item preparation",
        subtext="Pick from inventory  •  Check condition  •  Pack item",
        fontsize=9.5,
        fontweight="bold",
    )
    arrow(ax, (cx, y), (cx, y - 0.5))
    y -= step_gap + 0.28

    # 3
    rounded_box(
        ax,
        (cx - bw / 2, y),
        bw,
        bh,
        "3. Delivery arrangement",
        fontsize=9.5,
    )

    # Side: Logistics partner
    side_box(
        ax,
        (9.5, y - 0.15),
        2.2,
        1.5,
        "Delivery partner",
        ["Scheduling", "Tracking", "Handover"],
    )
    arrow(ax, (cx + bw / 2, y + bh / 2), (9.5, y + bh / 2), color=SECONDARY, connectionstyle="arc3,rad=-0.12")

    arrow(ax, (cx, y), (cx, y - 0.5))
    y -= step_gap

    # 4 - branch
    rounded_box(
        ax,
        (cx - bw / 2, y),
        bw,
        bh,
        "4. Choose receiving method",
        fontsize=9.5,
        fontweight="bold",
    )
    y_branch = y - 0.85
    branch_w = 3.5
    branch_h = 0.65

    rounded_box(
        ax,
        (cx - branch_w - 0.55, y_branch),
        branch_w,
        branch_h,
        "Home / office delivery",
        facecolor=LIGHT,
        fontsize=8.5,
    )
    rounded_box(
        ax,
        (cx + 0.55, y_branch),
        branch_w,
        branch_h,
        "Station pickup",
        facecolor=LIGHT,
        fontsize=8.5,
    )
    branch_arrow(ax, (cx - 0.3, y), (cx - branch_w / 2 - 0.55 + branch_w / 2, y_branch + branch_h), rad=0.25)
    branch_arrow(ax, (cx + 0.3, y), (cx + 0.55 + branch_w / 2, y_branch + branch_h), rad=-0.25)

    merge_y = y_branch - 0.95
    rounded_box(
        ax,
        (cx - bw / 2, merge_y),
        bw,
        bh,
        "5. Customer receives product",
        fontsize=9.5,
        fontweight="bold",
    )
    branch_arrow(ax, (cx - branch_w / 2 - 0.55 + branch_w / 2, y_branch), (cx - 0.5, merge_y + bh), rad=0.15, color=SECONDARY)
    branch_arrow(ax, (cx + 0.55 + branch_w / 2, y_branch), (cx + 0.5, merge_y + bh), rad=-0.15, color=SECONDARY)

    arrow(ax, (cx, merge_y), (cx, merge_y - 0.5))
    y = merge_y - step_gap

    # 6
    rounded_box(
        ax,
        (cx - bw / 2, y),
        bw,
        bh,
        "6. Customer uses product",
        facecolor="#F0F7FA",
        fontsize=9.5,
    )

    # Divider: reverse logistics
    div_y = y - 0.75
    ax.axhline(div_y, xmin=0.08, xmax=0.92, color=REVERSE, linewidth=1.2, linestyle="--", alpha=0.7)
    ax.text(6, div_y + 0.22, "Return phase (reverse logistics)", ha="center", fontsize=9, color=REVERSE, fontweight="bold")

    ax.text(
        0.55,
        y - 2.2,
        "REVERSE\nLOGISTICS",
        ha="center",
        va="center",
        fontsize=7.5,
        fontweight="bold",
        color=REVERSE,
        rotation=90,
    )

    arrow(ax, (cx, y), (cx, y - 0.5), color=REVERSE, linestyle="--")
    y -= step_gap

    # 7
    rounded_box(
        ax,
        (cx - bw / 2, y),
        bw,
        bh,
        "7. Return initiated (end of rental)",
        fontsize=9.5,
        fontweight="bold",
        edgecolor=REVERSE,
    )
    arrow(ax, (cx, y), (cx, y - 0.5), color=REVERSE, linestyle="--")
    y -= step_gap

    # 8 - branch
    rounded_box(
        ax,
        (cx - bw / 2, y),
        bw,
        bh,
        "8. Return method",
        fontsize=9.5,
        fontweight="bold",
        edgecolor=REVERSE,
    )
    y_branch = y - 0.85
    rounded_box(
        ax,
        (cx - branch_w - 0.55, y_branch),
        branch_w,
        branch_h,
        "Third-party delivery return",
        facecolor=LIGHT,
        fontsize=8,
        edgecolor=REVERSE,
    )
    rounded_box(
        ax,
        (cx + 0.55, y_branch),
        branch_w,
        branch_h,
        "Return at station",
        facecolor=LIGHT,
        fontsize=8.5,
        edgecolor=REVERSE,
    )
    branch_arrow(ax, (cx - 0.3, y), (cx - branch_w / 2 - 0.55 + branch_w / 2, y_branch + branch_h), rad=0.25, color=REVERSE)
    branch_arrow(ax, (cx + 0.3, y), (cx + 0.55 + branch_w / 2, y_branch + branch_h), rad=-0.25, color=REVERSE)

    merge_y = y_branch - 0.95
    rounded_box(
        ax,
        (cx - bw / 2, merge_y),
        bw,
        bh,
        "9. Rewear receives returned item",
        fontsize=9.5,
        edgecolor=REVERSE,
    )
    branch_arrow(ax, (cx - branch_w / 2 - 0.55 + branch_w / 2, y_branch), (cx - 0.5, merge_y + bh), rad=0.15, color=REVERSE)
    branch_arrow(ax, (cx + 0.55 + branch_w / 2, y_branch), (cx + 0.5, merge_y + bh), rad=-0.15, color=REVERSE)

    # Side: Return record
    side_box(
        ax,
        (0.35, merge_y - 0.2),
        2.35,
        1.55,
        "Return record",
        ["Rental history", "Return timestamp", "Status log"],
    )
    arrow(ax, (cx - bw / 2, merge_y + bh / 2), (2.7, merge_y + bh / 2), color=REVERSE, connectionstyle="arc3,rad=0.2", linestyle="--")

    arrow(ax, (cx, merge_y), (cx, merge_y - 0.5), color=REVERSE, linestyle="--")
    y = merge_y - step_gap

    # 10
    rounded_box(
        ax,
        (cx - bw / 2, y),
        bw,
        sub_bh,
        "10. Item inspection",
        subtext="Cleanliness  •  Damage / defects  •  Completeness",
        fontsize=9.5,
        fontweight="bold",
        edgecolor=REVERSE,
    )

    # Side: Damage handling
    side_box(
        ax,
        (9.5, y - 0.1),
        2.2,
        1.6,
        "Damage handling",
        ["Penalty if applicable", "Repair / retire", "Customer notify"],
    )
    arrow(ax, (cx + bw / 2, y + sub_bh / 2), (9.5, y + sub_bh / 2), color=REVERSE, connectionstyle="arc3,rad=-0.12", linestyle="--")

    arrow(ax, (cx, y), (cx, y - 0.5), color=REVERSE, linestyle="--")
    y -= step_gap + 0.28

    # 11–13
    for label in (
        "11. Return confirmation",
        "12. Update rental status",
        "13. Rental completed",
    ):
        is_final = "completed" in label
        rounded_box(
            ax,
            (cx - bw / 2, y),
            bw,
            bh,
            label,
            fontsize=9.5,
            fontweight="bold" if is_final else "normal",
            facecolor=LIGHT if is_final else "white",
            edgecolor=ACCENT if is_final else REVERSE,
            linewidth=1.5 if is_final else 1.2,
        )
        if not is_final:
            arrow(ax, (cx, y), (cx, y - 0.5), color=REVERSE, linestyle="--")
            y -= step_gap
        else:
            circle = plt.Circle(
                (cx + bw / 2 - 0.32, y + bh / 2),
                0.2,
                facecolor=TEAL,
                edgecolor=ACCENT,
                linewidth=1.2,
                zorder=4,
            )
            ax.add_patch(circle)
            ax.text(
                cx + bw / 2 - 0.32,
                y + bh / 2,
                "✓",
                ha="center",
                va="center",
                fontsize=10,
                color="white",
                fontweight="bold",
                zorder=5,
            )

    plt.tight_layout(pad=0.5)
    png_path = OUTPUT_DIR / "logistics_process_rewear.png"
    svg_path = OUTPUT_DIR / "logistics_process_rewear.svg"
    fig.savefig(png_path, dpi=DPI, bbox_inches="tight", facecolor="white")
    fig.savefig(svg_path, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print(f"Saved: {png_path}")
    print(f"Saved: {svg_path}")


if __name__ == "__main__":
    main()
