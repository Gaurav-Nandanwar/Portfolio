let THREE;
let renderer;
let scene;
let camera;
let animationFrame = 0;
let resizeObserver;
let balls = [];
let geometry;
let palette;
let limePalette;
let pinkPalette;
let hemiLight;
let progress = 0;
let active = !document.hidden;
let started = false;
let entranceStart = 0;
let destroyed = false;
let lastFrame = 0;
let viewportWidth = 10;
let viewportHeight = 6;
let meanRadius = .5;
let shapeScale = 1;
let mouse = { x: 99, y: 99, down: false };
let mouseWorld = null;
let previousMouseWorld = null;
let mouseSpeed = 0;
let collisionDifference;
let relativeVelocity;
let pointerDifference;
let shapeDifference;
let movementDifference;
let rotationAxis;
let motionReduced = false;
const roles = ["pastel", "light", "medium", "deep", "glass"];
const dynamicPalette = {
  pastel: null, light: null, medium: null, deep: null, glass: null,
};
const clamp01 = (value) => Math.min(1, Math.max(0, value));
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

function getPalette(baseColor) {
  const hex = baseColor.toLowerCase();
  if (hex === "#e1fc03") return {
    pastel: new THREE.Color("#FBFFE2"), light: new THREE.Color("#EFFE69"),
    medium: new THREE.Color("#E1FC03"), deep: new THREE.Color("#B1E200"),
    glass: new THREE.Color("#DCFF32"),
  };
  if (hex === "#ffc5c2" || hex === "#ffa19e") return {
    pastel: new THREE.Color("#FFF5F4"), light: new THREE.Color("#FFECEB"),
    medium: new THREE.Color("#FFA6B3"), deep: new THREE.Color("#FF4D6D"),
    glass: new THREE.Color("#FFA6B3"),
  };
  if (hex === "#96e5ff") return {
    pastel: new THREE.Color("#F0F9FF"), light: new THREE.Color("#C9F1FF"),
    medium: new THREE.Color("#96E5FF"), deep: new THREE.Color("#2BA5FF"),
    glass: new THREE.Color("#98E4FF"),
  };
  const base = new THREE.Color(baseColor);
  return {
    pastel: base.clone().offsetHSL(0, -.15, .25),
    light: base.clone().offsetHSL(0, -.05, .12),
    medium: base.clone(),
    deep: base.clone().offsetHSL(.01, .1, -.12),
    glass: base.clone().offsetHSL(0, -.03, .06),
  };
}

function updateFrustum() {
  const fov = THREE.MathUtils.degToRad(camera.fov);
  viewportHeight = 2 * Math.tan(fov / 2) * camera.position.z;
  viewportWidth = viewportHeight * (innerWidth / innerHeight);
}

function insideHeart(x, y) {
  const value = x * x + y * y - 1;
  return value * value * value - x * x * y * y * y <= 0;
}

function assignHeartTargets() {
  const size = Math.min(viewportWidth * .30, viewportHeight * .27);
  const centerY = -viewportHeight * .03;
  shapeScale = Math.max(.3, Math.min(1, (size * .45 / 2.3) / meanRadius));
  balls.forEach((ball) => {
    let x = 0;
    let y = 0;
    let attempts = 0;
    do {
      x = (Math.random() * 2 - 1) * 1.25;
      y = Math.random() * 2.55 - 1.4;
      attempts++;
    } while (!insideHeart(x, y) && attempts < 60);
    ball.shapeTarget.set(x * size, (y + .12) * size + centerY, (Math.random() - .5) * .35);
  });
}

function scatter(withVelocity) {
  const radius = Math.max(viewportWidth, viewportHeight) * 1.5;
  balls.forEach((ball) => {
    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle) * radius * 1.25;
    const y = Math.sin(angle) * radius * .85;
    const z = (Math.random() - .5) * 4;
    ball.position.set(x, y, z);
    ball.meshGroup.position.copy(ball.position);
    if (withVelocity) ball.velocity.set(-x, -y, -z).normalize().multiplyScalar(.08 + Math.random() * .05);
    else ball.velocity.set(0, 0, 0);
  });
}

