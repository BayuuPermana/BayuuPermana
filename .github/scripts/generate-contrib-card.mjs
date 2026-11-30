import fs from "node:fs";
import path from "node:path";

const USERNAME = process.env.GITHUB_USERNAME || "BayuuPermana";
const OUTPUT_PATH = process.env.OUTPUT_PATH || "dist/github-metrics.svg";

async function fetchContributionsHtml(username) {
  const res = await fetch(`https://github.com/users/${username}/contributions`, {
    headers: {
      "User-Agent": "BayuuPermana-Profile-Automation",
      Accept: "text/html",
    },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch contributions: HTTP ${res.status}`);
  }
  return res.text();
}

function parseContributions(html) {
  const daysById = new Map();
  const tdRegex =
    /<td\b[^>]*\bdata-date="([^"]+)"[^>]*\bid="([^"]+)"[^>]*\bdata-level="(\d+)"[^>]*>/g;
  for (const match of html.matchAll(tdRegex)) {
    const [, date, id, level] = match;
    daysById.set(id, { date, id, level: Number(level), count: 0 });
  }

  // Handle attribute order variations if any
  if (daysById.size === 0) {
    const fallbackTdRegex = /<td\b[^>]*class="[^"]*ContributionCalendar-day[^"]*"[^>]*>/g;
    for (const match of html.matchAll(fallbackTdRegex)) {
      const tag = match[0];
      const dateMatch = tag.match(/data-date="([^"]+)"/);
      const idMatch = tag.match(/id="([^"]+)"/);
      const levelMatch = tag.match(/data-level="(\d+)"/);
      if (dateMatch && idMatch) {
        daysById.set(idMatch[1], {
          date: dateMatch[1],
          id: idMatch[1],
          level: levelMatch ? Number(levelMatch[1]) : 0,
          count: 0,
        });
      }
    }
  }

  const tipRegex = /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  for (const match of html.matchAll(tipRegex)) {
    const [, targetId, text] = match;
    const entry = daysById.get(targetId);
    if (!entry) continue;
    const countMatch = text.trim().match(/^(\d+)\s+contribution/i);
    entry.count = countMatch ? Number(countMatch[1]) : 0;
  }

  const days = Array.from(daysById.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const headerMatch = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
  const sumCount = days.reduce((acc, d) => acc + d.count, 0);
  const total = headerMatch ? Number(headerMatch[1].replace(/,/g, "")) : sumCount;

  return { days, total };
}

function computeStats(days) {
  let longestStreak = 0;
  let longestStart = "";
  let longestEnd = "";

  let running = 0;
  let runStart = "";
  let busiest = { date: "-", count: 0 };

  for (const day of days) {
    if (day.count > busiest.count) {
      busiest = { date: day.date, count: day.count };
    }
    if (day.count > 0) {
      if (running === 0) runStart = day.date;
      running += 1;
      if (running > longestStreak) {
        longestStreak = running;
        longestStart = runStart;
        longestEnd = day.date;
      }
    } else {
      running = 0;
    }
  }

  // Current streak: allow today (last entry) to be 0 if yesterday had commits
  let currentStreak = 0;
  let currentStart = "";
  let currentEnd = "";
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].count === 0) {
    idx -= 1;
  }
  while (idx >= 0 && days[idx].count > 0) {
    if (currentStreak === 0) currentEnd = days[idx].date;
    currentStart = days[idx].date;
    currentStreak += 1;
    idx -= 1;
  }

  const activeDays = days.filter((d) => d.count > 0).length;
  const last30 = days.slice(-30);

  return {
    longestStreak,
    longestRange: longestStreak > 0 ? `${formatShortDate(longestStart)} - ${formatShortDate(longestEnd)}` : "-",
    currentStreak,
    currentRange: currentStreak > 0 ? `${formatShortDate(currentStart)} - ${formatShortDate(currentEnd)}` : "No active streak",
    busiest,
    activeDays,
    last30,
  };
}

function formatShortDate(iso) {
  if (!iso || iso === "-") return "-";
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function renderSvg({ username, total, stats }) {
  const width = 820;
  const height = 220;
  const bars = stats.last30;
  const maxBar = Math.max(1, ...bars.map((b) => b.count));

  const chartX = 480;
  const chartY = 74;
  const chartW = 304;
  const chartH = 98;
  const barGap = 2;
  const barW = Math.floor((chartW - barGap * (bars.length - 1)) / Math.max(1, bars.length));

  const barElements = bars
    .map((b, i) => {
      const h = b.count === 0 ? 4 : Math.max(8, Math.round((b.count / maxBar) * chartH));
      const x = chartX + i * (barW + barGap);
      const y = chartY + chartH - h;
      const fill =
        b.count === 0
          ? "#1b222c"
          : b.count >= maxBar * 0.7
          ? "#79ff97"
          : "#33E6FA";
      const opacity = b.count === 0 ? "0.8" : "0.95";
      const label = b.count === 1 ? "contribution" : "contributions";
      return `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="2" fill="${fill}" opacity="${opacity}"><title>${b.date}: ${b.count} ${label}</title></rect>`;
    })
    .join("\n    ");

  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${username} Contribution Pulse">
  <defs>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#33E6FA" />
      <stop offset="100%" stop-color="#79ff97" />
    </linearGradient>
  </defs>

  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="#0d1117" stroke="#2f2f2f" />
  <rect x="24" y="24" width="4" height="20" rx="2" fill="url(#accentGrad)" />

  <text x="38" y="40" fill="#f0f6fc" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="16" font-weight="700">
    Contribution Pulse (Public + Private)
  </text>
  <text x="794" y="40" text-anchor="end" fill="#8b949e" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="12">
    @${username} · Last 365 Days
  </text>

  <line x1="24" y1="54" x2="796" y2="54" stroke="#21262d" stroke-width="1" />

  <!-- Stat 1: Total Contributions -->
  <text x="28" y="86" fill="#8b949e" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="12" font-weight="600">TOTAL CONTRIBUTIONS</text>
  <text x="28" y="120" fill="#33E6FA" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="30" font-weight="800">${total.toLocaleString("en-US")}</text>
  <text x="28" y="140" fill="#8b949e" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="12">${stats.activeDays} active days</text>

  <!-- Stat 2: Current Streak -->
  <text x="200" y="86" fill="#8b949e" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="12" font-weight="600">CURRENT STREAK</text>
  <text x="200" y="120" fill="#79ff97" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="30" font-weight="800">${stats.currentStreak}d</text>
  <text x="200" y="140" fill="#8b949e" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="11">${stats.currentRange}</text>

  <!-- Stat 3: Longest Streak -->
  <text x="335" y="86" fill="#8b949e" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="12" font-weight="600">LONGEST STREAK</text>
  <text x="335" y="120" fill="#f0f6fc" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="30" font-weight="800">${stats.longestStreak}d</text>
  <text x="335" y="140" fill="#8b949e" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="11">${stats.longestRange}</text>

  <!-- Peak Day pill -->
  <rect x="28" y="160" width="420" height="36" rx="8" fill="#161b22" stroke="#21262d" />
  <circle cx="46" cy="178" r="4" fill="#79ff97" />
  <text x="58" y="182" fill="#c9d1d9" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="12">
    Peak Day: <tspan fill="#f0f6fc" font-weight="700">${stats.busiest.count} contributions</tspan> on ${formatShortDate(stats.busiest.date)}
  </text>

  <!-- Last 30 Days Momentum -->
  <text x="${chartX}" y="68" fill="#8b949e" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="11" font-weight="600">LAST 30 DAYS MOMENTUM</text>
  <g>
    ${barElements}
  </g>
  <text x="${chartX}" y="192" fill="#8b949e" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="11">30d ago</text>
  <text x="${chartX + chartW}" y="192" text-anchor="end" fill="#8b949e" font-family="Segoe UI, Ubuntu, Sans-Serif" font-size="11">Today</text>
</svg>
`;
}

async function main() {
  const html = await fetchContributionsHtml(USERNAME);
  const { days, total } = parseContributions(html);
  const stats = computeStats(days);
  const svg = renderSvg({ username: USERNAME, total, stats });

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, svg, "utf8");
  console.log(
    `Generated ${OUTPUT_PATH}: total=${total}, currentStreak=${stats.currentStreak}d, longestStreak=${stats.longestStreak}d, peak=${stats.busiest.count} (${stats.busiest.date})`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
