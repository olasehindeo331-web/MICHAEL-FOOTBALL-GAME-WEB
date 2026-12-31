
// ============================================================
// MICHAEL FOOTBALL GAME 27
// 3D FOOTBALL MATCH ENGINE
// ============================================================

const THREE = window.THREE;
const GLTFLoader = window.GLTFLoader;

const container = document.getElementById("game-container");
const message = document.getElementById("mode-message");

let scene;
let camera;
let renderer;
let clock;
let ball;
let ballVelocity = new THREE.Vector3();
let players = [];
let homePlayers = [];
let awayPlayers = [];
let selectedPlayer;
let animationStarted = false;
let animationFrame;
let modelTemplate = null;

const keys = {};
const joystick = { x: 0, y: 0 };
let kickRequested = false;

const FIELD_LENGTH = 105;
const FIELD_WIDTH = 68;
const PLAYER_SPEED = 9;

// ------------------------------------------------------------
// MATERIALS
// ------------------------------------------------------------

const materials = {
  grass: new THREE.MeshStandardMaterial({
    color: 0x277a38,
    roughness: 0.95
  }),

  darkGrass: new THREE.MeshStandardMaterial({
    color: 0x1d6830,
    roughness: 0.95
  }),

  white: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.8
  }),

  home: new THREE.MeshStandardMaterial({
    color: 0xe6bd28,
    roughness: 0.65
  }),

  away: new THREE.MeshStandardMaterial({
    color: 0x174bca,
    roughness: 0.65
  }),

  seats: new THREE.MeshStandardMaterial({
    color: 0x173d38,
    roughness: 0.9
  }),

  dark: new THREE.MeshStandardMaterial({
    color: 0x101b20,
    roughness: 0.8
  })
};

// ------------------------------------------------------------
// START GAME
// ------------------------------------------------------------

function startExhibition() {
  if (animationStarted) {
    return;
  }

  if (!THREE || !GLTFLoader) {
    message.textContent = "Three.js could not load. Check your internet connection and reload.";
    return;
  }

  if (!container) {
    return;
  }

  animationStarted = true;

  message.textContent = "Preparing your football stadium...";

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x91b6d1);
  scene.fog = new THREE.Fog(0x91b6d1, 120, 260);

  camera = new THREE.PerspectiveCamera(
    48,
    container.clientWidth / Math.max(container.clientHeight, 1),
    0.1,
    500
  );

  camera.position.set(0, 55, 88);
  camera.lookAt(0, 0, 0);

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  clock = new THREE.Clock();

  addLighting();
  createSky();
  createPitch();
  createStadium();
  createGoals();
  createBall();
  createScoreboard();
  createPlayers();
  setupControls();

  loadPlayerModel();

  window.addEventListener("resize", resizeGame);

  animate();
}

// ------------------------------------------------------------
// LIGHTING
// ------------------------------------------------------------

function addLighting() {
  const ambient = new THREE.HemisphereLight(
    0xdceeff,
    0x31452b,
    2.0
  );

  scene.add(ambient);

  const sunlight = new THREE.DirectionalLight(0xffffff, 3);

  sunlight.position.set(-35, 65, 25);
  sunlight.castShadow = true;

  sunlight.shadow.mapSize.set(1024, 1024);
  sunlight.shadow.camera.left = -90;
  sunlight.shadow.camera.right = 90;
  sunlight.shadow.camera.top = 90;
  sunlight.shadow.camera.bottom = -90;

  scene.add(sunlight);

  // Stadium floodlights

  const positions = [
    [-52, 30, -42],
    [52, 30, -42],
    [-52, 30, 42],
    [52, 30, 42]
  ];

  positions.forEach(position => {
    const light = new THREE.PointLight(
      0xffffff,
      100,
      100,
      2
    );

    light.position.set(...position);
    scene.add(light);
  });
}

// ------------------------------------------------------------
// SKY
// ------------------------------------------------------------

function createSky() {
  const skyGeometry = new THREE.SphereGeometry(250, 32, 20);

  const skyMaterial = new THREE.MeshBasicMaterial({
    color: 0x8eb9d5,
    side: THREE.BackSide
  });

  const sky = new THREE.Mesh(skyGeometry, skyMaterial);
  scene.add(sky);
}

// ------------------------------------------------------------
// FOOTBALL PITCH
// ------------------------------------------------------------

