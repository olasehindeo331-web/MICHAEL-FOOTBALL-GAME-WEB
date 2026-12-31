
// MICHAEL FOOTBALL GAME 27
// 3D Exhibition Match - Player and Touch Controls

let scene, camera, renderer, ball;
let players = [];
let selectedPlayer = 0;
let gameStarted = false;
let keys = {};
let ballVelocity = null;
let controlsCreated = false;

function createFootballGame() {
  const container = document.getElementById("game-container");

  if (!container || !window.THREE) {
    console.error("Game container or Three.js not found.");
    return;
  }

  if (gameStarted) {
    resizeGame();
    return;
  }

  gameStarted = true;
  ballVelocity = new THREE.Vector3();

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x173b27);

  camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
  camera.position.set(0, 25, 32);
  camera.lookAt(0, 0, 0);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x31552d, 2));

  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(-10, 25, 15);
  scene.add(light);

  createPitch();
  createGoals();
  createPlayers();
  createBall();
  createControls();

  resizeGame();
  window.addEventListener("resize", resizeGame);

  animate();
}

function createPitch() {
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 36),
    new THREE.MeshStandardMaterial({ color: 0x25833c })
  );
  grass.rotation.x = -Math.PI / 2;
  scene.add(grass);

  for (let i = 0; i < 9; i++) {
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 4),
      new THREE.MeshStandardMaterial({
        color: i % 2 ? 0x27883f : 0x207536
      })
    );
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(0, 0.015, -16 + i * 4);
    scene.add(stripe);
  }

  function line(x1, z1, x2, z2) {
    const points = [
      new THREE.Vector3(x1, 0.06, z1),
      new THREE.Vector3(x2, 0.06, z2)
    ];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    scene.add(new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({ color: 0xffffff })
    ));
  }

  line(-12, -18, 12, -18);
  line(-12, 18, 12, 18);
  line(-12, -18, -12, 18);
  line(12, -18, 12, 18);
  line(-12, 0, 12, 0);

  const circle = new THREE.Mesh(
    new THREE.RingGeometry(3.8, 3.9, 64),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide
    })
  );
  circle.rotation.x = -Math.PI / 2;
  circle.position.y = 0.07;
  scene.add(circle);

  const spot = new THREE.Mesh(
    new THREE.CircleGeometry(0.15, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  spot.rotation.x = -Math.PI / 2;
  spot.position.y = 0.08;
  scene.add(spot);
}

function createGoals() {
  [-18, 18].forEach(z => {
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff
    });

    [-3, 3].forEach(x => {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 2.5, 12),
        material
      );
      post.position.set(x, 1.25, z);
      scene.add(post);
    });

    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(6, 0.15, 0.15),
      material
    );
    bar.position.set(0, 2.5, z);
    scene.add(bar);
  });
}

function createPlayers() {
  players = [];

  for (let team = 0; team < 2; team++) {
    for (let i = 0; i < 5; i++) {
      const player = new THREE.Group();

      const shirt = new THREE.MeshStandardMaterial({
        color: team === 0 ? 0x1266ff : 0xf4f4f4,
        roughness: 0.65,
        emissive: team === 0 ? 0x001044 : 0x222222
      });

      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.55, 1.3, 16),
        shirt
      );
      body.position.y = 1.1;
      player.add(body);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xb8794e })
      );
      head.position.y = 2;
      player.add(head);

      const legMaterial = new THREE.MeshStandardMaterial({
        color: 0x222222
      });

      [-0.2, 0.2].forEach(x => {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.7, 0.25),
          legMaterial
        );
        leg.position.set(x, 0.35, 0);
        player.add(leg);
      });

      player.position.set(
        (i - 2) * 2.2,
        0,
        team === 0 ? 7 : -7
      );

      player.userData.team = team;
      player.userData.body = body;
      scene.add(player);
      players.push(player);
    }
  }

  selectPlayer(0);
}

function createBall() {
  ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 24, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4
    })
  );

  ball.position.set(0, 0.4, 0);
  scene.add(ball);
}

