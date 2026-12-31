
// ============================================
// MICHAEL FOOTBALL GAME 27
// 3D FOOTBALL MATCH ENGINE
// ============================================

const THREE = window.THREE;
const GLTFLoader = window.GLTFLoader;

let scene;
let camera;
let renderer;
let ball;
let players = [];
let selectedPlayer = null;
let playerModel = null;
let animationStarted = false;
let animationFrame = null;

let keys = {};
let joystick = { x: 0, y: 0 };
let ballVelocity = new THREE.Vector3();

const container = document.getElementById("game-container");
const message = document.getElementById("mode-message");

const FIELD_LENGTH = 100;
const FIELD_WIDTH = 64;
const PLAYER_SPEED = 0.16;

// ============================================
// CREATE STADIUM
// ============================================

function createStadium() {
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(FIELD_WIDTH, FIELD_LENGTH),
    new THREE.MeshStandardMaterial({ color: 0x187b35 })
  );

  grass.rotation.x = -Math.PI / 2;
  scene.add(grass);

  // Grass stripes
  for (let i = 0; i < 10; i++) {
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(FIELD_WIDTH, 10),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0x238b3d : 0x176c30
      })
    );

    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(0, 0.02, -45 + i * 10);
    scene.add(stripe);
  }

  // Pitch markings
  const lineMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff
  });

  function makeLine(width, height, x, z) {
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      lineMaterial
    );

    line.rotation.x = -Math.PI / 2;
    line.position.set(x, 0.05, z);
    scene.add(line);
  }

  makeLine(64, 0.25, 0, -50);
  makeLine(64, 0.25, 0, 50);
  makeLine(0.25, 100, -32, 0);
  makeLine(0.25, 100, 32, 0);
  makeLine(64, 0.25, 0, 0);

  const circle = new THREE.Mesh(
    new THREE.RingGeometry(9.8, 10, 64),
    lineMaterial
  );

  circle.rotation.x = -Math.PI / 2;
  circle.position.y = 0.06;
  scene.add(circle);

  // Penalty areas
  makeLine(40, 0.2, 0, -33);
  makeLine(40, 0.2, 0, 33);
  makeLine(0.2, 17, -20, -41.5);
  makeLine(0.2, 17, 20, -41.5);
  makeLine(0.2, 17, -20, 41.5);
  makeLine(0.2, 17, 20, 41.5);

  // Stadium stands
  const standMaterial = new THREE.MeshStandardMaterial({
    color: 0x263b4b
  });

  for (let side of [-1, 1]) {
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(13, 12, 110),
      standMaterial
    );

    stand.position.set(side * 39, 5, 0);
    scene.add(stand);
  }

  for (let end of [-1, 1]) {
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(85, 12, 12),
      standMaterial
    );

    stand.position.set(0, 5, end * 56);
    scene.add(stand);
  }

  // Stadium lights
  for (let x of [-43, 43]) {
    for (let z of [-52, 52]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.5, 24, 8),
        new THREE.MeshStandardMaterial({ color: 0x999999 })
      );

      pole.position.set(x, 12, z);
      scene.add(pole);

      const lamp = new THREE.PointLight(0xffffff, 1.8, 70);
      lamp.position.set(x, 25, z);
      scene.add(lamp);
    }
  }

  // Goals
  createGoal(-1);
  createGoal(1);
}

function createGoal(end) {
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff
  });

  const z = end * 49;

  function post(x, y, depth) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, y, depth),
      material
    );

    mesh.position.set(x, y / 2, z);
    scene.add(mesh);
  }

  post(-4, 2.5, 0.25);
  post(4, 2.5, 0.25);

  const crossbar = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.25, 0.25),
    material
  );

  crossbar.position.set(0, 2.5, z);
  scene.add(crossbar);
}

// ============================================
// CREATE PLAYERS
// ============================================

function makeFallbackPlayer(color) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.5, 1.2, 12),
    new THREE.MeshStandardMaterial({ color })
  );

  body.position.y = 1.2;
  group.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xd9a078 })
  );

  head.position.y = 2;
  group.add(head);

  return group;
}

function preparePlayerModel(source, color) {
  const model = source.clone(true);

  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);

  const height = size.y || 1;

  model.scale.setScalar(1.8 / height);

  const newBox = new THREE.Box3().setFromObject(model);
  const center = new THREE.Vector3();
  newBox.getCenter(center);

  model.position.x -= center.x;
  model.position.y -= newBox.min.y;
  model.position.z -= center.z;

  model.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;

      if (object.material) {
        object.material = object.material.clone();
        object.material.color.set(color);
      }
    }
  });

  return model;
}

