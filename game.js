
 // MICHAEL FOOTBALL GAME 27
 // Stadium Edition - 3D Football Match

let scene, camera, renderer, ball;
let players = [];
let selectedPlayer = 0;
let ballVelocity;
let keys = {};
let clock = 0;
let animationStarted = false;
let joystickPointer = null;
let joystickOrigin = { x: 0, y: 0 };
let joystickMove = { x: 0, y: 0 };
let score = [0, 0];

const FIELD_LENGTH = 100;
const FIELD_WIDTH = 64;

function startExhibition() {
  if (animationStarted) {
    resizeGame();
    return;
  }

  const container = document.getElementById("game-container");
  if (!container || !window.THREE) {
    console.error("Game container or Three.js is missing.");
    return;
  }

  animationStarted = true;
  container.innerHTML = "";
  container.style.position = "relative";
  container.style.overflow = "hidden";
  container.style.width = "100%";
  container.style.height = "min(72vh, 540px)";
  container.style.minHeight = "340px";
  container.style.background = "#163c25";

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8099a5);
  scene.fog = new THREE.Fog(0x8099a5, 100, 230);

  camera = new THREE.PerspectiveCamera(48, 1, 0.1, 500);
  camera.position.set(0, 85, 100);
  camera.lookAt(0, 0, 0);

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x40523b, 2));

  const sunlight = new THREE.DirectionalLight(0xffffff, 2.2);
  sunlight.position.set(-40, 90, 40);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(1024, 1024);
  scene.add(sunlight);

  ballVelocity = new THREE.Vector3();

  buildStadium();
  buildPitch();
  buildGoals();
  buildPlayers();
  buildBall();
  buildMatchHUD();
  buildMobileControls();

  resizeGame();
  window.addEventListener("resize", resizeGame);

  animate();
}

// STADIUM

function buildStadium() {
  const standMaterial = new THREE.MeshStandardMaterial({
    color: 0x303c4a,
    roughness: 0.9
  });

  const seatColors = [
    0xe5e5e5, 0xc9c9c9, 0xd42e35,
    0x263d9b, 0xe9b832, 0x278d58
  ];

  const crowdMaterial = seatColors.map(color =>
    new THREE.MeshStandardMaterial({ color })
  );

  // Stadium stands around the pitch
  [
    { x: 0, z: -43, w: 145, d: 23 },
    { x: 0, z: 43, w: 145, d: 23 },
    { x: -75, z: 0, w: 23, d: 90 },
    { x: 75, z: 0, w: 23, d: 90 }
  ].forEach(s => {
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(s.w, 15, s.d),
      standMaterial
    );
    stand.position.set(s.x, 6, s.z);
    scene.add(stand);
  });

  // Crowd made from many small coloured spectators
  const crowdGeometry = new THREE.SphereGeometry(0.65, 5, 5);

  [
    { x: -69, z: -43, w: 138, d: 18 },
    { x: -69, z: 43, w: 138, d: 18 },
    { x: -75, z: -39, w: 18, d: 78 },
    { x: 75, z: -39, w: 18, d: 78 }
  ].forEach(area => {
    crowdMaterial.forEach(material => {
      const crowd = new THREE.InstancedMesh(
        crowdGeometry,
        material,
        100
      );

      const dummy = new THREE.Object3D();

      for (let i = 0; i < 100; i++) {
        dummy.position.set(
          area.x + Math.random() * area.w,
          9 + Math.random() * 9,
          area.z + Math.random() * area.d
        );
        dummy.scale.set(0.7, 1.5, 0.7);
        dummy.updateMatrix();
        crowd.setMatrixAt(i, dummy.matrix);
      }

      scene.add(crowd);
    });
  });

  // Stadium floodlights
  [-1, 1].forEach(side => {
    [-1, 1].forEach(end => {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.8, 32, 8),
        new THREE.MeshStandardMaterial({ color: 0x333333 })
      );

      pole.position.set(side * 68, 16, end * 48);
      scene.add(pole);

      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(8, 2, 1),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );

      lamp.position.set(side * 68, 32, end * 48);
      scene.add(lamp);
    });
  });

  // Advertising boards
  [-1, 1].forEach(side => {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(130, 2, 0.7),
      new THREE.MeshStandardMaterial({
        color: side === -1 ? 0x1269ad : 0x9b1735
      })
    );

    board.position.set(0, 1.5, side * 33);
    scene.add(board);
  });
}

// FOOTBALL PITCH