function createBalls(ballCount, isBlack) {
  geometry = new THREE.SphereGeometry(1, 48, 48);
  balls = [];
  for (let id = 0; id < ballCount; id++) {
    const radiusRandom = Math.random();
    const radius = radiusRandom < .3
      ? .27 + Math.random() * .12
      : radiusRandom < .8 ? .42 + Math.random() * .18 : .66 + Math.random() * .21;
    const isGlass = Math.random() < .22 && !isBlack;
    let role = "medium";
    let color;
    let material;
    if (isGlass) {
      role = "glass";
      color = palette.glass;
      material = new THREE.MeshPhysicalMaterial({
        color, roughness: .08, metalness: 0, clearcoat: 1,
        clearcoatRoughness: .03, transmission: .95, ior: 1.485,
        thickness: 2.2, specularColor: new THREE.Color("#fff"),
        specularIntensity: 1, attenuationColor: palette.pastel,
        attenuationDistance: 1, emissive: palette.glass,
        emissiveIntensity: .12, transparent: true,
      });
    } else {
      const shade = Math.random();
      role = shade < .25 ? "pastel" : shade < .55 ? "light" : shade < .85 ? "medium" : "deep";
      color = palette[role];
      material = new THREE.MeshPhysicalMaterial({
        color, roughness: .44, metalness: 0, clearcoat: .24,
        clearcoatRoughness: .35, emissive: isBlack ? new THREE.Color("#000") : color,
        emissiveIntensity: isBlack ? 0 : .08, transparent: true,
      });
    }
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.setScalar(radius);
    group.add(mesh);
    scene.add(group);
    balls.push({
      id, radius, mass: radius ** 3, position: new THREE.Vector3(),
      velocity: new THREE.Vector3(), meshGroup: group, sphere: mesh,
      material, role, isGlass, visualScale: radius,
      shapeTarget: new THREE.Vector3(), restPosition: new THREE.Vector3(),
    });
  }
  meanRadius = balls.reduce((total, ball) => total + ball.radius, 0) / balls.length;
  assignHeartTargets();
  scatter(false);
}

function disposeScene() {
  if (animationFrame) cancelAnimationFrame(animationFrame);
  resizeObserver?.disconnect();
  balls.forEach((ball) => {
    scene.remove(ball.meshGroup);
    ball.material.dispose();
  });
  geometry?.dispose();
  renderer?.dispose();
  renderer?.forceContextLoss();
}

function updateMouseWorld() {
  const projected = new THREE.Vector3(mouse.x, mouse.y, .5).unproject(camera);
  const direction = projected.sub(camera.position).normalize();
  const distance = -camera.position.z / direction.z;
  mouseWorld.copy(camera.position).add(direction.multiplyScalar(distance));
}

function resolveCollisions(scale, relativeVelocity, difference) {
  for (let step = 0; step < 4; step++) {
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const first = balls[i];
        const second = balls[j];
        difference.subVectors(second.position, first.position);
        const distance = difference.length();
        const minimum = first.visualScale + second.visualScale;
        if (distance >= minimum || distance <= .001) continue;
        const overlap = minimum - distance;
        difference.multiplyScalar(1 / distance);
        const totalMass = first.mass + second.mass;
        first.position.addScaledVector(difference, -overlap * second.mass / totalMass * scale);
        second.position.addScaledVector(difference, overlap * first.mass / totalMass * scale);
        relativeVelocity.subVectors(second.velocity, first.velocity);
        const alongNormal = relativeVelocity.dot(difference);
        if (alongNormal < -.0001) {
          const impulse = -(1 + .02) * alongNormal / (1 / first.mass + 1 / second.mass);
          first.velocity.addScaledVector(difference, -impulse / first.mass);
          second.velocity.addScaledVector(difference, impulse / second.mass);
        }
      }
    }
  }
}

