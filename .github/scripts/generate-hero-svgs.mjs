import fs from "node:fs";
import path from "node:path";

const OUTPUT_DIR = process.env.OUTPUT_DIR || "dist";

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function renderHeroHeader() {
  const title = escapeXml("Bayu Permana");
  const subtitle = escapeXml("Full Stack Developer | Data & AI Builder");

  return `<svg width="854" height="190" viewBox="0 0 854 190" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title} — ${subtitle}">
  <defs>
    <linearGradient id="heroWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0d1117" />
      <stop offset="55%" stop-color="#0e3b5c" />
      <stop offset="100%" stop-color="#1f6feb" />
    </linearGradient>
    <linearGradient id="titleGlow" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#33E6FA" />
      <stop offset="100%" stop-color="#79ff97" />
    </linearGradient>
  </defs>

  <style>
    .hero-title {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      font-size: 46px;
      font-weight: 700;
      letter-spacing: -0.5px;
      animation: heroFadeIn 0.9s ease-out forwards;
    }
    .hero-desc {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      font-size: 16px;
      font-weight: 500;
      letter-spacing: 0.3px;
      animation: heroFadeIn 1.2s ease-out forwards;
    }
    @keyframes heroFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
  </style>

  <g>
    <path fill="url(#heroWaveGrad)" opacity="0.45" d="M0 0 L0 115 Q213.5 155 427 125 T854 145 L854 0 Z">
      <animate
        attributeName="d"
        dur="20s"
        repeatCount="indefinite"
        calcMode="spline"
        keyTimes="0;0.333;0.667;1"
        keySplines="0.2 0 0.2 1;0.2 0 0.2 1;0.2 0 0.2 1"
        values="M0 0 L0 115 Q213.5 155 427 125 T854 145 L854 0 Z;M0 0 L0 135 Q213.5 150 427 130 T854 120 L854 0 Z;M0 0 L0 155 Q213.5 125 427 155 T854 120 L854 0 Z;M0 0 L0 115 Q213.5 155 427 125 T854 145 L854 0 Z"
      />
    </path>
    <path fill="url(#heroWaveGrad)" opacity="0.45" d="M0 0 L0 125 Q213.5 170 427 140 T854 150 L854 0 Z">
      <animate
        attributeName="d"
        dur="20s"
        repeatCount="indefinite"
        begin="-10s"
        calcMode="spline"
        keyTimes="0;0.333;0.667;1"
        keySplines="0.2 0 0.2 1;0.2 0 0.2 1;0.2 0 0.2 1"
        values="M0 0 L0 125 Q213.5 170 427 140 T854 150 L854 0 Z;M0 0 L0 140 Q213.5 110 427 110 T854 130 L854 0 Z;M0 0 L0 135 Q213.5 115 427 140 T854 155 L854 0 Z;M0 0 L0 125 Q213.5 170 427 140 T854 150 L854 0 Z"
      />
    </path>
  </g>

  <text x="50%" y="40%" text-anchor="middle" dominant-baseline="middle" fill="#33E6FA" class="hero-title">${title}</text>
  <text x="50%" y="63%" text-anchor="middle" dominant-baseline="middle" fill="#79ff97" class="hero-desc">${subtitle}</text>
</svg>
`;
}

