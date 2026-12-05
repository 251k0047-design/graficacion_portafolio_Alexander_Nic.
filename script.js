
import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const canvas = document.querySelector("#scene");
const scene = new THREE.Scene();

scene.background = new THREE.Color(0x071526);
scene.fog = new THREE.Fog(0x071526, 24, 78);

const camera = new THREE.PerspectiveCamera(
  70, innerWidth / innerHeight, 0.1, 150
);

camera.position.set(0, 1.7, 12);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const controls = new PointerLockControls(camera, renderer.domElement);
const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

const interactives = [];
const animated = [];

const stations = [
  {
    name: "Estación 1 · Robótica",
    position: new THREE.Vector3(-12, 1.7, 7),
    look: new THREE.Vector3(-12, 1.5, 0)
  },
  {
    name: "Estación 2 · IoT y agricultura inteligente",
    position: new THREE.Vector3(0, 1.7, 7),
    look: new THREE.Vector3(0, 1.5, 0)
  },
  {
    name: "Estación 3 · Sistemas embebidos",
    position: new THREE.Vector3(12, 1.7, 7),
    look: new THREE.Vector3(12, 1.5, 0)
  }
];

// ILUMINACIÓN

scene.add(
  new THREE.HemisphereLight(0xb8e8ff, 0x253044, 1.25)
);

const ambient = new THREE.AmbientLight(0xffffff, 0.32);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xffe6c2, 2.2);

sun.position.set(-10, 18, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);

sun.shadow.camera.left = -30;
sun.shadow.camera.right = 30;
sun.shadow.camera.top = 25;
sun.shadow.camera.bottom = -25;

scene.add(sun);

// TEXTURAS

