
const container = document.getElementById("game-container");
const message = document.getElementById("mode-message");

let currentMode = "";
let matchTime = 0;
let homeScore = 0;
let awayScore = 0;
let matchTimer = null;
let careerWins = Number(localStorage.getItem("mfWins") || 0);
let careerMatches = Number(localStorage.getItem("mfMatches") || 0);

const teams = [
  "MICHAEL FC",
  "REAL MADRID",
  "BARCELONA",
  "MANCHESTER CITY",
  "LIVERPOOL",
  "ARSENAL",
  "CHELSEA",
  "BAYERN MUNICH",
  "PSG",
  "JUVENTUS"
];

// 3D STADIUM
function createStadium() {
  if (!container || !window.THREE) {
    if (container) {
      container.innerHTML =
        '<div class="loading">3D stadium could not load. Check your internet connection.</div>';
    }
    return;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87b9d8);

  const camera = new THREE.PerspectiveCamera(
    55,
    container.clientWidth / container.clientHeight,
    0.1,
    1000
  );

  camera.position.set(0, 48, 62);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x345533, 2));

  const sunlight = new THREE.DirectionalLight(0xffffff, 2);
  sunlight.position.set(20, 40, 20);
  scene.add(sunlight);

  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 64),
    new THREE.MeshStandardMaterial({ color: 0x197c36 })
  );

  grass.rotation.x = -Math.PI / 2;
  scene.add(grass);

  const lineMaterial = new THREE.LineBasicMaterial({ color: 0xffffff });

  function line(points) {
    const geometry = new THREE.BufferGeometry().setFromPoints(
      points.map(p => new THREE.Vector3(p[0], 0.08, p[1]))
    );
    scene.add(new THREE.Line(geometry, lineMaterial));
  }

  line([[-50,-32],[50,-32],[50,32],[-50,32],[-50,-32]]);
  line([[0,-32],[0,32]]);
  line([[-50,0],[50,0]]);

  const circlePoints = [];
  for (let i = 0; i <= 80; i++) {
    const a = i / 80 * Math.PI * 2;
    circlePoints.push([Math.cos(a) * 10, Math.sin(a) * 10]);
  }
  line(circlePoints);

  // Stadium stands
  const standMaterial = new THREE.MeshStandardMaterial({
    color: 0x263b32
  });

  for (let i = 0; i < 4; i++) {
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(110, 8, 8),
      standMaterial
    );
    stand.position.set(0, 4, i < 2 ? -39 : 39);
    scene.add(stand);
  }

  // Players
  const players = [];

  for (let team = 0; team < 2; team++) {
    for (let i = 0; i < 11; i++) {
      const material = new THREE.MeshStandardMaterial({
        color: team === 0 ? 0xe9e9e9 : 0xd52c28
      });

      const player = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.8, 2.5, 12),
        material
      );

      player.position.set(
        team === 0 ? -18 + (i % 4) * 8 : 18 - (i % 4) * 8,
        1.3,
        -25 + Math.floor(i / 4) * 17
      );

      scene.add(player);
      players.push(player);
    }
  }

  // Football
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 20, 20),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );

  ball.position.set(0, 1, 0);
  scene.add(ball);

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    const t = clock.getElapsedTime();

    players.forEach((player, i) => {
      player.position.x += Math.sin(t + i) * 0.008;
      player.position.z += Math.cos(t + i) * 0.008;
    });

    ball.rotation.x += 0.015;
    ball.rotation.z += 0.02;

    renderer.render(scene, camera);
  }

  animate();

  window.addEventListener("resize", () => {
    if (!container.clientWidth || !container.clientHeight) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });
}

// MATCH SCORE
function updateScore() {
  const score = document.querySelector(".score");
  if (score) score.textContent = homeScore + " - " + awayScore;
}

