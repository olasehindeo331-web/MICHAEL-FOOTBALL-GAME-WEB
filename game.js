
// MICHAEL FOOTBALL GAME 27
// Player Movement and Touch Controls

let scene;
let camera;
let renderer;
let ball;
let players = [];
let selectedPlayer = null;
let animationStarted = false;

let keys = {};
let joystick = { x: 0, y: 0 };
let kickRequested = false;

let ballVelocity = new THREE.Vector3(0, 0, 0);

const container = document.getElementById("game-container");

function createFootballGame() {
  if (!container || !window.THREE || renderer) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x142b20);

  camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1000);
  camera.position.set(0, 22, 29);
  camera.lookAt(0, 0, 0);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 1.2));

  const sunlight = new THREE.DirectionalLight(0xffffff, 2);
  sunlight.position.set(5, 20, 10);
  scene.add(sunlight);

  createPitch();
  createGoals();
  createPlayers();
  createBall();
  createControls();

  resizeGame();

  window.addEventListener("resize", resizeGame);

  animationStarted = true;
  animate();
}

// FOOTBALL PITCH

function createPitch() {
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 30),
    new THREE.MeshStandardMaterial({ color: 0x16823b })
  );

  grass.rotation.x = -Math.PI / 2;
  scene.add(grass);

  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 5),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0x16823b : 0x116b30
      })
    );

    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(0, 0.02, -12.5 + i * 5);
    scene.add(stripe);
  }

  const white = new THREE.LineBasicMaterial({ color: 0xffffff });

  function line(x1, z1, x2, z2) {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x1, 0.05, z1),
      new THREE.Vector3(x2, 0.05, z2)
    ]);

    scene.add(new THREE.Line(geometry, white));
  }

  line(-10, -15, 10, -15);
  line(-10, 15, 10, 15);
  line(-10, -15, -10, 15);
  line(10, -15, 10, 15);
  line(-10, 0, 10, 0);

  const circle = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 2.5, 64),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide
    })
  );

  circle.rotation.x = -Math.PI / 2;
  circle.position.y = 0.06;
  scene.add(circle);
}

// GOAL POSTS

function createGoals() {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff });

  [-15, 15].forEach(z => {
    const left = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 2, 0.15),
      material
    );

    const right = left.clone();

    const top = new THREE.Mesh(
      new THREE.BoxGeometry(4, 0.15, 0.15),
      material
    );

    left.position.set(-2, 1, z);
    right.position.set(2, 1, z);
    top.position.set(0, 2, z);

    scene.add(left, right, top);
  });
}

// CREATE BOTH TEAMS

function createPlayers() {
  const colors = [0x1555ff, 0xe8e8e8];

  for (let team = 0; team < 2; team++) {
    for (let i = 0; i < 5; i++) {
      const player = new THREE.Group();

      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.4, 1.1, 16),
        new THREE.MeshStandardMaterial({ color: colors[team] })
      );

      body.position.y = 0.9;

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xd9a078 })
      );

      head.position.y = 1.65;

      player.add(body, head);

      player.position.set(
        -5 + i * 2.5,
        0,
        team === 0 ? -7 : 7
      );

      player.userData.team = team;
      player.userData.speed = 0.11;

      scene.add(player);
      players.push(player);
    }
  }

  selectedPlayer = players[0];

  if (selectedPlayer) {
    selectedPlayer.children[0].material.emissive.setHex(0x333333);
  }
}

// FOOTBALL

function createBall() {
  ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );

  ball.position.set(0, 0.4, 0);
  scene.add(ball);
}

// TOUCH CONTROLS