function createPitch() {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 190),
    new THREE.MeshStandardMaterial({
      color: 0x172b20,
      roughness: 1
    })
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.2;
  ground.receiveShadow = true;
  scene.add(ground);

  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(FIELD_WIDTH, FIELD_LENGTH),
    materials.grass
  );

  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0;
  pitch.receiveShadow = true;
  scene.add(pitch);

  // Alternating grass stripes

  for (let i = 0; i < 10; i++) {
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(
        FIELD_WIDTH,
        FIELD_LENGTH / 10
      ),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0x2c803b : 0x236f33,
        roughness: 1
      })
    );

    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(
      0,
      0.015,
      -FIELD_LENGTH / 2 + (i + 0.5) * FIELD_LENGTH / 10
    );

    scene.add(stripe);
  }

  drawLine(0, -FIELD_LENGTH / 2, 0, FIELD_LENGTH / 2);
  drawLine(-FIELD_WIDTH / 2, 0, FIELD_WIDTH / 2, 0);

  drawRectangle(
    FIELD_WIDTH,
    FIELD_LENGTH,
    0,
    0
  );

  drawCircle(9.15, 0, 0);

  // Penalty areas

  drawRectangle(40.3, 16.5, 0, -FIELD_LENGTH / 2 + 8.25);
  drawRectangle(40.3, 16.5, 0, FIELD_LENGTH / 2 - 8.25);

  // Goal areas

  drawRectangle(18.3, 5.5, 0, -FIELD_LENGTH / 2 + 2.75);
  drawRectangle(18.3, 5.5, 0, FIELD_LENGTH / 2 - 2.75);

  // Penalty spots

  createSpot(0, -FIELD_LENGTH / 2 + 11);
  createSpot(0, FIELD_LENGTH / 2 - 11);

  createSpot(0, 0);
}

function drawLine(x1, z1, x2, z2) {
  const points = [
    new THREE.Vector3(x1, 0.07, z1),
    new THREE.Vector3(x2, 0.07, z2)
  ];

  const geometry = new THREE.BufferGeometry().setFromPoints(points);

  const line = new THREE.Line(
    geometry,
    materials.white
  );

  scene.add(line);
}

function drawRectangle(width, length, x, z) {
  const x1 = x - width / 2;
  const x2 = x + width / 2;
  const z1 = z - length / 2;
  const z2 = z + length / 2;

  drawLine(x1, z1, x2, z1);
  drawLine(x2, z1, x2, z2);
  drawLine(x2, z2, x1, z2);
  drawLine(x1, z2, x1, z1);
}

function drawCircle(radius, x, z) {
  const geometry = new THREE.BufferGeometry();
  const points = [];

  for (let i = 0; i <= 100; i++) {
    const angle = (i / 100) * Math.PI * 2;

    points.push(
      new THREE.Vector3(
        x + Math.cos(angle) * radius,
        0.08,
        z + Math.sin(angle) * radius
      )
    );
  }

  geometry.setFromPoints(points);

  scene.add(
    new THREE.Line(
      geometry,
      materials.white
    )
  );
}

function createSpot(x, z) {
  const spot = new THREE.Mesh(
    new THREE.CircleGeometry(0.25, 16),
    materials.white
  );

  spot.rotation.x = -Math.PI / 2;
  spot.position.set(x, 0.09, z);

  scene.add(spot);
}

// ------------------------------------------------------------
// STADIUM
// ------------------------------------------------------------

function createStadium() {
  const sides = [
    { x: 0, z: -64, width: 150, depth: 18 },
    { x: 0, z: 64, width: 150, depth: 18 },
    { x: -82, z: 0, width: 18, depth: 150 },
    { x: 82, z: 0, width: 18, depth: 150 }
  ];

  sides.forEach(side => {
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(
        side.width,
        14,
        side.depth
      ),
      materials.dark
    );

    stand.position.set(side.x, 7, side.z);
    stand.castShadow = true;
    scene.add(stand);

    createSeats(side);
  });

  // Roof supports

  for (let i = 0; i < 8; i++) {
    const x = -65 + i * 18.5;

    createPillar(x, -70);
    createPillar(x, 70);
  }

  createRoof();
}

