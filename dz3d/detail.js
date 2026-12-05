// Визовый центр РФ — страница направления с интерактивным 3D-обзором страны.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { visaServices, findServiceById } from './visaData.js';
import { getAverageVisaPrice } from './visaTasks.js';
import { getModel } from './idb.js';
import {
    createRenderer,
    createCamera,
    addLights,
    resizeRenderer,
    buildModelGroup,
    frameCamera
} from './modelViewer.js';

const root = document.getElementById('root');

const categoryLabels = {
    tourist: { label: 'Туристическая', color: 'success' },
    business: { label: 'Деловая', color: 'warning' },
    student: { label: 'Студенческая', color: 'info' },
    work: { label: 'Рабочая', color: 'primary' },
    transit: { label: 'Транзитная', color: 'secondary' },
    user: { label: 'Свой обзор', color: 'dark' }
};

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function categoryOf(item) {
    return categoryLabels[item.category] || { label: item.category || 'Направление', color: 'secondary' };
}

async function getServiceFromQuery() {
    const params = new URLSearchParams(window.location.search);
    const userId = params.get('user');

    if (userId) {
        const model = await getModel(userId);
        if (!model) return null;
        return {
            id: `user-${model.id}`,
            title: model.name.replace(/\.glb$/i, ''),
            country: 'Свой обзор',
            city: '',
            landmark: 'Ваш 3D-обзор',
            category: 'user',
            text: '3D-обзор, загруженный вами и сохранённый в этом браузере.',
            price: null,
            term: null,
            image: 'images/placeholder.svg',
            models: [URL.createObjectURL(model.blob)]
        };
    }

    return findServiceById(params.get('id')) || null;
}

function layout() {
    root.innerHTML = `
        <nav class="navbar">
            <div class="container-fluid d-flex justify-content-between align-items-center flex-wrap gap-2">
                <a class="navbar-brand mb-0 h1" href="index.html">🌍 Визовый центр РФ</a>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span class="badge text-bg-primary fs-6">Направлений: ${visaServices.length}</span>
                    <a class="btn btn-sm" href="index.html">← Все направления</a>
                </div>
            </div>
        </nav>

        <div class="container detail-container pb-4">
            <article class="card detail-card">
                <div class="row g-0">
                    <div class="col-lg-4 detail-media">
                        <img id="detail-flag" alt="Флаг страны">
                        <span class="detail-media-note">3D-обзор страны</span>
                    </div>
                    <div class="col-lg-8">
                        <div class="card-body detail-body">
                            <div class="detail-topline">
                                <span class="badge text-bg-secondary" id="service-category"></span>
                                <span class="detail-country" id="service-country"></span>
                            </div>
                            <h1 class="detail-title" id="service-title"></h1>
                            <p class="detail-text" id="service-text"></p>

                            <div class="detail-facts">
                                <div class="detail-fact">
                                    <span>Стоимость</span>
                                    <strong id="service-price"></strong>
                                </div>
                                <div class="detail-fact">
                                    <span>Срок оформления</span>
                                    <strong id="service-term"></strong>
                                </div>
                                <div class="detail-fact">
                                    <span>Средняя по каталогу</span>
                                    <strong id="service-average"></strong>
                                </div>
                            </div>

                            <div class="detail-actions">
                                <a id="apply-button" class="btn btn-primary" href="index.html">Создать заявку</a>
                                <a class="btn btn-sm" href="index.html">Выбрать другое направление</a>
                            </div>
                        </div>
                    </div>
                </div>
            </article>

            <section class="card viewer-card">
                <div class="viewer-head">
                    <div>
                        <span class="section-kicker">Интерактивная модель</span>
                        <h2 id="model-title">3D-обзор страны</h2>
                    </div>
                    <span class="viewer-location" id="model-location"></span>
                </div>

                <div class="viewer-stage" id="viewer-stage">
                    <canvas id="model-canvas"></canvas>
                    <div class="viewer-loading" id="viewer-loading">
                        <span class="viewer-spinner"></span>
                        Загружаем 3D-модель…
                    </div>
                </div>

                <div class="viewer-toolbar">
                    <div class="tool-group">
                        <span>Масштаб</span>
                        <button id="zoom-in" class="btn btn-sm" aria-label="Приблизить">+</button>
                        <button id="zoom-out" class="btn btn-sm" aria-label="Отдалить">−</button>
                    </div>
                    <div class="tool-group">
                        <span>Ракурс</span>
                        <button id="view-front" class="btn btn-sm">Спереди</button>
                        <button id="view-back" class="btn btn-sm">Сзади</button>
                        <button id="view-left" class="btn btn-sm">Слева</button>
                        <button id="view-right" class="btn btn-sm">Справа</button>
                    </div>
                    <span class="viewer-hint">Вращайте мышью · колесо — масштаб</span>
                </div>
            </section>

            <section class="similar-section">
                <div class="section-head">
                    <div>
                        <span class="section-kicker">Ещё варианты</span>
                        <h2>Другие направления</h2>
                    </div>
                    <a class="section-link" href="index.html">Смотреть все</a>
                </div>
                <div id="similar-grid" class="similar-grid"></div>
            </section>
        </div>
    `;
}