function buildPitch() {
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(FIELD_WIDTH, FIELD_LENGTH),
    new THREE.MeshStandardMaterial({
      color: 0x27843a,
      roughness: 1
    })
  );

  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  scene.add(grass);

  // Grass stripes
  for (let i = 0; i < 10; i++) {
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(FIELD_WIDTH, 10),
      new THREE.MeshStandardMaterial({
        color: i % 2 ? 0x27843a : 0x206d31
      })
    );

    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(0, 0.025, -45 + i * 10);
    scene.add(stripe);
  }

  const white = new THREE.LineBasicMaterial({
    color: 0xffffff
  });

  function drawLine(points) {
    const geometry = new THREE.BufferGeometry().setFromPoints(
      points.map(p => new THREE.Vector3(p[0], 0.09, p[1]))
    );
    scene.add(new THREE.Line(geometry, white));
  }

  drawLine([
    [-32, -50], [32, -50], [32, 50],
    [-32, 50], [-32, -50]
  ]);

  drawLine([[-32, 0], [32, 0]]);

  function circle(radius, z, x = 0) {
    const points = [];
    for (let i = 0; i <= 80; i++) {
      const angle = i / 80 * Math.PI * 2;
      points.push([
        x + Math.cos(angle) * radius,
        z + Math.sin(angle) * radius
      ]);
    }
    drawLine(points);
  }

  circle(9.15, 0);

  [-1, 1].forEach(side => {
    const z = side * 50;

    drawLine([
      [-20, z],
      [-20, z - side * 16],
      [20, z - side * 16],
      [20, z]
    ]);

    drawLine([
      [-10, z],
      [-10, z - side * 6],
      [10, z - side * 6],
      [10, z]
    ]);

    circle(0.2, z - side * 11.5);
  });
}

// GOALS

function buildGoals() {
  const white = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.15
  });

  [-1, 1].forEach(side => {
    const z = side * 51;

    [-4, 4].forEach(x => {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 3.5, 12),
        white
      );
      post.position.set(x, 1.75, z);
      scene.add(post);
    });

    const crossbar = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.18, 0.18),
      white
    );
    crossbar.position.set(0, 3.5, z);
    scene.add(crossbar);

    const net = new THREE.Mesh(
      new THREE.BoxGeometry(8, 3.4, 3),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        wireframe: true,
        transparent: true,
        opacity: 0.45
      })
    );

    net.position.set(0, 1.7, z + side * 1.5);
    scene.add(net);
  });
}

// PLAYERS

function makePlayer(team, x, z, number) {
  const player = new THREE.Group();

  const shirtColor = team === 0 ? 0xffffff : 0x173eaa;
  const shortsColor = team === 0 ? 0x173eaa : 0xffffff;

  const shirt = new THREE.MeshStandardMaterial({
    color: shirtColor,
    roughness: 0.8
  });

  const shorts = new THREE.MeshStandardMaterial({
    color: shortsColor
  });

  const skin = new THREE.MeshStandardMaterial({
    color: 0x996342
  });

  const socks = new THREE.MeshStandardMaterial({
    color: shirtColor
  });

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.6, 1.35, 12),
    shirt
  );
  body.position.y = 1.45;
  player.add(body);

  const shortsMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.45, 0.6),
    shorts
  );
  shortsMesh.position.y = 0.65;
  player.add(shortsMesh);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 16),
    skin
  );
  head.position.y = 2.35;
  player.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0x211b16 })
  );
  hair.scale.y = 0.45;
  hair.position.y = 2.59;
  player.add(hair);

  [-0.23, 0.23].forEach(xLeg => {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.23, 0.75, 0.25),
      socks
    );
    leg.position.set(xLeg, 0.2, 0);
    player.add(leg);

    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.15, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x171717 })
    );
    boot.position.set(xLeg, -0.2, 0.1);
    player.add(boot);
  });

  [-0.55, 0.55].forEach(armX => {
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.16, 0.9, 8),
      shirt
    );
    arm.position.set(armX, 1.48, 0);
    arm.rotation.z = armX * 0.25;
    player.add(arm);
  });

  player.position.set(x, 0, z);
  player.userData.team = team;
  player.userData.number = number;
  player.userData.body = body;

  scene.add(player);
  players.push(player);
}