function createControls() {
  if (controlsCreated) return;
  controlsCreated = true;

  const style = document.createElement("style");
  style.textContent = `
    #mikel-controls {
      display:flex;
      flex-wrap:wrap;
      justify-content:center;
      gap:9px;
      padding:12px;
      background:#101820;
      width:100%;
      box-sizing:border-box;
    }
    #mikel-controls button {
      min-width:65px;
      min-height:48px;
      border:1px solid #e6bd45;
      border-radius:9px;
      background:#173b27;
      color:white;
      font-weight:bold;
      font-size:14px;
      touch-action:none;
    }
    #mikel-controls button:active {
      background:#d5a928;
      color:#111;
    }
  `;
  document.head.appendChild(style);

  const controls = document.createElement("div");
  controls.id = "mikel-controls";

  const buttons = [
    ["UP", "up"],
    ["LEFT", "left"],
    ["DOWN", "down"],
    ["RIGHT", "right"],
    ["KICK", "kick"],
    ["CHANGE PLAYER", "change"]
  ];

  buttons.forEach(([label, action]) => {
    const button = document.createElement("button");
    button.textContent = label;

    if (["up", "down", "left", "right"].includes(action)) {
      button.addEventListener("pointerdown", e => {
        e.preventDefault();
        keys[action] = true;
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach(event => {
        button.addEventListener(event, () => keys[action] = false);
      });
    } else if (action === "kick") {
      button.addEventListener("click", kickBall);
    } else {
      button.addEventListener("click", nextPlayer);
    }

    controls.appendChild(button);
  });

  const container = document.getElementById("game-container");
  container.insertAdjacentElement("afterend", controls);
}

function selectPlayer(index) {
  selectedPlayer = index;

  players.forEach((player, i) => {
    player.userData.body.material.emissive.setHex(
      i === index ? 0x555500 : 0x001044
    );
  });
}

function nextPlayer() {
  const bluePlayers = players
    .map((p, i) => p.userData.team === 0 ? i : -1)
    .filter(i => i !== -1);

  const position = bluePlayers.indexOf(selectedPlayer);
  selectPlayer(bluePlayers[(position + 1) % bluePlayers.length]);
}

function movePlayer() {
  const player = players[selectedPlayer];
  if (!player) return;

  const speed = 0.13;

  if (keys.up) player.position.z -= speed;
  if (keys.down) player.position.z += speed;
  if (keys.left) player.position.x -= speed;
  if (keys.right) player.position.x += speed;

  player.position.x = Math.max(-11, Math.min(11, player.position.x));
  player.position.z = Math.max(-17, Math.min(17, player.position.z));

  if (keys.up || keys.down || keys.left || keys.right) {
    player.rotation.y = Math.atan2(
      (keys.left ? -1 : 0) + (keys.right ? 1 : 0),
      (keys.up ? -1 : 0) + (keys.down ? 1 : 0)
    );
  }

  const distance = player.position.distanceTo(ball.position);

  if (distance < 1.5) {
    ball.position.x = player.position.x;
    ball.position.z = player.position.z - 1;
  }
}

function kickBall() {
  const player = players[selectedPlayer];
  if (!player || player.position.distanceTo(ball.position) > 3) return;

  ballVelocity.set(
    ball.position.x - player.position.x,
    0,
    ball.position.z - player.position.z - 2
  ).normalize().multiplyScalar(0.35);
}

function updateBall() {
  ball.position.add(ballVelocity);
  ballVelocity.multiplyScalar(0.98);

  if (Math.abs(ball.position.x) > 11) ballVelocity.x *= -0.7;
  if (Math.abs(ball.position.z) > 17) ballVelocity.z *= -0.7;

  ball.position.x = THREE.MathUtils.clamp(ball.position.x, -11, 11);
  ball.position.z = THREE.MathUtils.clamp(ball.position.z, -17, 17);
  ball.position.y = 0.4;
}

function resizeGame() {
  if (!renderer || !camera) return;

  const container = document.getElementById("game-container");
  const width = Math.max(container.clientWidth, 280);
  const height = Math.max(container.clientHeight, 300);

  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function animate() {
  requestAnimationFrame(animate);
  movePlayer();
  updateBall();
  renderer.render(scene, camera);
}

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

window.startExhibition = createFootballGame;
