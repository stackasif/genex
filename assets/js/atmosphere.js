(() => {
  "use strict";
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  let paused = false;
  try { paused = sessionStorage.getItem("genex-motion") === "paused"; } catch {}

  const backdrop = document.createElement("div");
  backdrop.id = "gx-particle-field";
  backdrop.setAttribute("aria-hidden", "true");
  document.body.prepend(backdrop);

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "gx-motion-toggle";
  toggle.innerHTML = '<i class="fa-solid fa-pause" aria-hidden="true"></i>';
  document.body.append(toggle);

  let particles;
  function setMotion() {
    const enabled = !paused && !media.matches;
    root.dataset.gxMotion = enabled ? "playing" : "paused";
    toggle.hidden = media.matches;
    const label = enabled ? "Pause site animation" : "Resume site animation";
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    toggle.firstElementChild.className = enabled ? "fa-solid fa-pause" : "fa-solid fa-play";
    updateParticles();
    window.dispatchEvent(new CustomEvent("genex:motion", { detail: { enabled } }));
  }

  function updateParticles() {
    const running = root.dataset.gxMotion === "playing" && !document.hidden;
    if (!particles && running && window.particlesJS) {
      window.particlesJS(backdrop.id, {
        particles: {
          number: { value: innerWidth < 768 ? 35 : 68, density: { enable: false } },
          color: { value: "#77dfff" },
          opacity: { value: .52, random: true },
          size: { value: 2.2, random: true },
          line_linked: { enable: true, distance: 145, color: "#59bde5", opacity: .18, width: 1 },
          move: { enable: true, speed: .55, direction: "none", random: true, out_mode: "out" },
        },
        interactivity: {
          events: { onhover: { enable: false }, onclick: { enable: false }, resize: true },
        },
        retina_detect: false,
      });
      particles = window.pJSDom.find(({ pJS }) => pJS.canvas.el.parentElement === backdrop)?.pJS;
      return;
    }
    if (!particles || particles.particles.move.enable === running) return;
    particles.particles.move.enable = running;
    cancelAnimationFrame(particles.fn.drawAnimFrame);
    if (running) particles.fn.vendors.draw();
  }

  toggle.addEventListener("click", () => {
    paused = !paused;
    try { sessionStorage.setItem("genex-motion", paused ? "paused" : "playing"); } catch {}
    setMotion();
  });
  media.addEventListener("change", setMotion);
  document.addEventListener("visibilitychange", updateParticles);
  setMotion();
})();
