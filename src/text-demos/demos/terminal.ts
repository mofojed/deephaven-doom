import { TextDemo, animated } from "../TextDemo";
import { TextFrame, clearFrame, gradient, putText } from "../TextFrame";

const COMPANIES: [string, string][] = [
  ["UAC", "Union Aerospace"],
  ["DHVN", "Deephaven Data"],
  ["IMP", "Imp Logistics"],
  ["CACO", "Cacodemon Optics"],
  ["BFG", "BFG Industries"],
  ["ROCK", "Rocket Launch Co"],
  ["PLSM", "Plasma Utilities"],
  ["CHGN", "Chaingun Arms"],
  ["ARCH", "Arch-Vile Medical"],
  ["MANC", "Mancubus Foods"],
  ["REV", "Revenant Bonework"],
  ["BARN", "Baron Realty"],
  ["CYBR", "Cyberdemon Robotics"],
  ["SPDR", "Mastermind AI"],
  ["LOST", "Lost Soul Insurance"],
  ["PINK", "Pinky Gyms"],
  ["ZMBI", "Zombieman Staffing"],
  ["SHTG", "Shotgun Outfitters"],
  ["MEDK", "Medikit Pharma"],
  ["STIM", "Stimpack Health"],
  ["ARMR", "Mega Armor"],
  ["SOUL", "Soulsphere Energy"],
  ["BERS", "Berserk Supplements"],
  ["RAD", "Radsuit Apparel"],
  ["KEYR", "Red Keycard Security"],
  ["KEYB", "Blue Key Locks"],
  ["DEIM", "Deimos Mining"],
  ["PHOB", "Phobos Station"],
  ["HELL", "Hell Knight Defense"],
  ["PAIN", "Pain Elemental"],
  ["ICON", "Icon of Sin"],
  ["SLYR", "Slayer Holdings"],
  ["MARS", "Mars Base REIT"],
  ["TELE", "Teleporter Transit"],
  ["NUKE", "Nukage Waste Mgmt"],
  ["BARL", "Exploding Barrels"],
  ["CHSW", "Chainsaw Forestry"],
  ["GRID", "Canvas Grid Corp"],
  ["WASM", "WebAssembly Labs"],
  ["IDDQ", "IDDQD Holdings"],
  ["IDKF", "IDKFA Armaments"],
  ["E1M1", "Hangar Properties"],
  ["SKUL", "Skull Switch Co"],
  ["CRT", "Phosphor Displays"],
  ["MTRX", "Matrix Systems"],
  ["TORS", "Torus Bakery"],
];

const HEADLINES = [
  "UAC SHARES SOAR AFTER SUCCESSFUL PORTAL TEST ON PHOBOS",
  "DEIMOS GOES MISSING; ANALYSTS DOWNGRADE MARS BASE REIT",
  "BFG INDUSTRIES BEATS ESTIMATES ON STRONG DEMAND FOR 9000 SERIES",
  "DEEPHAVEN GRID RENDERS 5,000 CELLS AT 60 FPS, MARKETS RALLY",
  "MEDIKIT PHARMA RECALLS STIMPACKS: 'ONLY HEALS 10%'",
  "CACODEMON OPTICS UNVEILS NEW SINGLE-EYE CAMERA",
  "LOST SOUL INSURANCE PAYOUTS SPIKE AS SKULLS FLY",
  "IDDQD HOLDINGS REPORTS RECORD UPTIME, NO LOSSES",
];

const SPARK = "▁▂▃▄▅▆▇█";
const HISTORY_LENGTH = 13;
const FLASH_MS = 500;
const FLASH_LEVELS = 12;
const GREEN_FLASH = gradient(
  [
    [0, 0, 0],
    [0, 150, 60],
  ],
  FLASH_LEVELS
);
const RED_FLASH = gradient(
  [
    [0, 0, 0],
    [180, 20, 30],
  ],
  FLASH_LEVELS
);
const UP = "#33ff77";
const DOWN = "#ff4455";
const FLAT = "#aaaaaa";
const PRICE = "#ffffff";
const DIM = "#7f8898";
const AMBER = "#ffb000";
const HEADER = "#88aaff";
const STRIPE = "#0d0f1c";
const TITLE_BG = "#1b2a6b";
// Ticks per second across the whole board
const TICK_RATE = 100;

type Quote = {
  symbol: string;
  name: string;
  open: number;
  last: number;
  bid: number;
  ask: number;
  volume: number;
  history: number[];
  flashTime: number;
  flashUp: boolean;
};

function gaussian() {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
}

function formatVolume(volume: number) {
  if (volume >= 1e6) {
    return `${(volume / 1e6).toFixed(2)}M`;
  }
  return `${(volume / 1e3).toFixed(1)}K`;
}

function sparkline(history: number[]) {
  const min = Math.min(...history);
  const max = Math.max(...history);
  const range = max - min || 1;
  return history
    .map((v) => SPARK[Math.min(SPARK.length - 1, Math.floor(((v - min) / range) * SPARK.length))])
    .join("");
}

