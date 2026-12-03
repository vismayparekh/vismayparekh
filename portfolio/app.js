const stages = {
  build: ["Build the application", "Connect a React interface to Python APIs, retrieval pipelines, and model or tool calls."],
  deploy: ["Deploy with GitOps", "Package services in Docker, define releases with Helm, and use Argo CD to synchronize Kubernetes or OpenShift."],
  observe: ["Observe and evaluate", "Trace prompts and tool calls with Langfuse. Use latency, token usage, and evaluations to guide improvements."],
};

const nodes = [...document.querySelectorAll("[data-stage]")];
const diagram = document.querySelector(".diagram");
const canvas = diagram.querySelector("canvas");
const context = canvas.getContext("2d");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let selected = 0;
let points = [];
let width = 0;
let height = 0;
let frame = 0;
let visible = false;

function draw(time = 0) {
  if (!context) return;
  context.clearRect(0, 0, width, height);
  const middle = height / 2;
  for (const [index, x] of points.entries()) {
    const active = index === selected;
    const radius = active ? 43 : 32;
    context.strokeStyle = active ? "#8ef3cc" : "#41617c";
    context.beginPath();
    context.arc(x, middle, radius + (active && !motion.matches ? Math.sin(time / 500) * 3 : 0), 0, Math.PI * 2);
    context.stroke();
    if (index === points.length - 1) continue;
    const next = points[index + 1];
    context.beginPath();
    context.moveTo(x, middle);
    context.lineTo(next, middle);
    context.stroke();
    if (!motion.matches) {
      const position = ((time / 1900 + index / 2) % 1) * (next - x) + x;
      context.fillStyle = "#8ef3cc";
      context.beginPath();
      context.arc(position, middle, 3.5, 0, Math.PI * 2);
      context.fill();
    }
  }
}

function resize() {
  if (!context) return;
  const bounds = diagram.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  width = bounds.width;
  height = bounds.height;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  points = nodes.map(node => {
    const box = node.getBoundingClientRect();
    return box.left + box.width / 2 - bounds.left;
  });
  draw();
}

function animate(time) {
  draw(time);
  frame = requestAnimationFrame(animate);
}

function updateMotion() {
  cancelAnimationFrame(frame);
  if (context && visible && !document.hidden && !motion.matches) {
    frame = requestAnimationFrame(animate);
  } else {
    draw();
  }
}

nodes.forEach((node, index) => {
  node.addEventListener("click", () => {
    selected = index;
    nodes.forEach((button, buttonIndex) => {
      button.setAttribute("aria-pressed", String(buttonIndex === selected));
    });
    const [title, description] = stages[node.dataset.stage];
    document.querySelector("#stage-title").textContent = title;
    document.querySelector("#stage-text").textContent = description;
    draw();
  });
});

new ResizeObserver(resize).observe(diagram);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  updateMotion();
}).observe(diagram);
motion.addEventListener("change", updateMotion);
document.addEventListener("visibilitychange", updateMotion);

const status = document.querySelector("#copy-status");
document.querySelectorAll(".prompt").forEach(button => {
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.textContent.trim());
      status.textContent = "Question copied. Paste it into FolioBot.";
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(button);
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "Question selected. Copy it and paste it into FolioBot.";
    }
  });
});

const progress = document.querySelector("#progress");
function updateProgress() {
  const page = document.documentElement;
  const available = page.scrollHeight - page.clientHeight;
  const fraction = available > 0 ? Math.max(0, Math.min(1, window.scrollY / available)) : 0;
  progress.style.transform = `scaleX(${fraction})`;
}
window.addEventListener("scroll", updateProgress, { passive: true });
new ResizeObserver(updateProgress).observe(document.body);
