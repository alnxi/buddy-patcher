// Brute-force search for a buddy with high snark, chaos, and wisdom
const USER_ID = "eedfe166-bcf8-4da4-ac97-ed9e314c3d6f";
const CHARSET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_";
const SALT_LEN = 15;

const RARITIES = ["common", "uncommon", "rare", "epic", "legendary"];
const RARITY_WEIGHTS = [60, 25, 10, 4, 1];
const RARITY_FLOOR: Record<string, number> = { common: 5, uncommon: 15, rare: 25, epic: 35, legendary: 61 };

const SPECIES = ["duck","goose","blob","cat","dragon","octopus","owl","penguin","turtle","snail","ghost","axolotl","capybara","cactus","robot","rabbit","mushroom","chonk"];
const EYES = ["·","✦","×","◉","@","°"];
const HATS = ["none","crown","tophat","propeller","halo","wizard","beanie","tinyduck"];
const STATS = ["DEBUGGING","PATIENCE","CHAOS","WISDOM","SNARK"];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s: string): number {
  return Number(BigInt(Bun.hash(s)) & 0xffffffffn);
}

function randomSalt(): string {
  let s = "";
  for (let i = 0; i < SALT_LEN; i++) {
    s += CHARSET[Math.floor(Math.random() * CHARSET.length)];
  }
  return s;
}

function pickWeighted(rng: () => number, weights: number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

function roll(userId: string, salt: string) {
  const key = userId + salt;
  const hash = hashString(key);
  const rng = mulberry32(hash);

  const rarityIdx = pickWeighted(rng, RARITY_WEIGHTS);
  const rarity = RARITIES[rarityIdx];
  const species = SPECIES[Math.floor(rng() * SPECIES.length)];
  const eye = EYES[Math.floor(rng() * EYES.length)];

  let hat: string;
  if (rarity === "common") {
    rng(); // consume the roll
    hat = "none";
  } else {
    hat = HATS[Math.floor(rng() * HATS.length)];
  }

  const shiny = rng() < 0.01;

  // Stats
  const peakIdx = Math.floor(rng() * STATS.length);
  const dumpOptions = STATS.filter((_, i) => i !== peakIdx);
  const dumpIdx = STATS.indexOf(dumpOptions[Math.floor(rng() * dumpOptions.length)]);

  const floor = RARITY_FLOOR[rarity];
  const stats: Record<string, number> = {};

  for (let i = 0; i < STATS.length; i++) {
    let val: number;
    if (i === peakIdx) {
      val = Math.min(100, floor + 50 + Math.floor(rng() * 30));
    } else if (i === dumpIdx) {
      val = Math.max(1, floor - 10 + Math.floor(rng() * 15));
    } else {
      val = floor + Math.floor(rng() * 40);
    }
    stats[STATS[i]] = val;
  }

  return { rarity, species, eye, hat, shiny, stats, salt };
}

// Search for best combo
let best: ReturnType<typeof roll> | null = null;
let bestScore = 0;
let attempts = 0;
const TARGET_STATS = ["SNARK", "CHAOS", "WISDOM"];

console.log("Searching for high SNARK + CHAOS + WISDOM buddy...\n");

const start = Date.now();

while (true) {
  attempts++;
  const salt = randomSalt();
  const result = roll(USER_ID, salt);

  // Only consider epic/legendary for high floors
  if (result.rarity !== "legendary" && result.rarity !== "epic") continue;

  const score = TARGET_STATS.reduce((sum, s) => sum + result.stats[s], 0);

  if (score > bestScore) {
    bestScore = score;
    best = result;
    const elapsed = ((Date.now() - start) / 1000).toFixed(1);
    console.log(`[${attempts} attempts, ${elapsed}s] New best! Score: ${score}/300`);
    console.log(`  ${result.rarity} ${result.species} (${result.eye}) hat:${result.hat} shiny:${result.shiny}`);
    for (const s of STATS) {
      const bar = "█".repeat(Math.floor(result.stats[s] / 5)) + "░".repeat(20 - Math.floor(result.stats[s] / 5));
      const marker = TARGET_STATS.includes(s) ? " ★" : "";
      console.log(`  ${s.padEnd(10)} ${bar} ${result.stats[s]}${marker}`);
    }
    console.log(`  salt: ${result.salt}\n`);

    // If all three target stats are 97+, stop
    if (TARGET_STATS.every(s => result.stats[s] >= 97)) {
      console.log("🎯 PERFECT ROLL! All target stats 97+");
      break;
    }
  }

  // Safety: stop after 500M attempts
  if (attempts >= 500_000_000) {
    console.log("Reached 500M attempts, using best found.");
    break;
  }
}

if (best) {
  console.log(`\nTo apply this buddy, run:`);
  console.log(`  npx any-buddy@latest apply --salt "${best.salt}"`);
  console.log(`\nOr manually patch by replacing "friend-2026-401" with "${best.salt}" in your Claude binary.`);
}
