// Original cut-paper landscapes. Inline SVG keeps motion independent of GPU APIs.
const colors = [
  ["#e7eee2", "#bbdfdc", "#ffdfae", "#a0bcaa", "#669d8c", "#397868", "#174c44"],
  ["#e4edf1", "#a9d7ec", "#ffeed7", "#a3bed2", "#7096ae", "#446980", "#233f58"],
  ["#fff0de", "#ffcab3", "#fff1be", "#eabb83", "#be8e66", "#7c7955", "#405442"],
  ["#eae7f5", "#817bb3", "#ffc6af", "#b4a3c8", "#897db0", "#535787", "#333960"],
  ["#e2f1ea", "#8cdacb", "#fff3bc", "#87bfaa", "#579a8d", "#2e746f", "#174f56"],
  ["#f6eddb", "#edbb84", "#ffe7a8", "#c1976a", "#997552", "#6e7151", "#354e40"],
  ["#e6edf8", "#466898", "#efa9a0", "#987e9c", "#555b86", "#39466f", "#1a2d51"],
];
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const stars = repeat(
  25,
  (i) =>
    `<circle cx="${300 + ((i * 137) % 490)}" cy="${10 + ((i * 19) % 66)}" r="${(i % 3) * 0.4 + 0.65}" fill="#fff9db"/>`,
);
const bird =
  '<path d="M-10 0Q-3 -1 0 5Q3 -2 10 -3" stroke="#284b52" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
const birds = `<g class="birds"><g transform="translate(383 51)">${bird}</g><g transform="translate(414 36) scale(.75)">${bird}</g><g transform="translate(426 58) scale(.55)">${bird}</g></g>`;
const cottage =
  '<path fill="#fff3cc" d="M-16 0v-20L0-32l16 12V0Z"/><path fill="#9d4936" d="M-21-18L0-36l21 18H14L0-29l-14 11Z"/><path fill="#36504e" d="M-4 0v-13h8V0Z"/>';
