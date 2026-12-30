
"use strict";

// MICHAEL FOOTBALL GAME
// 3D browser football foundation

const container = document.getElementById("game-container");

if (!window.THREE) {
  container.innerHTML = "Unable to load 3D graphics. Check your internet connection.";
  throw new Error("Three.js failed to load.");
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101b27);
scene.fog = new THREE.Fog(0x101b27, 90, 190);

const camera = new THREE.PerspectiveCamera(
  55,
  container.clientWidth / container.clientHeight,
  0.1,
  500
);

camera.position.set(0, 48, 65);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

container.appendChild(renderer.domElement);

const ambient = new THREE.HemisphereLight(0xffffff, 0x263b28, 2);
scene.add(ambient);

const sunlight = new THREE.DirectionalLight(0xffffff, 2.5);
sunlight.position.set(-35, 65, 35);
sunlight.castShadow = true;
scene.add(sunlight);

// MATERIALS

const grassMaterial = new THREE.MeshStandardMaterial({
  color: 0x26783d,
  roughness: 0.95
});

const whiteMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff
});

const blueMaterial = new THREE.MeshStandardMaterial({
  color: 0x1459df,
  roughness: 0.7
});

const redMaterial = new THREE.MeshStandardMaterial({
  color: 0xe32e32,
  roughness: 0.7
});

const darkMaterial = new THREE.MeshStandardMaterial({
  color: 0x18252e
});

// FOOTBALL PITCH

const field = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 100),
  grassMaterial
);

field.rotation.x = -Math.PI / 2;
field.receiveShadow = true;
scene.add(field);

// GRASS STRIPES

for (let i = 0; i < 10; i++) {
  const stripe = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 10),
    new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0x2d8444 : 0x246e39
    })
  );

  stripe.rotation.x = -Math.PI / 2;
  stripe.position.set(0, 0.015, -45 + i * 10);
  scene.add(stripe);
}

// PITCH MARKINGS

function line(x1, z1, x2, z2) {
  const geometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(x1, 0.04, z1),
    new THREE.Vector3(x2, 0.04, z2)
  ]);

  const marking = new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({ color: 0xffffff })
  );

  scene.add(marking);
}

line(-30, -50, 30, -50);
line(-30, 50, 30, 50);
line(-30, -50, -30, 50);
line(30, -50, 30, 50);
line(-30, 0, 30, 0);

// CENTRE CIRCLE

const circle = new THREE.Mesh(
  new THREE.RingGeometry(9.8, 10, 64),
  whiteMaterial
);

circle.rotation.x = -Math.PI / 2;
circle.position.y = 0.05;
scene.add(circle);

// CENTRE SPOT

const centreSpot = new THREE.Mesh(
  new THREE.CircleGeometry(0.25, 24),
  whiteMaterial
);

centreSpot.rotation.x = -Math.PI / 2;
centreSpot.position.y = 0.06;
scene.add(centreSpot);

// PENALTY AREAS

function makeBox(width, height, depth, x, y, z, material) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

line(-20, -50, -20, -33);
line(20, -50, 20, -33);
line(-20, -33, 20, -33);

line(-20, 50, -20, 33);
line(20, 50, 20, 33);
line(-20, 33, 20, 33);

// GOALS

function createGoal(z) {
  const group = new THREE.Group();

  const postMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.2,
    roughness: 0.4
  });

  function post(x, y, depth) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, y, 0.25),
      postMaterial
    );

    mesh.position.set(x, y / 2, depth);
    group.add(mesh);
  }

  post(-4, 3, 0);
  post(4, 3, 0);

  const crossbar = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.25, 0.25),
    postMaterial
  );

  crossbar.position.set(0, 3, 0);
  group.add(crossbar);

  group.position.z = z;
  scene.add(group);
}

createGoal(-50);
createGoal(50);

// FOOTBALL

const ball = new THREE.Mesh(
  new THREE.SphereGeometry(0.55, 24, 24),
  new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.55
  })
);

ball.position.set(0, 0.65, 0);
ball.castShadow = true;
scene.add(ball);

// PLAYERS

const players = [];

function createPlayer(x, z, team, number) {
  const group = new THREE.Group();

  const jersey = team === 0 ? blueMaterial : redMaterial;

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.55, 0.65, 4, 8),
    jersey
  );

  body.position.y = 1.25;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xb9815b })
  );

  head.position.y = 2.15;
  group.add(head);

  const legMaterial = new THREE.MeshStandardMaterial({
    color: 0x20252b
  });

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.16, 0.55, 3, 6),
      legMaterial
    );

    leg.position.set(side * 0.2, 0.42, 0);
    group.add(leg);
  }

  group.position.set(x, 0, z);
  scene.add(group);

  players.push({
    object: group,
    team: team,
    number: number,
    homeX: x,
    homeZ: z
  });
}

for (let i = 0; i < 11; i++) {
  const x = (i % 4) * 9 - 13.5;
  const z = Math.floor(i / 4) * 13 - 35;

  createPlayer(x, z, 0, i + 1);
  createPlayer(-x, -z, 1, i + 1);
}

// STADIUM STRUCTURE

const standMaterial = new THREE.MeshStandardMaterial({
  color: 0x263c50,
  roughness: 0.85
});

makeBox(75, 12, 9, 0, 5, -58, standMaterial);
makeBox(75, 12, 9, 0, 5, 58, standMaterial);
makeBox(9, 12, 100, -38, 5, 0, standMaterial);
makeBox(9, 12, 100, 38, 5, 0, standMaterial);

// STADIUM FLOODLIGHTS

for (const x of [-38, 38]) {
  for (const z of [-48, 48]) {
    makeBox(0.6, 22, 0.6, x, 11, z, whiteMaterial);

    const light = new THREE.PointLight(0xffffff, 90, 65);
    light.position.set(x, 22, z);
    scene.add(light);
  }
}

// CAMERA CONTROLS

let cameraAngle = 0;

function animate() {
  requestAnimationFrame(animate);

  ball.rotation.x += 0.005;
  ball.rotation.z += 0.01;

  cameraAngle += 0.0004;

  camera.position.x = Math.sin(cameraAngle) * 3;
  camera.position.y = 48;
  camera.position.z = 65;

  camera.lookAt(0, 0, 0);

  renderer.render(scene, camera);
}

animate();

// RESPONSIVE SCREEN

window.addEventListener("resize", () => {
  const width = container.clientWidth;
  const height = container.clientHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
});

// REMOVE LOADING MESSAGE

const loading = container.querySelector(".loading");

if (loading) {
  loading.style.display = "none";
}

console.log("MICHAEL FOOTBALL GAME 3D ENGINE READY");
