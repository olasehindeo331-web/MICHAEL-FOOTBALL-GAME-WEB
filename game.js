
// MICHAEL FOOTBALL GAME
// 3D Exhibition Stadium

let scene;
let camera;
let renderer;
let ball;
let players = [];
let animationStarted = false;

const container = document.getElementById("game-container");

function createFootballGame() {
  if (!container || !window.THREE || renderer) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x142b20);

  camera = new THREE.PerspectiveCamera(
    55,
    1,
    0.1,
    1000
  );

  camera.position.set(0, 19, 27);
  camera.lookAt(0, 0, 0);

  renderer = new THREE.WebGLRenderer({
    antialias: true
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const sunlight = new THREE.DirectionalLight(0xffffff, 2);
  sunlight.position.set(5, 15, 10);
  scene.add(sunlight);

  scene.add(new THREE.AmbientLight(0xffffff, 1));

  createPitch();
  createGoals();
  createPlayers();
  createBall();

  resizeGame();
  window.addEventListener("resize", resizeGame);

  animationStarted = true;
  animate();
}

function createPitch() {
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 30),
    new THREE.MeshStandardMaterial({
      color: 0x16823b
    })
  );

  grass.rotation.x = -Math.PI / 2;
  scene.add(grass);

  // Grass stripes
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 5),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0x16823b : 0x116b30
      })
    );

    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(0, 0.01, -12.5 + i * 5);
    scene.add(stripe);
  }

  const white = new THREE.LineBasicMaterial({
    color: 0xffffff
  });

  function line(x1, z1, x2, z2) {
    const points = [
      new THREE.Vector3(x1, 0.04, z1),
      new THREE.Vector3(x2, 0.04, z2)
    ];

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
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
  circle.position.y = 0.05;
  scene.add(circle);
}

function createGoals() {
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff
  });

  [-15, 15].forEach(z => {
    const post1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 2, 0.15),
      material
    );

    const post2 = post1.clone();
    const crossbar = new THREE.Mesh(
      new THREE.BoxGeometry(4, 0.15, 0.15),
      material
    );

    post1.position.set(-2, 1, z);
    post2.position.set(2, 1, z);
    crossbar.position.set(0, 2, z);

    scene.add(post1, post2, crossbar);
  });
}

function createPlayers() {
  const teamColors = [0x1555ff, 0xe8e8e8];

  for (let team = 0; team < 2; team++) {
    for (let i = 0; i < 5; i++) {
      const player = new THREE.Group();

      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.4, 1.1, 16),
        new THREE.MeshStandardMaterial({
          color: teamColors[team]
        })
      );

      body.position.y = 0.9;

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 16, 16),
        new THREE.MeshStandardMaterial({
          color: 0xd9a078
        })
      );

      head.position.y = 1.65;

      player.add(body, head);

      player.position.set(
        team === 0 ? -5 + i * 2 : -5 + i * 2,
        0,
        team === 0 ? -7 : 7
      );

      scene.add(player);
      players.push(player);
    }
  }
}

function createBall() {
  ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 24, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffffff
    })
  );

  ball.position.set(0, 0.4, 0);
  scene.add(ball);
}

function resizeGame() {
  if (!renderer || !container) return;

  const width = container.clientWidth;
  const height = container.clientHeight;

  if (!width || !height) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
}

function animate() {
  if (!animationStarted) return;

  requestAnimationFrame(animate);

  if (ball) {
    ball.rotation.x += 0.025;
    ball.rotation.z += 0.018;
    ball.position.x = Math.sin(Date.now() * 0.0007) * 2;
  }

  players.forEach((player, index) => {
    player.position.x += Math.sin(
      Date.now() * 0.001 + index
    ) * 0.001;
  });

  resizeGame();
  renderer.render(scene, camera);
}

// Start the 3D game when Exhibition Mode is opened.
window.startExhibition = function() {
  if (!renderer) {
    createFootballGame();
  } else {
    resizeGame();
  }
};