function subject(v) {
  switch (v) {
    case 0:
      return (
        birds +
        '<g class="glints" stroke="#fff8e1" stroke-width="2" stroke-linecap="round"><path d="M490 135h44m-24 6h65m-31 6h-20m-42 5h52"/></g>'
      );
    case 1:
      return `<path d="M180 105L810 -1" stroke="#304859" fill="none" stroke-width="2"/><g class="gondola"><g transform="translate(563 41)"><path d="M-9 1L9-2M0 0V18" stroke="#304859" stroke-width="4"/><rect x="-29" y="17" width="58" height="43" rx="12" fill="#cc5137"/><rect x="-26" y="22" width="52" height="20" rx="5" fill="#243e52"/><path stroke="#ffe5c5" stroke-width="2" d="M-9 22v20M9 22v20M-28 48h56"/><path stroke="#fff" opacity=".35" stroke-width="3" d="M-16 25l-6 12M1 25l-6 12"/></g></g>`;
    case 2:
      return `<g transform="translate(585 80)"><path fill="#fff5d8" d="M-24 65L-13 -3H13L24 65Z"/><path fill="#a85539" d="M-19 0L0 -21L19 0Z"/><path fill="#654237" d="M-5 63V41h10v22ZM-3 20h6v9h-6Z"/><g class="mill">${repeat(4, (i) => `<g transform="rotate(${i * 90})"><path d="M0 0V-57" stroke="#654237" stroke-width="3"/><path d="M1-15V-56H14L9-15Z" fill="#fff6e0" stroke="#985036" stroke-width="1.5"/></g>`)}<circle r="6" fill="#6e3f2d"/></g></g><g transform="translate(672 144) scale(.8)">${cottage}</g>`;
    case 3:
      return `<g class="balloon" transform="translate(570 65)"><g class="float"><path fill="#ffcb87" d="M-10 32C-71-42 70-42 10 32Z"/><path fill="#c35859" d="M-10 32C-71-42 6-31 -5 32ZM10 32C71-42 -6-31 5 32Z"/><path fill="#fff0c8" d="M-3 32C-20-42 20-42 3 32Z"/><path d="M-9 32l4 12m14-12L5 44" stroke="#523956"/><rect x="-6" y="42" width="12" height="9" rx="2" fill="#714853"/></g></g>`;
    case 4:
      return (
        birds +
        `<g class="boat"><g transform="translate(568 145)"><path d="M-33-7H33L20 3H-22Z" fill="#174753"/><path d="M0-9V-73" stroke="#325968" stroke-width="2"/><path d="M-3-66L-32-10H-3Z" fill="#fff9da"/><path d="M4-56Q22-41 30-10H4Z" fill="#eb7950"/><path d="M-46 5h82m-114 4h56" stroke="#fff8da" stroke-width="2"/></g></g>`
      );
    case 5:
      return `<g transform="translate(578 144)"><path d="M-21 0L-12-74H12L21 0Z" fill="#fff3cc"/><path d="M-17-28L-15-48H15L17-28Z" fill="#c75e3e"/><rect x="-11" y="-92" width="22" height="19" fill="#443b38"/><path d="M-17-92L0-105L17-92Z" fill="#b04e35"/><path d="M-18-73H18" stroke="#49392f" stroke-width="5"/><path class="beam" d="M0-83L-310-141L-302-20Z" fill="#fffbc1" opacity=".52"/><circle cy="-83" r="6" fill="#fff6aa"/><path d="M-4 0V-19h8V0Z" fill="#714332"/></g><g transform="translate(622 144)">${cottage}</g>`;
    case 6:
      return `<path class="trail" d="M291 99C355 22 512 130 492 82C471 34 436 112 581 55" stroke="#fff2d7" stroke-dasharray="5 6" stroke-width="2" fill="none"/><g class="plane"><path d="M556 48L626 29L587 80L581 58Z" fill="#fff8df"/><path d="M581 58L626 29L587 66L571 75Z" fill="#ffbd94"/><path d="M571 75L581 58L587 66Z" fill="#bf7e75"/></g>`;
  }
}
export function landscape(v) {
  const [base, sky, horizon, far, mid, near, ink] = colors[v];
  const night = v === 3 || v === 6,
    lake = [0, 4, 5, 6].includes(v);
  const sunX = [548, 458, 455, 448, 476, 477, 459][v];
  const forest = repeat(52, (i) => {
    const x = 640 + i * 3.5,
      y = 172 - (x - 640) * 0.37,
      h = 7 + (((i * 73) % 29) * (x - 620)) / 135;
    return `<path d="M${x - 6} ${y + 4}l6 -${h}l6 ${h}Z"/>`;
  });
  return `<div class="land" aria-hidden="true" style="--base:${base}"><svg preserveAspectRatio="xMaxYMid slice" viewBox="0 0 800 180" xmlns="http://www.w3.org/2000/svg" focusable="false">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".8" stop-color="${horizon}"/></linearGradient><linearGradient id="mist"><stop stop-color="${base}"/><stop offset="1" stop-color="${base}" stop-opacity="0"/></linearGradient></defs>
 <rect width="800" height="180" fill="url(#sky)"/>
 ${night ? '<g class="stars">' + stars + "</g>" : ""}
 <g class="rise"><circle cx="${sunX}" cy="69" r="52" fill="#fffaeb" opacity=".23"/><circle cx="${sunX}" cy="69" r="36" fill="${night ? "#fff4d2" : "#ffd185"}"/></g>
 <path class="cloud" fill="#fff8eb" opacity=".64" d="M266 50q43-6 66-4q20-10 48-1l31 5ZM618 34q36-5 52-4q21-13 56-1l38 5Z"/>
 <path fill="${far}" d="M0 123L237 66L288 89L358 69L492 119L650 70L683 83L778 45L810 77V180H0Z"/>
 ${v === 1 ? '<path fill="#fffaf0" d="M614 81L650 70L683 83L673 82L649 76L641 81L634 79Z M728 65L778 45L800 67L778 55L762 63L760 59Z"/>' : ""}
 <path fill="${mid}" d="M0 120Q220 42 379 103T668 99Q710 73 820 78V180H0Z"/>
 <path fill="${near}" d="M0 170Q219 61 401 125Q553 163 824 87V180H0Z"/>
 ${lake ? '<path fill="' + (v === 4 ? "#57b7b6" : horizon) + '" d="M262 129H747L556 180H188Z"/><path d="M388 136h82m-40 9h90m-108 10h63" stroke="#fff" opacity=".5" stroke-width="2"/>' : ""}
 ${v === 5 ? '<path fill="' + ink + '" d="M470 164L540 140H630L787 180H400Z"/>' : ""}
 ${subject(v)}
 <g class="ridge" fill="${ink}"><path d="M0 185V120Q245 84 496 185ZM540 185Q677 174 825 89V185Z"/>${forest}</g>
 <rect width="340" height="180" fill="url(#mist)"/></svg></div>`;
}
const reduce = () =>
  document.body.classList.contains("quiet") ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;