function makeCanvasTexture(base, detail, grid = false) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;

  const ctx = c.getContext("2d");

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.045})`;

    ctx.fillRect(
      Math.random() * 256,
      Math.random() * 256,
      2 + Math.random() * 18,
      1 + Math.random() * 2
    );
  }

  if (grid) {
    ctx.strokeStyle = "rgba(90,210,225,.18)";
    ctx.lineWidth = 1;

    for (let i = 0; i <= 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);

  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;

  return tex;
}

// MATERIALES

const floorMat = new THREE.MeshStandardMaterial({
  map: makeCanvasTexture("#263849", "", true),
  roughness: 0.82
});

const wallMat = new THREE.MeshStandardMaterial({
  map: makeCanvasTexture("#172b40"),
  roughness: 0.9
});

const metal = new THREE.MeshStandardMaterial({
  color: 0x8fa7b8,
  metalness: 0.82,
  roughness: 0.28
});

const darkMetal = new THREE.MeshStandardMaterial({
  color: 0x172a3b,
  metalness: 0.72,
  roughness: 0.35
});

const cyanMat = new THREE.MeshStandardMaterial({
  color: 0x36d9e8,
  emissive: 0x087b91,
  emissiveIntensity: 1.4,
  metalness: 0.3,
  roughness: 0.25
});

const wood = new THREE.MeshStandardMaterial({
  map: makeCanvasTexture("#79563a"),
  roughness: 0.8
});

const glass = new THREE.MeshPhysicalMaterial({
  color: 0x65c9e7,
  transparent: true,
  opacity: 0.25,
  roughness: 0.08,
  metalness: 0.1
});

// FUNCIONES PARA CREAR OBJETOS

function box(w, h, d, material, x, y, z, parent = scene) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    material
  );

  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;

  parent.add(m);

  return m;
}

function cylinder(rt, rb, h, material, x, y, z, parent = scene, segments = 24) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(rt, rb, h, segments),
    material
  );

  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;

  parent.add(m);

  return m;
}

// LETREROS 3D

function label(text, x, y, z, color = "#7df3ff", scale = 1) {
  const c = document.createElement("canvas");

  c.width = 512;
  c.height = 128;

  const ctx = c.getContext("2d");

  ctx.fillStyle = "rgba(3,15,27,.88)";
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = "#42ddeb";
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 504, 120);

  ctx.font = "bold 34px Arial";
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 77);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8 * scale, 1.2 * scale),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      side: THREE.DoubleSide
    })
  );

  mesh.position.set(x, y, z);
  scene.add(mesh);

  return mesh;
}

// INFORMACIÓN INTERACTIVA

function addInfo(
  object,
  title,
  description,
  extra = "Haz clic en otros elementos para explorarlos."
) {
  object.userData = {
    title,
    description,
    extra
  };

  interactives.push(object);

  return object;
}

// ESCENARIO PRINCIPAL

box(42, 0.35, 24, floorMat, 0, -0.2, 0);

box(42, 8, 0.35, wallMat, 0, 3.8, -12);
box(0.35, 8, 24, wallMat, -21, 3.8, 0);
box(0.35, 8, 24, wallMat, 21, 3.8, 0);

box(42, 0.35, 24, darkMetal, 0, 7.8, 0);

for (let x = -18; x <= 18; x += 6) {
  box(0.12, 7.7, 0.12, metal, x, 3.7, -11.7);

  box(4.8, 0.08, 0.18, cyanMat, x, 7.2, -11.65);
}

// LUCES FOCALES

for (let x = -18; x <= 18; x += 6) {
  box(3.2, 0.08, 0.65, cyanMat, x, 7.25, 2);

  const spot = new THREE.SpotLight(
    0x8defff,
    55,
    18,
    Math.PI / 5,
    0.45,
    1.4
  );

  spot.position.set(x, 7, 2);
  spot.target.position.set(x, 0, 2);

  scene.add(spot, spot.target);
}

label(
  "TALLER DE IoT Y ROBÓTICA",
  0, 6.5, -11.7,
  "#9bf8ff",
  1.25
);

label("01 · ROBÓTICA", -12, 5.4, -11.65);
label("02 · IoT Y AGRICULTURA", 0, 5.4, -11.65);
label("03 · SISTEMAS EMBEBIDOS", 12, 5.4, -11.65);

// ESTACIÓN 1: ROBÓTICA

box(6, 0.35, 3, wood, -12, 0.9, -1);

for (const x of [-14.5, -9.5]) {
  for (const z of [-2, 0]) {
    box(0.18, 1.8, 0.18, darkMetal, x, 0, z);
  }
}

cylinder(0.8, 0.8, 0.35, darkMetal, -12, 1.25, -1);
cylinder(0.42, 0.42, 0.55, metal, -12, 1.65, -1);

const armPivot = new THREE.Group();

armPivot.position.set(-12, 1.9, -1);
scene.add(armPivot);

const arm1 = box(0.35, 2.1, 0.38, metal, 0, 1, 0, armPivot);
arm1.rotation.z = -0.35;

cylinder(0.35, 0.35, 0.5, cyanMat, 0, 2, 0, armPivot);

const fore = box(
  0.28, 1.6, 0.3,
  darkMetal,
  0.48, 2.65, 0,
  armPivot
);

fore.rotation.z = 0.55;

box(0.8, 0.18, 0.22, cyanMat, 1, 3.35, 0, armPivot);

animated.push({
  object: armPivot,
  type: "arm"
});

addInfo(
  armPivot,
  "Brazo robótico articulado",
  "Un brazo robótico utiliza motores y articulaciones controladas electrónicamente para mover herramientas o piezas. En la industria se emplea para ensamblaje, soldadura y manipulación de materiales.",
  "Este modelo simplificado anima sus articulaciones para representar el movimiento."
);

const controlBox = box(
  1.4, 1.5, 0.7,
  darkMetal,
  -15, 1.2, -1
);

const screen = box(
  1.05, 0.7, 0.08,
  cyanMat,
  -15, 1.55, -0.6
);

addInfo(
  screen,
  "Panel de control",
  "Un controlador recibe instrucciones y coordina los movimientos del brazo robótico. Puede trabajar con sensores, actuadores y programas."
);

// MODELO 3D EXTERNO

const loader = new GLTFLoader();

loader.load(
  "https://threejs.org/examples/models/gltf/RobotExpressive/RobotExpressive.glb",

  gltf => {
    const model = gltf.scene;

    model.scale.setScalar(0.85);
    model.position.set(-9, 1.1, 1.8);

    model.traverse(o => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });

    scene.add(model);

    animated.push({
      object: model,
      type: "model"
    });

    addInfo(
      model,
      "Robot 3D externo",
      "Este robot se carga desde un modelo GLB externo optimizado para demostraciones web. Representa la integración de modelos tridimensionales creados fuera del código."
    );
  },

  undefined,

  error => console.warn(
    "No se pudo cargar el modelo GLB externo. El resto del laboratorio seguirá funcionando.",
    error
  )
);

// ESTACIÓN 2: IoT Y AGRICULTURA

box(6, 0.3, 3, wood, 0, 0.85, -1);

for (const x of [-2.3, 2.3]) {
  for (const z of [-2, 0]) {
    box(0.15, 1.7, 0.15, darkMetal, x, 0, z);
  }
}

const greenhouse = new THREE.Group();
scene.add(greenhouse);

box(5, 0.12, 3, glass, 0, 2.6, -1, greenhouse);

for (const x of [-2.5, 2.5]) {
  box(0.12, 2.7, 0.12, metal, x, 1.3, -1, greenhouse);
}

for (const z of [-2.5, 0.5]) {
  box(5, 0.12, 0.12, metal, 0, 1.3, z, greenhouse);
}

const roofL = box(
  2.7, 0.12, 3,
  glass,
  -1.25, 3.1, -1,
  greenhouse
);

roofL.rotation.z = -0.35;

const roofR = box(
  2.7, 0.12, 3,
  glass,
  1.25, 3.1, -1,
  greenhouse
);

roofR.rotation.z = 0.35;

addInfo(
  greenhouse,
  "Invernadero inteligente",
  "Un sistema de agricultura inteligente puede medir humedad del suelo, temperatura y luz. Los sensores envían datos a un controlador que ayuda a decidir cuándo activar el riego.",
  "La automatización permite supervisar cultivos y usar el agua de manera más eficiente."
);

box(4.3, 0.25, 2.2, wood, 0, 1.1, -1, greenhouse);

for (let i = 0; i < 5; i++) {
  cylinder(
    0.06, 0.09, 0.9,
    new THREE.MeshStandardMaterial({ color: 0x4eaa65 }),
    -1.7 + i * 0.85,
    1.7,
    -1,
    greenhouse
  );

  const leaf = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0x45c879,
      roughness: 0.8
    })
  );

  leaf.position.set(-1.9 + i * 0.85, 2.15, -1);
  leaf.scale.set(1, 0.5, 1);

  greenhouse.add(leaf);
}

// SENSOR DE HUMEDAD

const sensor = cylinder(
  0.13, 0.13, 1.4,
  cyanMat,
  2.8, 1.6, -1
);

cylinder(
  0.3, 0.3, 0.18,
  metal,
  2.8, 2.35, -1
);

addInfo(
  sensor,
  "Sensor de humedad",
  "El sensor de humedad del suelo mide cuánta agua contiene la tierra. El microcontrolador puede usar la lectura para activar o detener una bomba de riego."
);

// SISTEMA DE RIEGO

const pipe = cylinder(
  0.09, 0.09, 4,
  cyanMat,
  0, 1.1, 1.2
);

pipe.rotation.z = Math.PI / 2;

const waterDrop = new THREE.Mesh(
  new THREE.SphereGeometry(0.16, 16, 12),
  new THREE.MeshStandardMaterial({
    color: 0x42cfff,
    emissive: 0x075b9b
  })
);

waterDrop.position.set(-1.7, 1.35, 1.2);

scene.add(waterDrop);

animated.push({
  object: waterDrop,
  type: "drop"
});

addInfo(
  pipe,
  "Sistema de riego automatizado",
  "Una bomba y tuberías distribuyen agua cuando el sistema detecta que la humedad está por debajo del nivel programado."
);

// ESTACIÓN AGROCLIMÁTICA

cylinder(0.08, 0.08, 3, metal, 4, 1.5, -2);

const windmill = new THREE.Group();

windmill.position.set(4, 3, -2);
scene.add(windmill);

cylinder(0.16, 0.16, 0.35, cyanMat, 0, 0, 0, windmill);

for (let i = 0; i < 3; i++) {
  const blade = box(
    0.12, 1.2, 0.08,
    metal,
    0, 0.72, 0,
    windmill
  );

  blade.rotation.z = i * Math.PI * 2 / 3;
}

animated.push({
  object: windmill,
  type: "spin"
});

addInfo(
  windmill,
  "Estación agroclimática",
  "Una estación agroclimática registra variables ambientales como temperatura, humedad, lluvia y velocidad del viento. Estos datos apoyan la toma de decisiones agrícolas."
);

// ESTACIÓN 3: SISTEMAS EMBEBIDOS

box(6, 0.35, 3, wood, 12, 0.9, -1);

for (const x of [9.5, 14.5]) {
  for (const z of [-2, 0]) {
    box(0.18, 1.8, 0.18, darkMetal, x, 0, z);
  }
}

const board = box(
  2.2, 0.12, 1.3,
  new THREE.MeshStandardMaterial({
    color: 0x14734f,
    metalness: 0.25,
    roughness: 0.6
  }),
  11, 1.2, -1
);

for (let i = 0; i < 8; i++) {
  box(
    0.12, 0.18, 0.12,
    metal,
    10.2 + i * 0.23,
    1.34,
    -1
  );
}

const chip = box(
  0.65, 0.22, 0.65,
  darkMetal,
  11, 1.4, -1
);

addInfo(
  board,
  "Placa de desarrollo",
  "Una placa de desarrollo como Arduino o ESP32 permite conectar sensores y actuadores. Se programa para leer entradas, procesar datos y controlar salidas."
);

addInfo(
  chip,
  "Microcontrolador",
  "El microcontrolador es un circuito integrado programable que ejecuta instrucciones y controla dispositivos electrónicos. El ESP32 también puede incorporar conectividad Wi-Fi y Bluetooth."
);

// SERVIDOR ELECTRÓNICO

const server = new THREE.Group();

server.position.set(15, 0, -2);
scene.add(server);

box(
  1.5, 3.6, 1.5,
  darkMetal,
  0, 1.8, 0,
  server
);

for (let i = 0; i < 4; i++) {
  box(
    1.25, 0.55, 0.08,
    metal,
    0, 0.5 + i * 0.85, 0.8,
    server
  );

  const led = cylinder(
    0.045, 0.045, 0.04,
    cyanMat,
    -0.48, 0.5 + i * 0.85, 0.86,
    server
  );

  led.rotation.x = Math.PI / 2;
}

addInfo(
  server,
  "Gabinete de sistemas embebidos",
  "Los gabinetes protegen equipos electrónicos y facilitan la organización de controladores, fuentes de alimentación y conexiones."
);

// COMPONENTE FLOTANTE

const floatingChip = box(
  0.65, 0.18, 0.65,
  cyanMat,
  13, 3.5, -1
);

animated.push({
  object: floatingChip,
  type: "float"
});

addInfo(
  floatingChip,
  "Componente electrónico interactivo",
  "Los componentes electrónicos se conectan en circuitos para construir prototipos. La animación representa un elemento destacado dentro del taller."
);

// FICHA TÉCNICA INSTITUCIONAL

const plaque = box(
  5.5, 2.5, 0.18,
  darkMetal,
  0, 2.5, 10.8
);

box(
  5.1, 2.1, 0.04,
  cyanMat,
  0, 2.5, 10.68
);

addInfo(
  plaque,
  "Ficha técnica institucional",
  "Completa los datos del alumno, asignatura, semestre, grupo, carrera y docente en la placa HTML que aparece en la esquina inferior derecha. Sustituye los recuadros por los logotipos oficiales.",
  "También puedes reemplazar el texto de esta placa 3D por el nombre de tu institución."
);

// SEÑALIZACIÓN

for (const x of [-12, 0, 12]) {
  box(7, 0.04, 0.25, cyanMat, x, 0.02, 8.5);

  box(0.22, 4, 0.22, metal, x - 3.3, 2, -10.8);
  box(0.22, 4, 0.22, metal, x + 3.3, 2, -10.8);
}

// CONTROLES DE MOVIMIENTO

const keys = {};

addEventListener("keydown", e => {
  keys[e.code] = true;
});

addEventListener("keyup", e => {
  keys[e.code] = false;
});

document.querySelector("#enterBtn").addEventListener("click", () => {
  document.querySelector("#welcome").classList.remove("visible");
  controls.lock();
});

controls.addEventListener("lock", () => {
  document.querySelector("#modeLabel").textContent =
    "Modo libre · WASD para moverte · Clic en objetos para información";
});

controls.addEventListener("unlock", () => {
  document.querySelector("#modeLabel").textContent =
    "Cursor liberado · Haz clic en el escenario para continuar";
});

// RECORRIDO GUIADO

let tourActive = false;
let tourIndex = 0;
let tourProgress = 0;

function startTour() {
  document.querySelector("#welcome").classList.remove("visible");

  if (controls.isLocked) {
    controls.unlock();
  }

  tourActive = true;
  tourIndex = 0;
  tourProgress = 0;

  camera.position.copy(stations[0].position);

  document.querySelector("#modeLabel").textContent =
    "Recorrido guiado · " + stations[0].name;

  setTourLook(0);
}

// Movimiento automático al hacer clic
let destinoMovimiento = null;
const velocidadClick = 5;

const planoSuelo = new THREE.Plane(
    new THREE.Vector3(0, 1, 0),
    0
);

const rayoMovimiento = new THREE.Raycaster();
const posicionMouse = new THREE.Vector2();

function setTourLook(index) {
  const s = stations[index];

  camera.position.copy(s.position);
  camera.lookAt(s.look);
}

document.querySelector("#tourBtn").addEventListener("click", startTour);

document.querySelector("#welcomeTourBtn").addEventListener("click", startTour);

// BOTONES DE ESTACIONES

document.querySelectorAll(".station-button").forEach(btn => {
  btn.addEventListener("click", () => {
    const i = Number(btn.dataset.station);

    tourActive = false;

    if (controls.isLocked) {
      controls.unlock();
    }

    camera.position.copy(stations[i].position);
    camera.lookAt(stations[i].look);

    document.querySelector("#modeLabel").textContent =
      "Visitando · " + stations[i].name;
  });
});

// VENTANAS DE INFORMACIÓN

function showInfo(data) {
  document.querySelector("#infoTitle").textContent = data.title;
  document.querySelector("#infoText").textContent = data.description;
  document.querySelector("#infoExtra").textContent = data.extra || "";

  document.querySelector("#infoPanel").classList.add("visible");
}

document.querySelector("#closeInfo").addEventListener("click", () => {
  document.querySelector("#infoPanel").classList.remove("visible");
});

document.querySelector("#helpBtn").addEventListener("click", () => {
  document.querySelector("#helpPanel").classList.add("visible");
});

document.querySelector("#closeHelp").addEventListener("click", () => {
  document.querySelector("#helpPanel").classList.remove("visible");
});

// INTERACCIÓN MEDIANTE CLIC

canvas.addEventListener("click", event => {
  if (document.querySelector(".modal.visible")) return;

  const rect = canvas.getBoundingClientRect();

  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  const hits = raycaster.intersectObjects(interactives, true);

  if (hits.length) {
    let obj = hits[0].object;

    while (obj && !obj.userData.title) {
      obj = obj.parent;
    }

    if (obj?.userData.title) {
      showInfo(obj.userData);
    }
  } else if (!controls.isLocked && !tourActive) {
    controls.lock();
  }
});

// ANIMACIÓN PRINCIPAL

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);

  // Movimiento libre
  if (controls.isLocked) {
    const speed = 5 * dt;

    const direction = new THREE.Vector3();

    if (keys.KeyW) direction.z -= 1;
    if (keys.KeyS) direction.z += 1;
    if (keys.KeyA) direction.x -= 1;
    if (keys.KeyD) direction.x += 1;

    direction.normalize();

    controls.moveForward(-direction.z * speed);
    controls.moveRight(direction.x * speed);

    camera.position.y = 1.7;

    camera.position.x = THREE.MathUtils.clamp(
      camera.position.x, -19.5, 19.5
    );

    camera.position.z = THREE.MathUtils.clamp(
      camera.position.z, -10.5, 10.5
    );
  }

  const t = clock.elapsedTime;

  // Animaciones matemáticas
  for (const item of animated) {
    if (item.type === "arm") {
      item.object.rotation.y = Math.sin(t * 0.7) * 0.45;
    }

    if (item.type === "spin") {
      item.object.rotation.z = t * 1.8;
    }

    if (item.type === "float") {
      item.object.position.y =
        3.5 + Math.sin(t * 1.7) * 0.28;
    }

    if (item.type === "drop") {
      item.object.position.x =
        -1.7 + ((t * 0.65) % 3.4);
    }

    if (item.type === "model") {
      item.object.rotation.y = Math.sin(t * 0.5) * 0.2;
    }
  }

  // Cámara del recorrido guiado
  if (tourActive) {
    const target = stations[tourIndex];

    tourProgress += dt / 4.5;

    camera.position.lerp(
      target.position,
      Math.min(dt * 1.1, 1)
    );

    const targetQuat = new THREE.Quaternion();

    const lookMatrix = new THREE.Matrix4().lookAt(
      camera.position,
      target.look,
      camera.up
    );

    targetQuat.setFromRotationMatrix(lookMatrix);

    camera.quaternion.slerp(
      targetQuat,
      Math.min(dt * 1.2, 1)
    );

    if (tourProgress >= 1) {
      tourIndex++;

      if (tourIndex >= stations.length) {
        tourActive = false;

        document.querySelector("#modeLabel").textContent =
          "Recorrido guiado finalizado · Selecciona una estación para volver a visitarla";
      } else {
        tourProgress = 0;

        document.querySelector("#modeLabel").textContent =
          "Recorrido guiado · " + stations[tourIndex].name;
      }
    }
  }

  renderer.render(scene, camera);
}

animate();

// AJUSTE DE PANTALLA

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth, innerHeight);
});