function renderFrame(now) {
  if (destroyed || !active) return;
  animationFrame = requestAnimationFrame(renderFrame);
  const time = now * .001;
  const delta = Math.min(.05, lastFrame ? (now - lastFrame) * .001 : 0);
  lastFrame = now;
  if (!started) {
    return;
  }
  if (motionReduced) {
    mouseSpeed = 0;
  } else {
    updateMouseWorld();
    mouseSpeed = mouseWorld.distanceTo(previousMouseWorld);
    mouseSpeed = Math.min(3, mouseSpeed);
    previousMouseWorld.copy(mouseWorld);
  }
  const hero = 1 - smoothstep(.3, .8, progress);
  const dropRaw = smoothstep(.4, .95, progress);
  const fly = smoothstep(2.7, 3.45, progress);
  const shape = smoothstep(1.4, 2.05, progress) * (1 - smoothstep(2.55, 3, progress));
  const drop = dropRaw * (1 - smoothstep(1.25, 1.75, progress));
  const lime = smoothstep(.55, 1.05, progress);
  const pink = smoothstep(1.4, 1.95, progress);
  roles.forEach((role) => dynamicPalette[role].copy(palette[role]).lerp(limePalette[role], lime).lerp(pinkPalette[role], pink));
  hemiLight.groundColor.copy(dynamicPalette.medium);
  const damping = mix(mix(mix(.91, .992, drop), .90, shape), .985, fly);
  const entrance = 1 - (1 - clamp01((time - entranceStart) / 2.2)) ** 3;
  const attraction = .0035 * mix(7.5, 1, entrance) * Math.max(hero, entrance < 1 ? 1 : 0);
  const pointerActive = Math.abs(mouse.x) < .99 || Math.abs(mouse.y) < .99;
  const deltaFactor = delta > 0 ? Math.min(1.8, delta * 60) : 1;

  balls.forEach((ball) => {
    if (!motionReduced && hero > .01) {
      ball.velocity.x += Math.sin(time * .4 + ball.id * 1.5) * .0004 * ball.radius * hero;
      ball.velocity.y += Math.cos(time * .5 + ball.id * 1.2) * .0004 * ball.radius * hero;
      ball.velocity.z += Math.sin(time * .35 + ball.id) * .0001 * hero;
    }
    ball.velocity.x += -ball.position.x * attraction * .38;
    ball.velocity.y += -ball.position.y * attraction * 1.85;
    ball.velocity.z += -ball.position.z * attraction * 1.8;
    if (drop > .001) ball.velocity.y -= .011 * drop;
    if (shape > .001) {
      const force = .06 * shape;
      shapeDifference.subVectors(ball.shapeTarget, ball.position);
      ball.velocity.addScaledVector(shapeDifference, force);
    }
    if (fly > .001) {
      const stagger = (ball.id * .6180339887) % 1;
      const local = smoothstep(stagger * .55, stagger * .55 + .45, fly);
      ball.velocity.z += .05 * local;
      ball.velocity.x += ball.position.x * .006 * local;
      ball.velocity.y += ball.position.y * .006 * local;
    }
    if (!motionReduced && pointerActive) {
      const diff = pointerDifference.subVectors(ball.position, mouseWorld);
      const distance = diff.length();
      const radius = mouse.down ? 6.16 : 4.4;
      if (distance < radius && distance > .0001) {
        const ratio = distance / radius;
        const push = (1 - ratio * ratio * (3 - 2 * ratio)) * (mouse.down ? .085 : .05) * (1 + mouseSpeed * 3.2);
        diff.normalize(); diff.z *= .12; diff.normalize();
        ball.velocity.addScaledVector(diff, push);
      }
    }
    ball.velocity.multiplyScalar(damping);
    ball.position.addScaledVector(ball.velocity, deltaFactor);
    const color = ball.isGlass ? dynamicPalette.glass : dynamicPalette[ball.role];
    ball.material.color.copy(color);
    ball.material.emissive?.copy(color);
    const opacity = fly > .001 ? 1 - smoothstep(8.4, 10.7, ball.position.z) : 1;
    ball.material.opacity = opacity;
    const targetScale = ball.radius * (1 - (1 - shapeScale) * shape);
    ball.visualScale += (targetScale - ball.visualScale) * .12;
    ball.sphere.scale.setScalar(ball.visualScale);
  });

  resolveCollisions(.28 * (1 - .93 * shape) * (1 - fly), relativeVelocity, collisionDifference);
  const xBound = viewportWidth / 2 - .2;
  const top = viewportHeight / 2 - .05;
  const floor = -viewportHeight / 2 + .05;
  const restitution = .3 + .35 * drop;
  balls.forEach((ball) => {
    const radius = ball.visualScale;
    if (fly < .5) {
      if (ball.position.x < -xBound - radius) { ball.position.x = -xBound - radius; ball.velocity.x *= -.3; }
      else if (ball.position.x > xBound + radius) { ball.position.x = xBound + radius; ball.velocity.x *= -.3; }
      if (ball.position.y - radius < floor) {
        ball.position.y = floor + radius;
        if (ball.velocity.y < 0) ball.velocity.y = -ball.velocity.y * restitution;
      }
      if (ball.position.y + radius > top) {
        ball.position.y = top - radius;
        if (ball.velocity.y > 0) ball.velocity.y *= -.3;
      }
    }
    if (fly < .02) {
      if (ball.position.z < -2) { ball.position.z = -2; ball.velocity.z *= -.3; }
      if (ball.position.z > 2) { ball.position.z = 2; ball.velocity.z *= -.3; }
    }
    const movement = movementDifference.subVectors(ball.position, ball.meshGroup.position);
    if (movement.lengthSq() > .000001) {
      rotationAxis.set(movement.y, -movement.x, 0).normalize();
      ball.meshGroup.rotateOnWorldAxis(rotationAxis, movement.length() / ball.radius * .95);
    }
    ball.meshGroup.position.copy(ball.position);
  });
  renderer.render(scene, camera);
}