function play(node, from, ms = 400, delay = 0) {
  if (!node?.animate || reduce()) return;
  node.animate([from, { opacity: 1, transform: "none" }], {
    duration: ms,
    delay,
    easing: "cubic-bezier(.18,.74,.23,1)",
    fill: "backwards",
  });
}
export function animateTab(tab, origin) {
  if (reduce()) return;
  const nav = document.querySelector("nav .current"),
    rect = nav.getBoundingClientRect();
  if (origin && origin.top === rect.top)
    play(
      nav.querySelector("i"),
      {
        transform: `translateX(${origin.left - rect.left}px) scaleX(${origin.width / rect.width})`,
      },
      340,
    );
  document.querySelector(".land")?.classList.add("live");
  play(
    document.querySelector("main h1"),
    { opacity: 0.3, transform: "translateY(10px)" },
    440,
  );
  const groups = [
    ".tools section,.weekday",
    ".row",
    ".pair section,.habit",
    ".agenda,.month button",
    ".grid section",
    ".summary>div,.grid section",
    ".grid section",
  ];
  const moves = [
    "translateY(12px)",
    "translateX(-16px)",
    "translateY(10px) scale(.98)",
    "scale(.97)",
    "rotate(-1.8deg) translateY(17px)",
    "translateY(14px)",
    "perspective(700px) rotateX(-12deg) translateY(14px)",
  ];
  Array.from(document.querySelectorAll(groups[tab]))
    .slice(0, 50)
    .forEach((node, i) =>
      play(
        node,
        { opacity: 0.3, transform: moves[tab] },
        390,
        tab === 3 ? Math.floor((i + 6) / 7) * 32 : Math.min(i, 7) * 35,
      ),
    );
  document
    .querySelectorAll("main meter,.bars span")
    .forEach((node) =>
      play(
        node,
        { transform: node.tagName === "METER" ? "scaleX(.12)" : "scaleY(.1)" },
        550,
        80,
      ),
    );
}
export function feedback(before, after) {
  if (reduce()) return;
  const pop = (node) =>
    play(node, { transform: "scale(.66) rotate(-15deg)" }, 270);
  const old = new Map(before.items.map((x) => [x.id, x]));
  for (const x of after.items) {
    const was = old.get(x.id);
    if (!was) continue;
    if (was.checked !== x.checked || was.log.length !== x.log.length)
      document
        .querySelectorAll('[data-action^="check:' + x.id + '"]')
        .forEach((node) => {
          if (node.dataset.action.split(":")[1] === x.id) pop(node);
        });
    if (was.priority !== x.priority)
      pop(document.querySelector('[data-action="pin:' + x.id + '"]'));
  }
  if (
    document.querySelector(".drinks") &&
    JSON.stringify(before.days) !== JSON.stringify(after.days)
  ) {
    play(
      document.querySelector(".drinks meter"),
      { transform: "scaleX(.8)" },
      350,
    );
    play(
      document.querySelector(".drinks .digits"),
      { transform: "translateY(5px)" },
      270,
    );
  }
}
