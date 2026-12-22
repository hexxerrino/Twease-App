export type Artwork = "risograph" | "marbled";

export type ArtworkPath = {
  path: string;
  color: string;
  opacity: number;
  strokeWidth?: number;
  clip?: string;
};

const heart = [
  [0, 0.88],
  [-0.24, 0.7, -1.02, 0.21, -1, -0.37],
  [-0.98, -0.91, -0.3, -1.04, 0, -0.57],
  [0.26, -1.04, 0.98, -0.95, 1, -0.41],
  [1.01, 0.13, 0.29, 0.65, 0, 0.88],
];

const rounding = (value: number) => Math.round(value * 10) / 10;

function seedRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

    return seed / 4294967296;
  };
}

function heartPath(x: number, y: number, size: number, tilt: number) {
  const cos = Math.cos(tilt) * size;
  const sin = Math.sin(tilt) * size;

  return heart.map((segment, index) => {
    const points = [];
    for (let coordinate = 0; coordinate < segment.length; coordinate += 2) {
      const px = segment[coordinate];
      const py = segment[coordinate + 1];
      points.push(rounding(x + px * cos - py * sin), rounding(y + px * sin + py * cos));
    }

    return (index === 0 ? "M" : "C") + points.join(" ");
  }).join("") + "Z";
}

function paperGrain(width: number, height: number): ArtworkPath[] {
  const random = seedRandom(46780);
  const dark: string[] = [];
  const light: string[] = [];
  const spacing = Math.max(7, Math.sqrt(width * height / 3500));

  for (let y = 0; y < height; y += spacing) {
    for (let x = 0; x < width; x += spacing) {
      const px = rounding(x + random() * spacing);
      const py = rounding(y + random() * spacing);
      const stroke = `M${px} ${py}l${rounding(random() * 1.7 + 0.3)} ${rounding(random() - 0.5)}`;
      (random() > 0.46 ? dark : light).push(stroke);
    }
  }

  return [
    { path: dark.join(""), color: "#a57449", opacity: 0.16, strokeWidth: 0.75 },
    { path: light.join(""), color: "#fff8e9", opacity: 0.57, strokeWidth: 1.1 },
  ];
}

function risograph(width: number, height: number): ArtworkPath[] {
  const paths: ArtworkPath[] = [];
  const size = Math.min(width * 0.25, height * 0.23, 235);
  const random = seedRandom(21411);
  const hearts = [
    { x: 0.92, y: 0.13, size: 0.88, tilt: -0.27, color: "#ca7462" },
    { x: 0.99, y: 0.29, size: 0.54, tilt: 0.33, color: "#9e4338" },
    { x: 0.75, y: 0.075, size: 0.31, tilt: -0.44, color: "#df9a81" },
    { x: 0.03, y: 0.82, size: 0.91, tilt: -0.38, color: "#9e4338" },
    { x: 0.18, y: 0.95, size: 0.78, tilt: 0.39, color: "#cf7863" },
    { x: 0.03, y: 1.012, size: 0.5, tilt: -0.28, color: "#e1967e" },
  ];

  for (const mark of hearts) {
    const cx = width * mark.x;
    const cy = height * mark.y;
    const radius = size * mark.size;
    const path = heartPath(cx, cy, radius, mark.tilt);
    paths.push({ path, color: mark.color, opacity: 0.72 });

    // A clipped dot screen breaks up the ink and makes the overprints visible.
    const spacing = Math.max(2.6, radius / 37);
    const dots = [];
    for (let y = cy - radius * 1.25; y < cy + radius * 1.25; y += spacing) {
      for (let x = cx - radius * 1.25; x < cx + radius * 1.25; x += spacing) {
        const px = rounding(x + (random() - 0.5) * spacing * 0.5);
        const py = rounding(y + (random() - 0.5) * spacing * 0.5);
        dots.push(`M${px} ${py}h0.3`);
      }
    }

    paths.push({ path: dots.join(""), clip: path, color: "#f9dec3", opacity: 0.56, strokeWidth: spacing * 0.46 });
  }

  paths.push(
    { path: heartPath(width * 0.13, height * 0.72, size * 0.54, 0.2), color: "#a7473d", opacity: 0.59, strokeWidth: 1.7 },
    { path: heartPath(width * 0.86, height * 0.32, size * 0.24, -0.55), color: "#a7473d", opacity: 0.62, strokeWidth: 1.5 },
    { path: heartPath(width * 0.065, height * 0.14, size * 0.16, -0.45), color: "#b55d4e", opacity: 0.49, strokeWidth: 1.4 },
  );

  return paths;
}

function marbled(width: number, height: number): ArtworkPath[] {
  const colors = ["#d6806d", "#b86459", "#e5aa79", "#df9b86", "#c68954", "#e9ae98"];
  const size = Math.min(width * 0.62, height * 0.53, 650);
  const random = seedRandom(32889);
  const paths: ArtworkPath[] = [];
  const corners = [
    { x: width * 0.035, y: height * 0.105, tilt: -0.43 },
    { x: width * 0.965, y: height * 0.895, tilt: Math.PI - 0.43 },
  ];

  for (const corner of corners) {
    // Twist parallel ribbons through the same flow field to keep their edges from crossing.
    for (let strand = 0; strand < 34; strand++) {
      const offset = (strand - 16.5) * 0.045;
      const thickness = (0.008 + random() ** 2 * 0.039);
      const upper = [];
      const lower = [];

      for (let index = 0; index <= 64; index++) {
        const t = index / 64;
        const x = t * 2.8 - 1.4;
        const y = offset + 0.15 * Math.sin(x * 3);
        const taper = Math.sin(t * Math.PI) ** 1.5;
        upper.push(marblePoint(x, y - thickness * taper, size, corner));
        lower.push(marblePoint(x, y + thickness * taper, size, corner));
      }

      paths.push({
        path: "M" + upper.join("L") + "L" + lower.reverse().join("L") + "Z",
        color: colors[strand % colors.length],
        opacity: 0.23 + random() * 0.26,
      });
    }
  }

  return paths;
}

function marblePoint(x: number, y: number, size: number, corner: { x: number; y: number; tilt: number }) {
  const radius = Math.hypot(x, y);
  const twist = 3.65 * Math.exp(-radius * radius * 3.4);
  const angle = Math.atan2(y, x) + corner.tilt + twist;
  const px = corner.x + Math.cos(angle) * radius * size;
  const py = corner.y + Math.sin(angle) * radius * size * 0.77;

  return `${rounding(px)} ${rounding(py)}`;
}

export function drawPaths(artwork: Artwork, width: number, height: number): ArtworkPath[] {
  const illustration = artwork === "risograph" ? risograph(width, height) : marbled(width, height);

  return [...paperGrain(width, height), ...illustration];
}