function createControls() {
  const controls = document.createElement("div");

  controls.style.cssText = `
    display:flex;
    justify-content:center;
    gap:15px;
    flex-wrap:wrap;
    margin:15px auto;
  `;

  controls.innerHTML = `
    <button id="move-left">◀ LEFT</button>
    <button id="move-up">▲ UP</button>
    <button id="move-down">▼ DOWN</button>
    <button id="move-right">RIGHT ▶</button>
    <button id="kick-ball">KICK ⚽</button>
    <button id="change-player">CHANGE PLAYER</button>
  `;

  container.after(controls);

  controls.querySelectorAll("button").forEach(button => {
    button.style.cssText = `
      background:#153c26;
      color:white;
      border:1px solid #e9bd43;
      border-radius:8px;
      padding:13px 10px;
      font-weight:bold;
    `;
  });

  const bind = (id, key) => {
    const button = document.getElementById(id);

    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      keys[key] = true;
    });

    button.addEventListener("pointerup", () => {
      keys[key] = false;
    });

    button.addEventListener("pointerleave", () => {
      keys[key] = false;
    });

    button.addEventListener("pointercancel", () => {
      keys[key] = false;
    });
  };

  bind("move-left", "ArrowLeft");
  bind("move-right", "ArrowRight");
  bind("move-up", "ArrowUp");
  bind("move-down", "ArrowDown");

  document.getElementById("kick-ball").addEventListener("click", () => {
    kickRequested = true;
  });

  document.getElementById("change-player").addEventListener("click", () => {
    selectNextPlayer();
  });
}

// SELECT NEXT PLAYER

function selectNextPlayer() {
  if (!selectedPlayer) return;

  selectedPlayer.children[0].material.emissive.setHex(0x000000);

  const teamPlayers = players.filter(p => p.userData.team === 0);
  let index = teamPlayers.indexOf(selectedPlayer);

  index = (index + 1) % teamPlayers.length;

  selectedPlayer = teamPlayers[index];
  selectedPlayer.children[0].material.emissive.setHex(0x333333);
}

// PLAYER MOVEMENT

function movePlayer() {
  if (!selectedPlayer) return;

  const speed = selectedPlayer.userData.speed;

  if (keys.ArrowLeft) selectedPlayer.position.x -= speed;
  if (keys.ArrowRight) selectedPlayer.position.x += speed;
  if (keys.ArrowUp) selectedPlayer.position.z -= speed;
  if (keys.ArrowDown) selectedPlayer.position.z += speed;

  selectedPlayer.position.x = THREE.MathUtils.clamp(
    selectedPlayer.position.x, -9.5, 9.5
  );

  selectedPlayer.position.z = THREE.MathUtils.clamp(
    selectedPlayer.position.z, -14.5, 14.5
  );

  const distance = selectedPlayer.position.distanceTo(ball.position);

  if (distance < 1.2 && kickRequested) {
    ballVelocity.set(
      0,
      0,
      -0.35
    );
  }

  kickRequested = false;
}

// BALL PHYSICS

function updateBall() {
  if (!ball) return;

  ball.position.add(ballVelocity);

  ballVelocity.multiplyScalar(0.98);

  ball.position.y = 0.4;

  ball.position.x = THREE.MathUtils.clamp(
    ball.position.x, -9.5, 9.5
  );

  if (ball.position.z < -14 || ball.position.z > 14) {
    ballVelocity.set(0, 0, 0);
  }

  ball.rotation.x += ballVelocity.z * 0.1;
  ball.rotation.z += ballVelocity.x * 0.1;

  if (selectedPlayer && selectedPlayer.position.distanceTo(ball.position) < 0.9) {
    ball.position.x = selectedPlayer.position.x;
    ball.position.z = selectedPlayer.position.z - 0.8;
  }
}

// CAMERA AND SCREEN

function resizeGame() {
  if (!renderer || !container) return;

  const width = container.clientWidth;
  const height = container.clientHeight;

  if (!width || !height) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
}

// ANIMATION

function animate() {
  if (!animationStarted) return;

  requestAnimationFrame(animate);

  movePlayer();
  updateBall();

  renderer.render(scene, camera);
}

// START EXHIBITION MODE

window.startExhibition = function() {
  if (!renderer) {
    createFootballGame();
  } else {
    resizeGame();
  }
};