function createSeats(side) {
  const rows = 7;
  const count = 36;

  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < count; i++) {
      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.8, 1.8),
        new THREE.MeshStandardMaterial({
          color: [
            0x164f43,
            0x1c6654,
            0x183c55,
            0x285a48
          ][Math.floor(Math.random() * 4)]
        })
      );

      if (side.width > side.depth) {
        seat.position.set(
          -70 + i * 4,
          3 + row * 1.5,
          side.z
        );
      } else {
        seat.position.set(
          side.x,
          3 + row * 1.5,
          -70 + i * 4
        );
      }

      scene.add(seat);
    }
  }
}

function createPillar(x, z) {
  const pillar = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 25, 1.2),
    materials.dark
  );

  pillar.position.set(x, 12, z);
  scene.add(pillar);
}

function createRoof() {
  const roofMaterial = new THREE.MeshStandardMaterial({
    color: 0x293b43,
    metalness: 0.45,
    roughness: 0.5
  });

  const roofPositions = [
    [0, 21, -70],
    [0, 21, 70],
    [-82, 21, 0],
    [82, 21, 0]
  ];

  roofPositions.forEach((position, index) => {
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(
        index < 2 ? 155 : 18,
        2,
        index < 2 ? 18 : 155
      ),
      roofMaterial
    );

    roof.position.set(...position);
    scene.add(roof);
  });
}

// ------------------------------------------------------------
// GOALS
// ------------------------------------------------------------

function createGoals() {
  createGoal(-FIELD_LENGTH / 2);
  createGoal(FIELD_LENGTH / 2);
}

function createGoal(z) {
  const width = 7.32;
  const height = 2.44;
  const depth = z < 0 ? -3 : 3;

  const postMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.4,
    roughness: 0.3
  });

  function post(x, y, zz, w, h, d) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      postMaterial
    );

    mesh.position.set(x, y, zz);
    mesh.castShadow = true;
    scene.add(mesh);
  }

  post(-width / 2, height / 2, z, 0.15, height, 0.15);
  post(width / 2, height / 2, z, 0.15, height, 0.15);
  post(0, height, z, width, 0.15, 0.15);

  // Goal net frame

  post(-width / 2, height / 2, z + depth, 0.08, height, 0.08);
  post(width / 2, height / 2, z + depth, 0.08, height, 0.08);

  const netMaterial = new THREE.MeshBasicMaterial({
    color: 0xdde5e8,
    wireframe: true,
    transparent: true,
    opacity: 0.4
  });

  const net = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, Math.abs(depth)),
    netMaterial
  );

  net.position.set(0, height / 2, z + depth / 2);
  scene.add(net);
}

// ------------------------------------------------------------
// BALL
// ------------------------------------------------------------

function createBall() {
  const geometry = new THREE.SphereGeometry(0.65, 32, 24);

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.45
  });

  ball = new THREE.Mesh(geometry, material);
  ball.position.set(0, 0.7, 0);
  ball.castShadow = true;
  ball.receiveShadow = true;

  scene.add(ball);

  const pattern = new THREE.Group();

  const blackMaterial = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 0.6
  });

  for (let i = 0; i < 5; i++) {
    const panel = new THREE.Mesh(
      new THREE.CircleGeometry(0.15, 5),
      blackMaterial
    );

    panel.position.set(
      Math.sin(i * 1.25) * 0.48,
      Math.cos(i * 1.25) * 0.35,
      0.48
    );

    pattern.add(panel);
  }

  ball.add(pattern);
}

// ------------------------------------------------------------
// SCOREBOARD
// ------------------------------------------------------------

function createScoreboard() {
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(18, 6, 1),
    new THREE.MeshStandardMaterial({
      color: 0x07120f,
      metalness: 0.3,
      roughness: 0.5
    })
  );

  board.position.set(0, 17, -75);
  scene.add(board);

  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;

  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#07120f";
  ctx.fillRect(0, 0, 1024, 256);

  ctx.fillStyle = "#f2c94c";
  ctx.font = "bold 100px Arial";
  ctx.textAlign = "center";
  ctx.fillText("MICHAEL FC   0 - 0   OPPONENT", 512, 160);

  const texture = new THREE.CanvasTexture(canvas);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(17.5, 4.3),
    new THREE.MeshBasicMaterial({
      map: texture
    })
  );

  screen.position.set(0, 17, -74.45);
  scene.add(screen);
}