function renderTypingTagline() {
  const width = 720;
  const height = 46;
  const lines = [
    "Full Stack Developer",
    "Data & AI Enthusiast",
    "TypeScript & Python Builder",
    "Automating Workflows & Shipping Fast",
  ];

  const slotSec = 3.2;
  const totalSec = Number((lines.length * slotSec).toFixed(2));
  const charPx = 12.2;

  const lineBlocks = lines
    .map((line, index) => {
      const start = index * slotSec;
      const typeEnd = start + 1.3;
      const holdEnd = start + 2.55;
      const eraseEnd = start + 3.05;

      const t0 = (start / totalSec).toFixed(4);
      const t1 = (typeEnd / totalSec).toFixed(4);
      const t2 = (holdEnd / totalSec).toFixed(4);
      const t3 = (eraseEnd / totalSec).toFixed(4);

      const textWidth = Math.ceil(line.length * charPx) + 28;
      const centerX = width / 2;
      const startX = Math.round(centerX - textWidth / 2);

      // Build sequential SMIL keyTimes within [0, 1]
      const keyTimes = index === 0
        ? `0;${t1};${t2};${t3};1`
        : `0;${t0};${t1};${t2};${t3};1`;

      const widthValues = index === 0
        ? `0;${textWidth};${textWidth};0;0`
        : `0;0;${textWidth};${textWidth};0;0`;

      const opacityValues = index === 0
        ? `1;1;1;0;0`
        : `0;1;1;1;0;0`;

      const escaped = escapeXml(line);
      const clipId = `typeClip${index}`;

      return `  <defs>
    <clipPath id="${clipId}">
      <rect x="${startX}" y="4" width="0" height="38">
        <animate
          attributeName="width"
          dur="${totalSec}s"
          repeatCount="indefinite"
          keyTimes="${keyTimes}"
          values="${widthValues}"
        />
      </rect>
    </clipPath>
  </defs>
  <g clip-path="url(#${clipId})">
    <animate
      attributeName="opacity"
      dur="${totalSec}s"
      repeatCount="indefinite"
      calcMode="discrete"
      keyTimes="${keyTimes}"
      values="${opacityValues}"
    />
    <text
      x="${centerX}"
      y="25"
      text-anchor="middle"
      dominant-baseline="middle"
      fill="#33E6FA"
      font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace"
      font-size="20"
      font-weight="600"
    >${escaped}</text>
  </g>`;
    })
    .join("\n");

  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(lines.join(" | "))}">
${lineBlocks}
</svg>
`;
}

function renderHeroFooter() {
  return `<svg width="854" height="100" viewBox="0 0 854 100" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Footer Wave">
  <defs>
    <linearGradient id="footerWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0d1117" />
      <stop offset="55%" stop-color="#0e3b5c" />
      <stop offset="100%" stop-color="#1f6feb" />
    </linearGradient>
  </defs>

  <g>
    <path fill="url(#footerWaveGrad)" opacity="0.45" d="M0 100 L0 45 Q213.5 10 427 38 T854 25 L854 100 Z">
      <animate
        attributeName="d"
        dur="20s"
        repeatCount="indefinite"
        calcMode="spline"
        keyTimes="0;0.333;0.667;1"
        keySplines="0.2 0 0.2 1;0.2 0 0.2 1;0.2 0 0.2 1"
        values="M0 100 L0 45 Q213.5 10 427 38 T854 25 L854 100 Z;M0 100 L0 30 Q213.5 20 427 40 T854 48 L854 100 Z;M0 100 L0 20 Q213.5 45 427 22 T854 45 L854 100 Z;M0 100 L0 45 Q213.5 10 427 38 T854 25 L854 100 Z"
      />
    </path>
    <path fill="url(#footerWaveGrad)" opacity="0.45" d="M0 100 L0 35 Q213.5 5 427 30 T854 20 L854 100 Z">
      <animate
        attributeName="d"
        dur="20s"
        repeatCount="indefinite"
        begin="-10s"
        calcMode="spline"
        keyTimes="0;0.333;0.667;1"
        keySplines="0.2 0 0.2 1;0.2 0 0.2 1;0.2 0 0.2 1"
        values="M0 100 L0 35 Q213.5 5 427 30 T854 20 L854 100 Z;M0 100 L0 25 Q213.5 50 427 45 T854 32 L854 100 Z;M0 100 L0 30 Q213.5 45 427 25 T854 18 L854 100 Z;M0 100 L0 35 Q213.5 5 427 30 T854 20 L854 100 Z"
      />
    </path>
  </g>
</svg>
`;
}

function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const outputs = [
    ["hero-header.svg", renderHeroHeader()],
    ["typing-tagline.svg", renderTypingTagline()],
    ["hero-footer.svg", renderHeroFooter()],
  ];

  for (const [filename, content] of outputs) {
    const outPath = path.join(OUTPUT_DIR, filename);
    fs.writeFileSync(outPath, content, "utf8");
    console.log(`Generated ${outPath}`);
  }
}

main();
