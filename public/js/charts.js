import { formatINR } from "./format.js";

/**
 * Renders responsive grouped or single SVG bar charts with interactive hover tooltips,
 * matching the visual aesthetic of RentFlow's Recharts dashboard visualizations.
 */
export function renderGroupedBarChart(container, data, series) {
  if (!container) return;
  if (!data || data.length === 0) {
    container.innerHTML =
      '<div style="height:100%;display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--muted-fg);">No chart data available.</div>';
    return;
  }

  const width = Math.max(container.clientWidth || 480, 320);
  const height = 240;
  const pad = { top: 18, right: 16, bottom: 48, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  let maxVal = 0;
  for (const row of data) {
    for (const s of series) {
      const v = Number(row[s.key] || 0);
      if (v > maxVal) maxVal = v;
    }
  }
  maxVal = maxVal > 0 ? Math.ceil(maxVal * 1.15) : 10000;

  const ticks = 4;
  let gridLines = "";
  let yLabels = "";
  for (let i = 0; i <= ticks; i++) {
    const val = (maxVal / ticks) * i;
    const y = pad.top + plotH - (val / maxVal) * plotH;
    gridLines += `<line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="var(--border)" stroke-dasharray="3 3" />`;
    const shortVal =
      val >= 100000
        ? `₹${(val / 100000).toFixed(1)}L`
        : val >= 1000
          ? `₹${Math.round(val / 1000)}k`
          : `₹${Math.round(val)}`;
    yLabels += `<text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--muted-fg)">${shortVal}</text>`;
  }

  const groupW = plotW / data.length;
  const barGap = 4;
  const barW = Math.min(
    28,
    Math.max(8, (groupW * 0.65 - (series.length - 1) * barGap) / series.length)
  );
  const totalBarsW = series.length * barW + (series.length - 1) * barGap;

  let barsSvg = "";
  let xLabels = "";

  data.forEach((row, idx) => {
    const cx = pad.left + idx * groupW + groupW / 2;
    const startX = cx - totalBarsW / 2;

    series.forEach((s, sIdx) => {
      const val = Number(row[s.key] || 0);
      const barH = Math.max(0, (val / maxVal) * plotH);
      const x = startX + sIdx * (barW + barGap);
      const y = pad.top + plotH - barH;
      const label = row.month || row.property || "";

      barsSvg += `<rect
        class="chart-bar animate-bar-grow"
        x="${x}" y="${y}" width="${barW}" height="${barH}"
        rx="4" ry="4"
        fill="${s.color}"
        data-label="${label}"
        data-series="${s.name}"
        data-value="${val}"
        style="cursor:pointer;transition:opacity 120ms ease;animation-delay:${idx * 45}ms;"
      />`;
    });

    const rawXLabel = String(row.month || row.property || "");
    const xLabel =
      rawXLabel.length > 14 ? `${rawXLabel.slice(0, 12)}…` : rawXLabel;
    xLabels += `<text x="${cx}" y="${pad.top + plotH + 18}" text-anchor="middle" font-size="11" fill="var(--muted-fg)">${xLabel}</text>`;
  });

  const legendHtml = series
    .map(
      (s) =>
        `<span style="display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--muted-fg);">
          <span style="width:10px;height:10px;border-radius:2px;background:${s.color};display:inline-block;"></span>
          ${s.name}
        </span>`
    )
    .join("");

  container.innerHTML = `
    <div style="position:relative;width:100%;height:100%;">
      <svg viewBox="0 0 ${width} ${height}" width="100%" height="220" role="img" aria-label="Rental Income Chart">
        ${gridLines}
        ${yLabels}
        ${barsSvg}
        ${xLabels}
      </svg>
      <div style="display:flex;justify-content:center;gap:16px;margin-top:-8px;">${legendHtml}</div>
      <div class="chart-tooltip hidden"></div>
    </div>
  `;

  const tooltip = container.querySelector(".chart-tooltip");
  container.querySelectorAll(".chart-bar").forEach((bar) => {
    bar.addEventListener("mouseenter", (e) => {
      bar.style.opacity = "0.85";
      const label = bar.getAttribute("data-label");
      const sName = bar.getAttribute("data-series");
      const val = Number(bar.getAttribute("data-value") || 0);
      tooltip.innerHTML = `<strong>${label}</strong><br/>${sName}: ${formatINR(val)}`;
      tooltip.classList.remove("hidden");
      const rect = container.getBoundingClientRect();
      tooltip.style.left = `${Math.min(e.clientX - rect.left + 10, rect.width - 140)}px`;
      tooltip.style.top = `${Math.max(e.clientY - rect.top - 40, 4)}px`;
    });
    bar.addEventListener("mousemove", (e) => {
      const rect = container.getBoundingClientRect();
      tooltip.style.left = `${Math.min(e.clientX - rect.left + 10, rect.width - 140)}px`;
      tooltip.style.top = `${Math.max(e.clientY - rect.top - 40, 4)}px`;
    });
    bar.addEventListener("mouseleave", () => {
      bar.style.opacity = "1";
      tooltip.classList.add("hidden");
    });
  });
}