function renderInfo(service) {
    document.title = `${service.title} — Визовый центр РФ`;
    document.getElementById('service-title').textContent = service.title;
    document.getElementById('service-text').textContent = service.text;

    const category = categoryOf(service);
    const categoryBadge = document.getElementById('service-category');
    categoryBadge.textContent = category.label;
    categoryBadge.className = `badge text-bg-${category.color}`;

    document.getElementById('service-country').textContent = [service.country, service.city]
        .filter(Boolean)
        .join(' · ');

    document.getElementById('service-price').textContent = service.price
        ? `${service.price.toLocaleString('ru-RU')} ₽`
        : 'Индивидуально';
    document.getElementById('service-term').textContent = service.term
        ? `${service.term} рабочих дней`
        : 'По запросу';
    document.getElementById('service-average').textContent =
        `${Math.round(getAverageVisaPrice(visaServices)).toLocaleString('ru-RU')} ₽`;

    document.getElementById('model-title').textContent = service.landmark
        ? `3D-обзор: ${service.landmark}`
        : '3D-обзор страны';
    document.getElementById('model-location').textContent = [service.country, service.city]
        .filter(Boolean)
        .join(' · ');

    const applyButton = document.getElementById('apply-button');
    if (service.category === 'user') {
        applyButton.hidden = true;
    } else {
        applyButton.href = `index.html?create=${encodeURIComponent(service.id)}`;
    }

    const flag = document.getElementById('detail-flag');
    flag.src = service.image;
    flag.alt = service.country;
    flag.onerror = () => { flag.src = 'images/placeholder.svg'; };
}

function renderSimilar(service) {
    const similar = visaServices
        .filter(item => item.id !== service.id && (item.category === service.category || service.category === 'user'))
        .slice(0, 4);
    const items = similar.length > 0 ? similar : visaServices.slice(0, 4);

    document.getElementById('similar-grid').innerHTML = items.map(item => `
        <a class="similar-card" href="detail.html?id=${item.id}">
            <img src="${item.image}" alt="${escapeHtml(item.country)}"
                 onerror="this.onerror=null;this.src='images/placeholder.svg'">
            <span>
                <strong>${escapeHtml(item.country)}</strong>
                <small>${escapeHtml(item.landmark)}</small>
            </span>
        </a>
    `).join('');
}

function setupViewer(service) {
    const canvas = document.getElementById('model-canvas');
    const stage = document.getElementById('viewer-stage');
    const loading = document.getElementById('viewer-loading');

    const renderer = createRenderer(canvas, true);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = createCamera();
    addLights(scene, true);

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 24),
        new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(8, 16, 0xc9c9cc, 0xe2e2e5);
    grid.position.y = 0.001;
    grid.material.transparent = true;
    grid.material.opacity = 0.45;
    scene.add(grid);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 1.4;
    controls.maxDistance = 14;
    controls.minPolarAngle = 0.12;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.9;
    controls.addEventListener('start', () => { controls.autoRotate = false; });

    const resize = () => resizeRenderer(renderer, camera, canvas);
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);

    buildModelGroup(service.models)
        .then(modelGroup => {
            modelGroup.traverse(object => {
                if (object.isMesh) {
                    object.castShadow = true;
                    object.receiveShadow = true;
                }
            });
            scene.add(modelGroup);

            const center = frameCamera(camera, modelGroup);
            controls.target.copy(center);
            controls.maxDistance = Math.max(12, camera.position.distanceTo(center) * 2.4);
            controls.update();

            loading.classList.add('is-hidden');
        })
        .catch(error => {
            console.error('Не удалось загрузить 3D-обзор:', error);
            loading.textContent = 'Не удалось загрузить 3D-модель';
            loading.classList.add('is-error');
        });

    function animate() {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
    }
    animate();

    function zoom(factor) {
        controls.autoRotate = false;
        const direction = camera.position.clone().sub(controls.target);
        const distance = THREE.MathUtils.clamp(
            direction.length() * factor,
            controls.minDistance,
            controls.maxDistance
        );
        camera.position.copy(controls.target).add(direction.setLength(distance));
        controls.update();
    }

    function setView(view) {
        controls.autoRotate = false;
        const target = controls.target;
        const distance = camera.position.distanceTo(target) || 3;
        const height = target.y + Math.max(0.45, distance * 0.35);
        const offsets = {
            front: [0, 0, distance],
            back: [0, 0, -distance],
            left: [-distance, 0, 0],
            right: [distance, 0, 0]
        };
        const [dx, , dz] = offsets[view];
        camera.position.set(target.x + dx, height, target.z + dz);
        camera.lookAt(target);
        controls.update();
    }

    document.getElementById('zoom-in').addEventListener('click', () => zoom(0.8));
    document.getElementById('zoom-out').addEventListener('click', () => zoom(1.25));
    document.getElementById('view-front').addEventListener('click', () => setView('front'));
    document.getElementById('view-back').addEventListener('click', () => setView('back'));
    document.getElementById('view-left').addEventListener('click', () => setView('left'));
    document.getElementById('view-right').addEventListener('click', () => setView('right'));

    window.addEventListener('beforeunload', () => {
        resizeObserver.disconnect();
        renderer.dispose();
    });
}

async function init() {
    const service = await getServiceFromQuery();
    layout();

    if (!service) {
        document.getElementById('service-title').textContent = 'Направление не найдено';
        document.getElementById('service-text').textContent = 'Вернитесь в каталог и выберите другое направление.';
        document.getElementById('service-price').textContent = '—';
        document.getElementById('service-term').textContent = '—';
        document.getElementById('service-average').textContent = '—';
        document.getElementById('viewer-stage').remove();
        document.querySelector('.viewer-toolbar').remove();
        return;
    }

    renderInfo(service);
    renderSimilar(service);
    setupViewer(service);
}

init();