function onResize() {
  if (!renderer || !camera) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  updateFrustum();
  assignHeartTargets();
}

function setActive(value) {
  active = value && !document.hidden;
  if (active && started && !destroyed && !animationFrame) {
    lastFrame = 0;
    animationFrame = requestAnimationFrame(renderFrame);
  } else if (!active && animationFrame) {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  }
}

export function setSceneProgress(value) {
  progress = value;
}

export function startScene() {
  if (started) return;
  started = true;
  entranceStart = performance.now() * .001;
  scatter(true);
  if (active && !destroyed && !animationFrame) {
    animationFrame = requestAnimationFrame(renderFrame);
  }
}

export function setSceneMotionReduced(value) {
  motionReduced = value;
}

export async function initThreeScene() {
  try {
    THREE = await import("three");
    collisionDifference = new THREE.Vector3();
    relativeVelocity = new THREE.Vector3();
    pointerDifference = new THREE.Vector3();
    shapeDifference = new THREE.Vector3();
    movementDifference = new THREE.Vector3();
    rotationAxis = new THREE.Vector3();
    mouseWorld = new THREE.Vector3();
    previousMouseWorld = new THREE.Vector3();
    const root = document.querySelector("#scene");
    const canvas = document.createElement("canvas");
    root.append(canvas);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .1, 100);
    camera.position.set(0, 0, 11);
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    palette = getPalette("#2F69FF");
    limePalette = getPalette("#E1FC03");
    pinkPalette = getPalette("#FFC5C2");
    roles.forEach((role) => { dynamicPalette[role] = new THREE.Color(); });
    hemiLight = new THREE.HemisphereLight(0xffffff, new THREE.Color("#2F69FF"), 1.6);
    scene.add(hemiLight);
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(-6, 10, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = .5; key.shadow.camera.far = 30;
    key.shadow.camera.left = -8; key.shadow.camera.right = 8;
    key.shadow.camera.top = 8; key.shadow.camera.bottom = -8;
    key.shadow.bias = -.0003; key.shadow.radius = 12;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 1.25); rim.position.set(8, 7, -8); scene.add(rim);
    const front = new THREE.DirectionalLight(0xffffff, .4); front.position.set(0, 0, 11); scene.add(front);
    const side = new THREE.DirectionalLight(0xffffff, .3); side.position.set(-9, -2, 4); scene.add(side);
    updateFrustum();
    createBalls(innerWidth < 768 ? 54 : 96, false);
    resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(document.body);
    addEventListener("pointermove", (event) => {
      mouse.x = event.clientX / innerWidth * 2 - 1;
      mouse.y = -event.clientY / innerHeight * 2 + 1;
    }, { passive: true });
    addEventListener("pointerdown", (event) => { if (event.pointerType === "mouse") mouse.down = true; }, { passive: true });
    addEventListener("pointerup", () => { mouse.down = false; }, { passive: true });
    document.addEventListener("visibilitychange", () => setActive(!document.hidden));
    renderer.render(scene, camera);
    return { available: true, dispose: () => { destroyed = true; disposeScene(); } };
  } catch (error) {
    console.warn("The decorative Three.js background could not start; the portfolio remains available.", error);
    document.querySelector("#scene")?.remove();
    return { available: false, dispose: () => {} };
  }
}
