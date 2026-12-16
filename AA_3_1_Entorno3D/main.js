
import * as THREE from 'three';

// =====================================
// CONFIGURACIÓN DEL ESCENARIO
// =====================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x182638);

// Cámara
const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

camera.position.z = 7;

// Renderizador
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

document.body.appendChild(renderer.domElement);


// =====================================
// 1. CREACIÓN DEL SEMÁFORO
// =====================================

// Caja del semáforo
const cajaGeometry = new THREE.BoxGeometry(1.3, 4, 0.8);

const cajaMaterial = new THREE.MeshBasicMaterial({
    color: 0x28543c
});

const cajaSemaforo = new THREE.Mesh(
    cajaGeometry,
    cajaMaterial
);

cajaSemaforo.position.x = -2.3;
scene.add(cajaSemaforo);


// Geometría de las luces
const esferaGeometry = new THREE.SphereGeometry(0.4, 32, 32);


// LUZ ROJA
const materialRojo = new THREE.MeshBasicMaterial({
    color: 0xff1010
});

const esferaRoja = new THREE.Mesh(
    esferaGeometry,
    materialRojo
);

esferaRoja.position.set(-2.3, 1.2, 0.5);
scene.add(esferaRoja);


// LUZ AMARILLA
const materialAmarillo = new THREE.MeshBasicMaterial({
    color: 0xffd500
});

const esferaAmarilla = new THREE.Mesh(
    esferaGeometry,
    materialAmarillo
);

esferaAmarilla.position.set(-2.3, 0, 0.5);
scene.add(esferaAmarilla);


// LUZ VERDE
const materialVerde = new THREE.MeshBasicMaterial({
    color: 0x00ff35
});

const esferaVerde = new THREE.Mesh(
    esferaGeometry,
    materialVerde
);

esferaVerde.position.set(-2.3, -1.2, 0.5);
scene.add(esferaVerde);


// =====================================
// 2. CREACIÓN DEL CUBO ANIMADO
// =====================================

// Geometría del cubo
const cuboGeometry = new THREE.BoxGeometry(1.3, 1.3, 1.3);

// Material sólido
const cuboMaterial = new THREE.MeshBasicMaterial({
    color: 0xb52bdb
});

const cubo = new THREE.Mesh(
    cuboGeometry,
    cuboMaterial
);

cubo.position.set(2, 0, 0);
scene.add(cubo);


// Aristas blancas para mostrar los vértices
const aristasGeometry = new THREE.EdgesGeometry(cuboGeometry);

const aristasMaterial = new THREE.LineBasicMaterial({
    color: 0xffffff
});

const aristas = new THREE.LineSegments(
    aristasGeometry,
    aristasMaterial
);

cubo.add(aristas);


// =====================================
// 3. ANIMACIÓN SUAVE
// =====================================

function animate() {

    requestAnimationFrame(animate);

    // Tiempo de animación
    const tiempo = performance.now() * 0.002;

    // Pulsación del cubo
    const escala = 1 + Math.sin(tiempo) * 0.10;

    cubo.scale.set(escala, escala, escala);

    // Rotación lenta y fluida
    cubo.rotation.x = Math.sin(tiempo * 0.3) * 0.15;
    cubo.rotation.y += 0.003;

    // Renderizar escena
    renderer.render(scene, camera);
}

// Iniciar animación
animate();


// =====================================
// 4. AJUSTAR EL TAMAÑO DE LA VENTANA
// =====================================

window.addEventListener('resize', () => {

    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);

});