// MATCH CLOCK
function startMatch() {
  clearInterval(matchTimer);

  matchTime = 0;
  homeScore = 0;
  awayScore = 0;
  updateScore();

  message.innerHTML = `
    <h3>MATCH IN PROGRESS</h3>
    <p id="match-clock">00:00</p>
    <p>MICHAEL FC vs OPPONENT</p>
    <button id="pause-match">PAUSE MATCH</button>
    <button id="stop-match">END MATCH</button>
  `;

  let paused = false;

  matchTimer = setInterval(() => {
    if (paused) return;

    matchTime++;

    const minutes = String(Math.floor(matchTime / 60)).padStart(2, "0");
    const seconds = String(matchTime % 60).padStart(2, "0");

    const clock = document.getElementById("match-clock");
    if (clock) clock.textContent = minutes + ":" + seconds;

    if (matchTime >= 180) {
      clearInterval(matchTimer);
      message.innerHTML += "<p>FULL TIME!</p>";
    }
  }, 1000);

  document.getElementById("pause-match").onclick = function() {
    paused = !paused;
    this.textContent = paused ? "RESUME MATCH" : "PAUSE MATCH";
  };

  document.getElementById("stop-match").onclick = function() {
    clearInterval(matchTimer);
    message.innerHTML = "<h3>MATCH ENDED</h3><p>Return to the game modes to play again.</p>";
  };
}

// LIVE MODE
function openLiveMode() {
  currentMode = "live";

  message.innerHTML = `
    <h3>🔴 LIVE MODE</h3>
    <p>Enter the live match simulation.</p>
    <p>This version runs locally. Online multiplayer will be developed separately.</p>
    <button id="start-live">START MATCH</button>
  `;

  document.getElementById("start-live").onclick = startMatch;
}

// EXHIBITION MODE
function openExhibition() {
  currentMode = "exhibition";

  const options = teams.map(team =>
    `<option value="${team}">${team}</option>`
  ).join("");

  message.innerHTML = `
    <h3>EXHIBITION MATCH</h3>
    <p>Choose your two teams.</p>

    <label>HOME TEAM</label>
    <select id="home-team">${options}</select>

    <label>AWAY TEAM</label>
    <select id="away-team">${options}</select>

    <button id="start-exhibition">START FRIENDLY MATCH</button>
  `;

  document.getElementById("start-exhibition").onclick = function() {
    const home = document.getElementById("home-team").value;
    const away = document.getElementById("away-team").value;

    if (home === away) {
      alert("Choose two different teams.");
      return;
    }

    message.innerHTML = `
      <h3>${home} VS ${away}</h3>
      <p>EXHIBITION MATCH READY</p>
      <button id="kickoff-exhibition">KICK OFF</button>
    `;

    document.getElementById("kickoff-exhibition").onclick = startMatch;
  };
}

// CAREER MODE
function openCareer() {
  currentMode = "career";

  message.innerHTML = `
    <h3>🏆 CAREER MODE</h3>
    <h2>MICHAEL FC</h2>
    <p>Build your club and become champions.</p>
    <p>Matches played: ${careerMatches}</p>
    <p>Wins: ${careerWins}</p>
    <p>Season: 1</p>
    <button id="start-career">PLAY CAREER MATCH</button>
  `;

  document.getElementById("start-career").onclick = function() {
    careerMatches++;
    localStorage.setItem("mfMatches", careerMatches);

    message.innerHTML = `
      <h3>CAREER MATCH</h3>
      <p>MICHAEL FC vs RIVAL FC</p>
      <p>Match ready!</p>
      <button id="career-kickoff">KICK OFF</button>
    `;

    document.getElementById("career-kickoff").onclick = function() {
      startMatch();
      message.innerHTML += `
        <p>Career match started. Your career dashboard is saved on this device.</p>
      `;
    };
  };
}

// GAME MODE BUTTONS
document.querySelectorAll(".mode-card").forEach(button => {
  button.addEventListener("click", () => {
    const mode = button.dataset.mode;

    if (mode === "live") openLiveMode();
    if (mode === "exhibition") openExhibition();
    if (mode === "career") openCareer();
  });
});

// CLUB MENU
document.getElementById("squad-button").onclick = () => {
  message.innerHTML = "<h3>MY SQUAD</h3><p>Squad management is coming in the next development stage.</p>";
};

document.getElementById("competition-button").onclick = () => {
  message.innerHTML = "<h3>COMPETITIONS</h3><p>League and cup competitions are coming soon.</p>";
};

document.getElementById("transfer-button").onclick = () => {
  message.innerHTML = "<h3>TRANSFER MARKET</h3><p>Player transfers are coming in the next development stage.</p>";
};

document.getElementById("settings-button").onclick = () => {
  message.innerHTML = "<h3>SETTINGS</h3><p>Game settings will be added soon.</p>";
};

// START STADIUM
createStadium();
