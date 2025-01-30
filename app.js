const canvas = document.getElementById("terrain");
const ctx = canvas.getContext("2d");

const roughnessEl = document.getElementById("roughness");
const erosionEl = document.getElementById("erosion");
const waterEl = document.getElementById("water");
const peaksEl = document.getElementById("peaks");
const valleysEl = document.getElementById("valleys");
const coastEl = document.getElementById("coast");
const eventsEl = document.getElementById("events");

let profile = [];
let phase = 0;
let animateLight = true;

function log(msg) {
  const li = document.createElement("li");
  li.textContent = `${new Date().toLocaleTimeString()} - ${msg}`;
  eventsEl.prepend(li);
  if (eventsEl.children.length > 16) eventsEl.removeChild(eventsEl.lastChild);
}

function midpointDisplacement(size, roughness) {
  const arr = Array(size).fill(0);
  arr[0] = Math.random() * 0.6 + 0.2;
  arr[size - 1] = Math.random() * 0.6 + 0.2;

  let step = size - 1;
  let scale = roughness;

  while (step > 1) {
    const half = Math.floor(step / 2);
    for (let i = 0; i < size - 1; i += step) {
      const mid = i + half;
      const avg = (arr[i] + arr[i + step]) / 2;
      arr[mid] = avg + (Math.random() * 2 - 1) * scale;
    }
    step = half;
    scale *= 0.55;
  }

  return arr.map((x) => Math.max(0.02, Math.min(0.98, x)));
}

function erode(arr, passes) {
  let out = [...arr];
  for (let p = 0; p < passes; p += 1) {
    const next = [...out];
    for (let i = 1; i < out.length - 1; i += 1) {
      next[i] = (out[i - 1] + out[i] * 2 + out[i + 1]) / 4;
    }
    out = next;
  }
  return out;
}

function generate() {
  const rough = Number(roughnessEl.value) / 100;
  const erosion = Number(erosionEl.value);
  profile = midpointDisplacement(513, rough * 0.75 + 0.08);
  profile = erode(profile, erosion);

  const water = Number(waterEl.value) / 100;
  const peaks = profile.filter((x) => x > 0.76).length;
  const valleys = profile.filter((x) => x < water * 0.7).length;
  const coast = profile.reduce((sum, _, i) => {
    if (i === 0) return sum;
    const a = profile[i - 1] > water;
    const b = profile[i] > water;
    return sum + (a !== b ? 1 : 0);
  }, 0);

  peaksEl.textContent = String(peaks);
  valleysEl.textContent = String(valleys);
  coastEl.textContent = String(coast);
  log(`Generated world (roughness ${roughnessEl.value}, erosion ${erosion})`);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  phase += animateLight ? 0.003 : 0;
  const light = (Math.sin(phase) + 1) / 2;

  const skyTop = `hsl(${210 - light * 25} 65% ${18 + light * 22}%)`;
  const skyBottom = `hsl(${220 - light * 30} 55% ${8 + light * 16}%)`;

  const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0, skyTop);
  g.addColorStop(1, skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const water = Number(waterEl.value) / 100;
  const waterY = canvas.height * (0.2 + water * 0.6);

  ctx.fillStyle = `hsla(${198 + light * 10} 72% ${26 + light * 15}% / 0.65)`;
  ctx.fillRect(0, waterY, canvas.width, canvas.height - waterY);

  if (!profile.length) return;

  ctx.beginPath();
  profile.forEach((h, i) => {
    const x = (i / (profile.length - 1)) * canvas.width;
    const y = canvas.height * (0.88 - h * 0.72);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.lineTo(canvas.width, canvas.height);
  ctx.lineTo(0, canvas.height);
  ctx.closePath();

  const mountain = ctx.createLinearGradient(0, 0, 0, canvas.height);
  mountain.addColorStop(0, `hsl(${105 + light * 30} 25% ${38 + light * 14}%)`);
  mountain.addColorStop(1, `hsl(${95 + light * 14} 20% ${16 + light * 7}%)`);
  ctx.fillStyle = mountain;
  ctx.fill();

  ctx.beginPath();
  profile.forEach((h, i) => {
    const x = (i / (profile.length - 1)) * canvas.width;
    const y = canvas.height * (0.88 - h * 0.72);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.strokeStyle = `hsl(${200 + light * 14} 55% 82% / 0.6)`;
  ctx.lineWidth = 2;
  ctx.stroke();

  requestAnimationFrame(draw);
}

document.getElementById("generate").addEventListener("click", generate);
document.getElementById("animate").addEventListener("click", () => {
  animateLight = !animateLight;
  log(animateLight ? "Day-night cycle resumed" : "Day-night cycle paused");
});

[roughnessEl, erosionEl, waterEl].forEach((el) =>
  el.addEventListener("input", () => {
    generate();
  })
);

generate();
draw();