function createTerminal(frame: TextFrame) {
  const { columns, rows } = frame;
  const boardRows = rows - 4;
  const quotes: Quote[] = COMPANIES.slice(0, boardRows).map(([symbol, name]) => {
    const open = 5 + Math.random() * 400;
    return {
      symbol,
      name,
      open,
      last: open,
      bid: open - 0.01,
      ask: open + 0.01,
      volume: Math.floor(Math.random() * 2e6),
      history: new Array(HISTORY_LENGTH).fill(open),
      flashTime: -Infinity,
      flashUp: true,
    };
  });
  const headline = `${HEADLINES.join("   ◆   ")}   ◆   `;
  let pendingTicks = 0;
  let lastHistoryTime = 0;

  return animated((time, delta) => {
    pendingTicks += (delta / 1000) * TICK_RATE;
    for (; pendingTicks >= 1; pendingTicks -= 1) {
      const quote = quotes[Math.floor(Math.random() * quotes.length)];
      const next = Math.max(0.5, quote.last * (1 + gaussian() * 0.004));
      quote.flashUp = next >= quote.last;
      quote.flashTime = time;
      quote.last = next;
      const spread = Math.max(0.01, next * 0.0005);
      quote.bid = next - spread * Math.random();
      quote.ask = next + spread * Math.random();
      quote.volume += Math.floor(Math.random() * 5000);
    }
    if (time - lastHistoryTime > 500) {
      lastHistoryTime = time;
      for (const quote of quotes) {
        quote.history.shift();
        quote.history.push(quote.last);
      }
    }

    clearFrame(frame);

    // Title bar with a clock
    putText(frame, 0, 0, " ".repeat(columns), AMBER, TITLE_BG);
    putText(frame, 1, 0, "UAC MARKET TERMINAL  <GO>", AMBER, TITLE_BG);
    const clock = new Date().toISOString().slice(11, 23);
    putText(frame, columns - clock.length - 1, 0, clock, "#ffffff", TITLE_BG);

    putText(frame, 1, 1, "SYMBOL", HEADER);
    putText(frame, 8, 1, "NAME", HEADER);
    putText(frame, 29, 1, "LAST".padStart(9), HEADER);
    putText(frame, 39, 1, "CHG".padStart(8), HEADER);
    putText(frame, 48, 1, "%CHG".padStart(8), HEADER);
    putText(frame, 57, 1, "BID".padStart(9), HEADER);
    putText(frame, 67, 1, "ASK".padStart(9), HEADER);
    putText(frame, 77, 1, "VOLUME".padStart(9), HEADER);
    putText(frame, 87, 1, "TREND", HEADER);

    let advancers = 0;
    let decliners = 0;
    let totalVolume = 0;
    quotes.forEach((quote, i) => {
      const row = i + 2;
      const stripe = i % 2 === 1 ? STRIPE : "";
      putText(frame, 0, row, " ".repeat(columns), PRICE, stripe);

      const change = quote.last - quote.open;
      const percent = (change / quote.open) * 100;
      const color = change > 0 ? UP : change < 0 ? DOWN : FLAT;
      if (change > 0) advancers += 1;
      if (change < 0) decliners += 1;
      totalVolume += quote.volume;

      const age = time - quote.flashTime;
      const level = age < FLASH_MS ? Math.floor((1 - age / FLASH_MS) * (FLASH_LEVELS - 1)) : 0;
      const flash = level > 0 ? (quote.flashUp ? GREEN_FLASH : RED_FLASH)[level] : stripe;
      const arrow = change > 0 ? "▲" : change < 0 ? "▼" : " ";

      putText(frame, 1, row, quote.symbol.padEnd(6), AMBER, stripe);
      putText(frame, 8, row, quote.name.padEnd(20), DIM, stripe);
      putText(frame, 29, row, quote.last.toFixed(2).padStart(9), PRICE, flash);
      putText(frame, 39, row, `${arrow}${Math.abs(change).toFixed(2).padStart(7)}`, color, flash);
      putText(frame, 48, row, `${percent >= 0 ? "+" : ""}${percent.toFixed(2)}%`.padStart(8), color, stripe);
      putText(frame, 57, row, quote.bid.toFixed(2).padStart(9), DIM, stripe);
      putText(frame, 67, row, quote.ask.toFixed(2).padStart(9), DIM, stripe);
      putText(frame, 77, row, formatVolume(quote.volume).padStart(9), DIM, stripe);
      const trend = quote.history[HISTORY_LENGTH - 1] >= quote.history[0] ? UP : DOWN;
      putText(frame, 87, row, sparkline(quote.history), trend, stripe);
    });

    const summary = rows - 2;
    putText(frame, 1, summary, `ADV ${advancers}`, UP);
    putText(frame, 10, summary, `DEC ${decliners}`, DOWN);
    putText(frame, 19, summary, `VOL ${formatVolume(totalVolume)}`, DIM);
    putText(frame, 34, summary, `TICKS/S ${TICK_RATE}`, DIM);

    // News crawl along the bottom
    const offset = Math.floor(time / 80) % headline.length;
    const crawl = (headline + headline).slice(offset, offset + columns);
    putText(frame, 0, rows - 1, crawl, "#000000", AMBER);
  });
}

const terminal: TextDemo = {
  id: "terminal",
  name: "Market terminal",
  description:
    "A trading terminal with 100 price ticks a second. Changed prices flash green or red, changes are coloured by direction, each row has a sparkline, and headlines crawl along the bottom. The closest of the demos to what a grid usually shows.",
  benchmark: true,
  create: createTerminal,
};

export default terminal;