// ------------------------------------------------------------
// PLAYER MODEL
// ------------------------------------------------------------

function loadPlayerModel() {
  const loader = new GLTFLoader();

  loader.load(
    "./soccer-player-character.glb",

    gltf => {
      modelTemplate = gltf.scene;

      modelTemplate.traverse(object => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });

      createTeamsFromModel();

      message.textContent = "Stadium ready. Match started!";
    },

    undefined,

    error => {
      console.error("Player model loading failed:", error);

      message.textContent =
        "The player model could not load. Check the GLB filename and repository location.";

      createFallbackTeams();
    }
  );
}

function createTeamsFromModel() {
  if (!modelTemplate) return;

  // Remove temporary players before adding model players.

  players.forEach(player => scene.remove(player.group));

  players = [];
  homePlayers = [];
  awayPlayers = [];

  for (let i = 0; i < 11; i++) {
    const home = makePlayer(
      modelTemplate,
      materials.home,
      i
    );

    const away = makePlayer(
      modelTemplate,
      materials.away,
      i
    );

    homePlayers.push(home);
    awayPlayers.push(away);
    players.push(home, away);
  }

  selectedPlayer = homePlayers[9];
}

function makePlayer(model, teamMaterial, index) {
  const group = new THREE.Group();

  const character = model.clone(true);

  character.scale.setScalar(1);
  character.position.y = 0;

  group.add(character);

  const homePositions = [
    [0, -48],
    [-25, -35],
    [-9, -36],
    [9, -36],
    [25, -35],
    [-23, -12],
    [-8, -15],
    [8, -15],
    [23, -12],
    [-9, 12],
    [9, 12]
  ];

  const awayPositions = [
    [0, 48],
    [-25, 35],
    [-9, 36],
    [9, 36],
    [25, 35],
    [-23, 12],
    [-8, 15],
    [8, 15],
    [23, 12],
    [-9, -12],
    [9, -12]
  ];

  const isHome = teamMaterial === materials.home;
  const position = isHome ? homePositions[index] : awayPositions[index];

  group.position.set(position[0], 0, position[1]);

  if (!isHome) {
    group.rotation.y = Math.PI;
  }

  scene.add(group);

  return {
    group,
    speed: PLAYER_SPEED,
    team: isHome ? "home" : "away"
  };
}

// ------------------------------------------------------------
// FALLBACK PLAYERS
// ------------------------------------------------------------

function createPlayers() {
  createFallbackTeams();
}
function createFallbackTeams() {
  for (let i = 0; i < 11; i++) {
    const home = createFallbackPlayer(
      materials.home,
      i,
      true
    );

    const away = createFallbackPlayer(
      materials.away,
      i,
      false
    );

    homePlayers.push(home);
    awayPlayers.push(away);
    players.push(home, away);
  }

  selectedPlayer = homePlayers[9];
}

function createFallbackPlayer(material, index, isHome) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.65, 1.3, 4, 8),
    material
  );

  body.position.y = 1.5;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 16, 16),
    new THREE.MeshStandardMaterial({
      color: 0x9b6849
    })
  );

  head.position.y = 2.65;
  group.add(head);

  const positions = isHome
    ? [-30 + index * 6, -35 + (index % 3) * 12]
    : [-30 + index * 6, 35 - (index % 3) * 12];

  group.position.set(positions[0], 0, positions[1]);

  if (!isHome) {
    group.rotation.y = Math.PI;
  }

  scene.add(group);

  return {
    group,
    speed: PLAYER_SPEED,
    team: isHome ? "home" : "away"
  };
}

// ------------------------------------------------------------
// CONTROLS
// ------------------------------------------------------------

function setupControls() {
  document.addEventListener("keydown", event => {
    keys[event.key.toLowerCase()] = true;

    if (event.key === " ") {
      kickRequested = true;
    }
  });

  document.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
  });

  const up = document.getElementById("move-up");
  const down = document.getElementById("move-down");
  const left = document.getElementById("move-left");
  const right = document.getElementById("move-right");
  const kick = document.getElementById("kick-button");

  function bindButton(element, key) {
    if (!element) return;

    element.addEventListener("pointerdown", event => {
      event.preventDefault();
      keys[key] = true;
    });

    element.addEventListener("pointerup", () => {
      keys[key] = false;
    });

    element.addEventListener("pointerleave", () => {
      keys[key] = false;
    });

    element.addEventListener("pointercancel", () => {
      keys[key] = false;
    });
  }

  bindButton(up, "w");
  bindButton(down, "s");
  bindButton(left, "a");
  bindButton(right, "d");

  if (kick) {
    kick.addEventListener("pointerdown", event => {
      event.preventDefault();
      kickRequested = true;
    });
  }
}