function buildPlayers() {
  players = [];

  const homePositions = [
    [0, 39], [-24, 25], [-12, 28], [0, 25],
    [12, 28], [24, 25], [-23, 8], [-8, 12],
    [8, 12], [23, 8], [0, 4]
  ];

  const awayPositions = [
    [0, -39], [-24, -25], [-12, -28], [0, -25],
    [12, -28], [24, -25], [-23, -8], [-8, -12],
    [8, -12], [23, -8], [0, -4]
  ];

  homePositions.forEach((p, i) => {
    makePlayer(0, p[0], p[1], i + 1);
  });

  awayPositions.forEach((p, i) => {
    makePlayer(1, p[0], p[1], i + 1);
  });

  selectPlayer(10);
}

// BALL

function buildBall() {
  ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 20, 20),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.5
    })
  );

  ball.position.set(0, 0.65, 0);
  ball.castShadow = true;
  scene.add(ball);

  const blackPatch = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.66, 1),
    new THREE.MeshBasicMaterial({
      color: 0x222222,
      wireframe: true
    })
  );

  ball.add(blackPatch);
}

// MATCH SCOREBOARD

function buildMatchHUD() {
  const hud = document.createElement("div");
  hud.id = "mikel-hud";

  hud.innerHTML = `
    <div class="mikel-score">
      <span>MICHAEL FC</span>
      <strong id="mikel-score">0 - 0</strong>
      <span>OPPONENT FC</span>
    </div>
    <div class="mikel-clock" id="mikel-clock">00:00</div>
  `;

  Object.assign(hud.style, {
    position: "absolute",
    top: "8px",
    left: "50%",
    transform: "translateX(-50%)",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    zIndex: "5",
    color: "white",
    fontWeight: "bold",
    fontSize: "12px",
    whiteSpace: "nowrap"
  });

  hud.querySelector(".mikel-score").style.cssText =
    "display:flex;align-items:center;gap:8px;background:#111d2a;padding:10px;border-radius:5px";

  hud.querySelector("#mikel-score").style.cssText =
    "background:white;color:#111;padding:7px 10px;font-size:18px";

  hud.querySelector(".mikel-clock").style.cssText =
    "background:#111d2a;padding:12px;border-radius:5px";

  document.getElementById("game-container").appendChild(hud);
}

// MOBILE CONTROLS

function buildMobileControls() {
  const container = document.getElementById("game-container");

  const controls = document.createElement("div");
  controls.style.cssText = `
    position:absolute;
    bottom:12px;
    left:0;
    right:0;
    display:flex;
    justify-content:space-between;
    align-items:end;
    padding:10px;
    z-index:8;
    pointer-events:none;
  `;

  controls.innerHTML = `
    <div id="mikel-stick"
      style="width:125px;height:125px;border-radius:50%;
      background:#ffffff35;border:2px solid #ffffff77;
      position:relative;pointer-events:auto;touch-action:none;">
      <div id="mikel-knob"
        style="width:48px;height:48px;border-radius:50%;
        background:#ffffff88;position:absolute;left:36px;top:36px;">
      </div>
    </div>

    <div style="display:flex;gap:10px;align-items:end;pointer-events:auto;">
      <button id="mikel-switch">C<br>SWITCH</button>
      <button id="mikel-pass">B<br>PASS</button>
      <button id="mikel-shoot">A<br>SHOOT</button>
    </div>
  `;

  container.appendChild(controls);

  controls.querySelectorAll("button").forEach(button => {
    button.style.cssText = `
      width:65px;height:65px;border-radius:50%;
      border:2px solid #ffffff99;background:#ffffff35;
      color:white;font-size:13px;font-weight:bold;
      touch-action:none;
    `;
  });

  document.getElementById("mikel-switch")
    .addEventListener("click", nextPlayer);

  document.getElementById("mikel-pass")
    .addEventListener("click", () => kickBall(0.7));

  document.getElementById("mikel-shoot")
    .addEventListener("click", () => kickBall(1.5));

  const stick = document.getElementById("mikel-stick");
  const knob = document.getElementById("mikel-knob");

  stick.addEventListener("pointerdown", e => {
    joystickPointer = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    joystickOrigin = {
      x: stick.getBoundingClientRect().left + 62.5,
      y: stick.getBoundingClientRect().top + 62.5
    };
    moveJoystick(e);
  });

  stick.addEventListener("pointermove", e => {
    if (e.pointerId === joystickPointer) moveJoystick(e);
  });

  function releaseJoystick(e) {
    if (e.pointerId !== joystickPointer) return;
    joystickPointer = null;
    joystickMove = { x: 0, y: 0 };
    knob.style.left = "36px";
    knob.style.top = "36px";
  }

  stick.addEventListener("pointerup", releaseJoystick);
  stick.addEventListener("pointercancel", releaseJoystick);

  function moveJoystick(e) {
    let dx = e.clientX - joystickOrigin.x;
    let dy = e.clientY - joystickOrigin.y;

    const distance = Math.hypot(dx, dy);
    if (distance > 38) {
      dx = dx / distance * 38;
      dy = dy / distance * 38;
    }

    joystickMove.x = dx / 38;
    joystickMove.y = dy / 38;

    knob.style.left = (36 + dx) + "px";
    knob.style.top = (36 + dy) + "px";
  }
}

