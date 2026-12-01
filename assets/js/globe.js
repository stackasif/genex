(() => {
  "use strict";

  const host = document.querySelector(".gx-globe");
  const coastlines = window.genexCoastlines;
  const three = window.THREE;
  if (!host || !coastlines) return;

  const radians = Math.PI / 180;
  const longitude = 137 * radians;
  const latitude = -14 * radians;
  const radius = 1.48;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let renderer;
  try {
    if (three) renderer = new three.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch {}

  if (!renderer) {
    drawFallback();
    return;
  }

  const scene = new three.Scene();
  const camera = new three.PerspectiveCamera(32, 1, .1, 50);
  camera.position.z = 7.1;
  const world = new three.Group();
  const tilt = new three.Group();
  tilt.rotation.x = latitude;
  tilt.add(world);
  world.rotation.y = -longitude;
  scene.add(tilt);

  function position(lon, lat, distance = radius) {
    const lonRad = lon * radians;
    const latRad = lat * radians;
    return new three.Vector3(
      distance * Math.cos(latRad) * Math.sin(lonRad),
      distance * Math.sin(latRad),
      distance * Math.cos(latRad) * Math.cos(lonRad),
    );
  }

  function line(points, color, opacity) {
    return new three.Line(
      new three.BufferGeometry().setFromPoints(points),
      new three.LineBasicMaterial({ color, transparent: true, opacity }),
    );
  }

  scene.add(new three.AmbientLight(0x8acafa, 1.35));
  const keyLight = new three.DirectionalLight(0x2acfff, 2.15);
  keyLight.position.set(-3, 3, 4);
  scene.add(keyLight);
  world.add(new three.Mesh(
    new three.SphereGeometry(radius, 56, 40),
    new three.MeshPhongMaterial({ color: 0x07152a, emissive: 0x040d1a, shininess: 12 }),
  ));

  for (let lat = -75; lat <= 75; lat += 15) {
    const points = [];
    for (let lon = -180; lon <= 180; lon += 4) points.push(position(lon, lat, radius + .004));
    world.add(line(points, 0x57b6e7, lat === 0 ? .34 : .17));
  }
  for (let lon = 0; lon < 360; lon += 15) {
    const points = [];
    for (let lat = -90; lat <= 90; lat += 4.5) points.push(position(lon, lat, radius + .004));
    world.add(line(points, 0x57b6e7, .17));
  }

  const coastPoints = [];
  const shorelineDots = [];
  for (const path of coastlines) {
    let previous;
    for (let i = 0; i < path.length; i += 2) {
      const point = position(path[i], path[i + 1], radius + .014);
      if (previous) coastPoints.push(previous, point);
      if (i % 8 === 0) shorelineDots.push(point);
      previous = point;
    }
  }
  world.add(new three.LineSegments(
    new three.BufferGeometry().setFromPoints(coastPoints),
    new three.LineBasicMaterial({ color: 0x98f7ff, transparent: true, opacity: .88 }),
  ));
  world.add(new three.Points(
    new three.BufferGeometry().setFromPoints(shorelineDots),
    new three.PointsMaterial({ color: 0x5ee5fa, size: .014, opacity: .65, transparent: true }),
  ));

  const sites = [[144.96, -37.81], [103.82, 1.35], [139.65, 35.68], [-122.42, 37.77], [-.12, 51.50], [77.21, 28.61]];
  const endpoints = sites.map(([lon, lat]) => position(lon, lat, radius + .02));
  world.add(new three.Points(
    new three.BufferGeometry().setFromPoints(endpoints),
    new three.PointsMaterial({ color: 0xe6fff9, size: .043 }),
  ));
  const paths = endpoints.slice(1).map((end, index) => {
    const startDirection = endpoints[0].clone().normalize();
    const endDirection = end.clone().normalize();
    const angle = startDirection.angleTo(endDirection);
    const height = .13 + angle * .12;
    const points = Array.from({ length: 65 }, (_, step) => {
      const amount = step / 64;
      const direction = startDirection.clone().multiplyScalar(Math.sin((1 - amount) * angle))
        .addScaledVector(endDirection, Math.sin(amount * angle)).normalize();
      return direction.multiplyScalar(radius + .02 + Math.sin(amount * Math.PI) * height);
    });
    world.add(line(points, index % 2 ? 0x52dffa : 0x71ffca, .62));
    return points;
  });
  const signalGeometry = new three.BufferGeometry();
  const signalPositions = new three.Float32BufferAttribute(paths.flatMap(path => path[0].toArray()), 3);
  signalPositions.setUsage(three.DynamicDrawUsage);
  signalGeometry.setAttribute("position", signalPositions);
  const signals = new three.Points(signalGeometry, new three.PointsMaterial({ color: 0xa1fff0, size: .028 }));
  signals.frustumCulled = false;
  world.add(signals);

  const ringPoints = Array.from({ length: 129 }, (_, index) => {
    const angle = index / 128 * Math.PI * 2;
    return new three.Vector3(Math.cos(angle) * 1.86, Math.sin(angle) * 1.86, 0);
  });
  const orbit = line(ringPoints, 0x61cfee, .3);
  orbit.rotation.set(1.05, -.33, -.44);
  scene.add(orbit);

  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  host.append(renderer.domElement);
  host.dataset.renderer = "webgl";
  let visible = true;
  let frame = 0;
  let last = 0;
  let elapsed = 0;
  const active = () => visible && !document.hidden && !reduced.matches && document.documentElement.dataset.gxMotion !== "paused";

  function animate(now) {
    frame = 0;
    if (!active()) return;
    frame = requestAnimationFrame(animate);
    if (last && now - last < 28) return;
    if (last) {
      const interval = Math.min(now - last, 50);
      elapsed += interval;
      world.rotation.y += interval * .00011;
    }
    last = now;
    paths.forEach((path, index) => {
      const phase = (elapsed * .00019 + index / paths.length) % 1;
      const point = path[Math.floor(phase * path.length)];
      signalPositions.setXYZ(index, point.x, point.y, point.z);
    });
    signalPositions.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function update() {
    if (active() && !frame) frame = requestAnimationFrame(animate);
    if (!active() && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
  }

  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.position.z = 7.1 / Math.min(camera.aspect, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  }

  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(host);
  window.addEventListener("genex:motion", update);
  document.addEventListener("visibilitychange", update);
  resize();
  update();

  function drawFallback() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 600;
    const context = canvas.getContext("2d");
    if (!context) return;
    const center = 300;
    const edge = 248;
    const glow = context.createRadialGradient(235, 186, 24, center, center, edge);
    glow.addColorStop(0, "#11395b");
    glow.addColorStop(1, "#07172d");
    context.fillStyle = glow;
    context.strokeStyle = "#55cbe7";
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(center, center, edge, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.beginPath();
    for (const path of coastlines) {
      let start = true;
      for (let i = 0; i < path.length; i += 2) {
        const lon = path[i] * radians - longitude;
        const lat = path[i + 1] * radians;
        const x = Math.cos(lat) * Math.sin(lon);
        const y = Math.sin(lat);
        const z = Math.cos(lat) * Math.cos(lon);
        const vertical = y * Math.cos(latitude) - z * Math.sin(latitude);
        const depth = y * Math.sin(latitude) + z * Math.cos(latitude);
        if (depth < 0) { start = true; continue; }
        const draw = start ? "moveTo" : "lineTo";
        context[draw](center + x * edge, center - vertical * edge);
        start = false;
      }
    }
    context.strokeStyle = "#a6f7ff";
    context.stroke();
    host.append(canvas);
    host.dataset.renderer = "canvas";
  }
})();