// ------------------------------------------------------------
// PLAYER MOVEMENT
// ------------------------------------------------------------

function updatePlayers(delta) {
  if (!selectedPlayer) return;

  let x = 0;
  let z = 0;

  if (keys.w || keys.arrowup) z -= 1;
  if (keys.s || keys.arrowdown) z += 1;
  if (keys.a || keys.arrowleft) x -= 1;
  if (keys.d || keys.arrowright) x += 1;

  x += joystick.x;
  z += joystick.y;

  const length = Math.sqrt(x * x + z * z);

  if (length > 0) {
    x /= length;
    z /= length;

    selectedPlayer.group.position.x += x * PLAYER_SPEED * delta;
    selectedPlayer.group.position.z += z * PLAYER_SPEED * delta;

    selectedPlayer.group.rotation.y = Math.atan2(x, z);
  }

  selectedPlayer.group.position.x = THREE.MathUtils.clamp(
    selectedPlayer.group.position.x,
    -FIELD_WIDTH / 2 + 1,
    FIELD_WIDTH / 2 - 1
  );

  selectedPlayer.group.position.z = THREE.MathUtils.clamp(
    selectedPlayer.group.position.z,
    -FIELD_LENGTH / 2 + 1,
    FIELD_LENGTH / 2 - 1
  );

  // Keep the ball near the selected player.

  const distance = selectedPlayer.group.position.distanceTo(ball.position);

  if (distance < 2.5) {
    ball.position.x = selectedPlayer.group.position.x;
    ball.position.z = selectedPlayer.group.position.z + 1.3;
  }

  if (kickRequested) {
    kickBall();
    kickRequested = false;
  }
}

// ------------------------------------------------------------
// KICK BALL
// ------------------------------------------------------------

function kickBall() {
  if (!selectedPlayer) return;

  const direction = new THREE.Vector3(0, 0, -1);

  direction.applyAxisAngle(
    new THREE.Vector3(0, 1, 0),
    selectedPlayer.group.rotation.y
  );

  ballVelocity.set(
    direction.x * 25,
    5,
    direction.z * 25
  );
}

// ------------------------------------------------------------
// BALL PHYSICS
// ------------------------------------------------------------

function updateBall(delta) {
  ball.position.addScaledVector(ballVelocity, delta);

  ballVelocity.y -= 18 * delta;

  if (ball.position.y < 0.65) {
    ball.position.y = 0.65;
    ballVelocity.y *= -0.35;
  }

  ballVelocity.multiplyScalar(0.985);

  ball.rotation.x += ballVelocity.z * delta;
  ball.rotation.z -= ballVelocity.x * delta;

  if (Math.abs(ball.position.x) > FIELD_WIDTH / 2) {
    ballVelocity.x *= -0.6;
  }

  if (Math.abs(ball.position.z) > FIELD_LENGTH / 2) {
    ballVelocity.z *= -0.6;
  }
}

// ------------------------------------------------------------
// CAMERA
// ------------------------------------------------------------

function updateCamera() {
  if (!selectedPlayer) return;

  const target = selectedPlayer.group.position;

  const desired = new THREE.Vector3(
    target.x,
    43,
    target.z + 55
  );

  camera.position.lerp(desired, 0.025);

  camera.lookAt(
    target.x,
    0,
    target.z
  );
}

// ------------------------------------------------------------
// RESIZE
// ------------------------------------------------------------

function resizeGame() {
  if (!renderer || !camera || !container) return;

  const width = container.clientWidth;
  const height = Math.max(container.clientHeight, 1);

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
}

// ------------------------------------------------------------
// GAME LOOP
// ------------------------------------------------------------

function animate() {
  if (!animationStarted) return;

  animationFrame = requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  updatePlayers(delta);
  updateBall(delta);
  updateCamera();

  renderer.render(scene, camera);
}

// ------------------------------------------------------------
// GLOBAL START FUNCTION
// ------------------------------------------------------------

window.startExhibition = startExhibition;