function addPlayer(x, z, team, number) {
  const color = team === 0 ? 0x174bff : 0xe62c2c;

  let model;

  if (playerModel) {
    model = preparePlayerModel(playerModel, color);
  } else {
    model = makeFallbackPlayer(color);
  }

  model.position.set(x, 0, z);
  model.userData.team = team;
  model.userData.number = number;

  scene.add(model);
  players.push(model);

  return model;
}

function createTeams() {
  players = [];

  const homePositions = [
    [0, 42],
    [-23, 28], [-8, 30], [8, 30], [23, 28],
    [-24, 12], [-8, 10], [8, 10], [24, 12],
    [-10, -12], [10, -12]
  ];

  const awayPositions = [
    [0, -42],
    [-23, -28], [-8, -30], [8, -30], [23, -28],
    [-24, -12], [-8, -10], [8, -10], [24, -12],
    [-10, 12], [10, 12]
  ];

  homePositions.forEach((p, i) => {
    addPlayer(p[0], p[1], 0, i + 1);
  });

  awayPositions.forEach((p, i) => {
    addPlayer(p[0], p[1], 1, i + 1);
  });

  selectedPlayer = players[9];
}

// ============================================
// LOAD PLAYER MODEL
// ============================================

function loadPlayerModel() {
  const loader = new GLTFLoader();

  loader.load(
    "./soccer-player-character.glb",

    gltf => {
      playerModel = gltf.scene;

      createTeams();

      message.textContent =
        "3D player model loaded. Match ready!";

    },

    undefined,

    error => {
      console.error("Player model loading failed:", error);

      message.textContent =
        "Using temporary players. Check the GLB file if needed.";

      createTeams();
    }
  );
}

// ============================================
// CREATE FOOTBALL
// ============================================

function createBall() {
  ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 24, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.6
    })
  );

  ball.position.set(0, 0.6, 0);
  scene.add(ball);
}

// ============================================
// MOBILE CONTROLS
// ============================================

function createControls() {
  const controls = document.createElement("div");

  controls.style.cssText = `
    position:absolute;
    bottom:12px;
    left:0;
    right:0;
    display:flex;
    justify-content:space-between;
    align-items:end;
    padding:12px;
    z-index:5;
    pointer-events:none;
  `;

  const joystickArea = document.createElement("div");

  joystickArea.style.cssText = `
    width:105px;
    height:105px;
    border-radius:50%;
    background:#ffffff33;
    border:2px solid white;
    touch-action:none;
    pointer-events:auto;
    display:flex;
    align-items:center;
    justify-content:center;
  `;

  const knob = document.createElement("div");

  knob.style.cssText = `
    width:42px;
    height:42px;
    border-radius:50%;
    background:#ffffffcc;
  `;

  joystickArea.appendChild(knob);

  joystickArea.addEventListener("pointerdown", event => {
    joystickArea.setPointerCapture(event.pointerId);
    moveJoystick(event);
  });

  joystickArea.addEventListener("pointermove", event => {
    if (event.buttons) moveJoystick(event);
  });

  function moveJoystick(event) {
    const rect = joystickArea.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);

    const distance = Math.min(35, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);

    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;

    knob.style.transform = `translate(${x}px, ${y}px)`;

    joystick.x = x / 35;
    joystick.y = y / 35;
  }

  joystickArea.addEventListener("pointerup", resetJoystick);
  joystickArea.addEventListener("pointercancel", resetJoystick);

  function resetJoystick() {
    joystick.x = 0;
    joystick.y = 0;
    knob.style.transform = "translate(0,0)";
  }

  const buttons = document.createElement("div");

  buttons.style.cssText = `
    display:flex;
    gap:9px;
    pointer-events:auto;
  `;

  function makeButton(label, action) {
    const button = document.createElement("button");

    button.textContent = label;

    button.style.cssText = `
      width:65px;
      height:65px;
      border-radius:50%;
      border:2px solid white;
      background:#153e25dd;
      color:white;
      font-weight:bold;
      font-size:12px;
      touch-action:none;
    `;

    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      action();
    });

    buttons.appendChild(button);
  }

  makeButton("SWITCH", () => {
    if (selectedPlayer) {
      const teammates = players.filter(
        p => p.userData.team === 0
      );

      selectedPlayer = teammates[
        (teammates.indexOf(selectedPlayer) + 1) %
        teammates.length
      ];
    }
  });

  makeButton("PASS", () => kickBall(0.55));

  makeButton("SHOOT", () => kickBall(1.3));

  controls.appendChild(joystickArea);
  controls.appendChild(buttons);

  container.appendChild(controls);
}