function selectPlayer(index) {
  selectedPlayer = index;

  players.forEach((player, i) => {
    player.userData.body.material.emissive.setHex(
      i === index ? 0x303000 : 0x000000
    );
  });
}

function nextPlayer() {
  let next = selectedPlayer + 1;
  if (next > 10) next = 0;
  selectPlayer(next);
}

function kickBall(power) {
  const player = players[selectedPlayer];
  if (!player) return;

  const distance = player.position.distanceTo(ball.position);
  if (distance > 9) return;

  const direction = new THREE.Vector3(
    ball.position.x - player.position.x,
    0,
    ball.position.z - player.position.z
  );

  if (direction.length() < 0.1) {
    direction.set(0, 0, -1);
  }

  direction.normalize();
  ballVelocity.copy(direction.multiplyScalar(power));
}

// GAME MOVEMENT

function updateGame() {
  const player = players[selectedPlayer];
  if (!player) return;

  const dx =
    (keys.right ? 1 : 0) -
    (keys.left ? 1 : 0) +
    joystickMove.x;

  const dz =
    (keys.down ? 1 : 0) -
    (keys.up ? 1 : 0) +
    joystickMove.y;

  const direction = new THREE.Vector3(dx, 0, dz);

  if (direction.length() > 0.1) {
    direction.normalize();

    player.position.addScaledVector(direction, 0.22);

    player.position.x = THREE.MathUtils.clamp(
      player.position.x, -30, 30
    );

    player.position.z = THREE.MathUtils.clamp(
      player.position.z, -48, 48
    );

    player.rotation.y = Math.atan2(direction.x, direction.z);
  }

  if (player.position.distanceTo(ball.position) < 2.3) {
    if (ballVelocity.length() < 0.15) {
      ball.position.x = player.position.x;
      ball.position.z = player.position.z - 1;
    }
  }

  ball.position.add(ballVelocity);
  ballVelocity.multiplyScalar(0.985);

  ball.position.x = THREE.MathUtils.clamp(
    ball.position.x, -31, 31
  );

  ball.position.z = THREE.MathUtils.clamp(
    ball.position.z, -49, 49
  );

  ball.position.y = 0.65;

  // Camera follows the selected player gently
  camera.position.x += (player.position.x * 0.25 - camera.position.x) * 0.015;
  camera.position.z += (player.position.z * 0.15 + 100 - camera.position.z) * 0.015;
  camera.lookAt(player.position.x * 0.2, 0, player.position.z * 0.2);

  // Match clock
  clock += 1 / 60;

  const seconds = Math.floor(clock);
  const display = document.getElementById("mikel-clock");

  if (display) {
    display.textContent =
      String(Math.floor(seconds / 60)).padStart(2, "0") +
      ":" +
      String(seconds % 60).padStart(2, "0");
  }
}

function resizeGame() {
  if (!renderer || !camera) return;

  const container = document.getElementById("game-container");
  const width = Math.max(container.clientWidth, 280);
  const height = Math.max(container.clientHeight, 340);

  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function animate() {
  requestAnimationFrame(animate);

  updateGame();

  renderer.render(scene, camera);
}

// KEYBOARD SUPPORT

document.addEventListener("keydown", e => {
  const key = e.key.toLowerCase();

  if (key === "arrowup" || key === "w") keys.up = true;
  if (key === "arrowdown" || key === "s") keys.down = true;
  if (key === "arrowleft" || key === "a") keys.left = true;
  if (key === "arrowright" || key === "d") keys.right = true;
});

document.addEventListener("keyup", e => {
  const key = e.key.toLowerCase();

  if (key === "arrowup" || key === "w") keys.up = false;
  if (key === "arrowdown" || key === "s") keys.down = false;
  if (key === "arrowleft" || key === "a") keys.left = false;
  if (key === "arrowright" || key === "d") keys.right = false;
});

window.startExhibition = startExhibition;
