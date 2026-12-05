// Общая логика работы с Three.js для галереи и страницы деталей.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();

export function createRenderer(canvas, alpha = false) {
    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha,
        preserveDrawingBuffer: true
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0xeef2f8, alpha ? 0 : 1);
    return renderer;
}

export function resizeRenderer(renderer, camera, canvas) {
    const width = canvas.clientWidth || 320;
    const height = canvas.clientHeight || 200;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
}

export function createCamera() {
    const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 200);
    camera.position.set(2.6, 2.0, 3.6);
    return camera;
}

export function addLights(scene, shadows = false) {
    const ambient = new THREE.HemisphereLight(0xffffff, 0xb8c4d6, 2.2);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(4, 6, 5);
    keyLight.castShadow = shadows;
    if (shadows) {
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 0.5;
        keyLight.shadow.camera.far = 24;
        keyLight.shadow.camera.left = -3.5;
        keyLight.shadow.camera.right = 3.5;
        keyLight.shadow.camera.top = 3.5;
        keyLight.shadow.camera.bottom = -3.5;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.9);
    fillLight.position.set(-5, 3, -4);
    scene.add(fillLight);
}

// Загружает GLB и ставит модель на «виртуальный пол»: низ модели в y = 0.
export function prepareModel(model, targetSize = 1.5) {
    model.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const maxSide = Math.max(size.x, size.y, size.z) || 1;
    model.scale.setScalar(targetSize / maxSide);

    model.updateMatrixWorld(true);
    const normalizedBox = new THREE.Box3().setFromObject(model);
    const center = normalizedBox.getCenter(new THREE.Vector3());

    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= normalizedBox.min.y;

    return model;
}

export async function loadModels(urls) {
    return Promise.all(urls.map(url => gltfLoader.loadAsync(url)));
}

// Собирает одну или несколько моделей в группу. Парные модели стоят рядом.
export async function buildModelGroup(urls) {
    const loaded = await loadModels(urls);
    const group = new THREE.Group();

    loaded.forEach((gltf, index) => {
        const model = prepareModel(gltf.scene);
        if (loaded.length > 1) {
            model.position.x += (index - (loaded.length - 1) / 2) * 1.8;
        }
        group.add(model);
    });

    group.updateMatrixWorld(true);
    return group;
}

// Наводит камеру на центр габарита модели с запасом по размеру.
export function frameCamera(camera, object) {
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxSide = Math.max(size.x, size.y, size.z) || 1;
    const distance = maxSide * 2.2;

    camera.position.set(center.x + distance * 0.7, center.y + size.y * 0.5, center.z + distance);
    camera.lookAt(center);
    return center;
}