// ============================================
// BALL MOVEMENT
// ============================================

function kickBall(power) {
  if (!selectedPlayer || !ball) return;

  const direction = new THREE.Vector3(
    -selectedPlayer.position.x,
    0,
    -selectedPlayer.position.z
  );

  direction.normalize();

  ballVelocity.copy(direction.multiplyScalar(power));
  ballVelocity.y = power * 0.5;
}

function updateBall() {
  if (!ball) return;

  ball.position.add(ballVelocity);

  ballVelocity.y -= 0.018;

  if (ball.position.y < 0.55) {
    ball.position.y = 0.55;
    ballVelocity.y *= -0.35;
    ballVelocity.x *= 0.96;
    ballVelocity.z *= 0.96;
  }

  ballVelocity.multiplyScalar(0.985);

  if (ball.position.length() > 100) {
    ballVelocity.set(0, 0, 0);
    ball.position.set(0, 0.55, 0);
  }
}

// ============================================
// PLAYER MOVEMENT
// ============================================

function updatePlayer() {
  if (!selectedPlayer) return;

  let x = joystick.x;
  let z = joystick.y;

  if (keys["ArrowLeft"] || keys["a"]) x = -1;
  if (keys["ArrowRight"] || keys["d"]) x = 1;
  if (keys["ArrowUp"] || keys["w"]) z = -1;
  if (keys["ArrowDown"] || keys["s"]) z = 1;

  selectedPlayer.position.x += x * PLAYER_SPEED;
  selectedPlayer.position.z += z * PLAYER_SPEED;

  selectedPlayer.position.x = THREE.MathUtils.clamp(
    selectedPlayer.position.x,
    -30,
    30
  );

  selectedPlayer.position.z = THREE.MathUtils.clamp(
    selectedPlayer.position.z,
    -48,
    48
  );

  if (Math.abs(x) + Math.abs(z) > 0.1) {
    selectedPlayer.rotation.y = Math.atan2(x, z);
  }

  const distance = selectedPlayer.position.distanceTo(ball.position);

  if (distance < 2.2 && ballVelocity.length() < 0.12) {
    ball.position.x = selectedPlayer.position.x;
    ball.position.z = selectedPlayer.position.z - 1.2;
  }
}

// ============================================
// CAMERA AND RENDERING
// ============================================

function animate() {
  animationFrame = requestAnimationFrame(animate);

  updatePlayer();
  updateBall();

  if (selectedPlayer) {
    const target = selectedPlayer.position;

    camera.position.lerp(
      new THREE.Vector3(
        target.x,
        25,
        target.z + 32
      ),
      0.035
    );

    camera.lookAt(target.x, 0, target.z - 5);
  }

  renderer.render(scene, camera);
}

function handleResize() {
  if (!renderer || !camera || !container) return;

  const width = container.clientWidth;
  const height = container.clientHeight;

  if (!width || !height) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
}

// ============================================
// START EXHIBITION MATCH
// ============================================

function startExhibition() {
  if (animationStarted) return;

  if (!THREE || !GLTFLoader || !container) {
    message.textContent = "Game engine could not start.";
    return;
  }

  animationStarted = true;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7897b4);

  camera = new THREE.PerspectiveCamera(
    55,
    container.clientWidth / container.clientHeight,
    0.1,
    500
  );

  camera.position.set(0, 25, 32);

  renderer = new THREE.WebGLRenderer({
    antialias: true
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(
    container.clientWidth,
    container.clientHeight
  );

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  container.appendChild(renderer.domElement);

  const ambient = new THREE.AmbientLight(0xffffff, 1.2);
  scene.add(ambient);

  const sunlight = new THREE.DirectionalLight(0xffffff, 2);
  sunlight.position.set(20, 40, 20);
  sunlight.castShadow = true;
  scene.add(sunlight);

  createStadium();
  createBall();
  createTeams();
  createControls();

  message.textContent = "Loading 3D football player...";

  loadPlayerModel();

  window.addEventListener("resize", handleResize);

  animate();
}

// ============================================
// KEYBOARD CONTROLS
// ============================================

window.addEventListener("keydown", event => {
  keys[event.key] = true;
});

window.addEventListener("keyup", event => {
  keys[event.key] = false;
});

window.startExhibition = startExhibition;
