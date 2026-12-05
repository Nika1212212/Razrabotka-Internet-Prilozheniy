// Визовый центр РФ — каталог направлений, заявки и 3D-обзоры стран.
import * as THREE from 'three';
import { visaServices, clients, visaRequests } from './visaData.js';
import {
    countRepeatedPassports,
    getAverageVisaPrice,
    getGiftClients,
    getUnselectedServices,
    isPalindrom,
    isPalindromByPointers,
    processVisaQueue
} from './visaTasks.js';
import {
    getRequest,
    getAllRequests,
    saveRequest,
    deleteRequest,
    saveModel,
    deleteModel
} from './idb.js';
import {
    createRenderer,
    createCamera,
    addLights,
    resizeRenderer,
    buildModelGroup,
    frameCamera
} from './modelViewer.js';

const root = document.getElementById('root');

let selectedCountry = 'all';
let searchQuery = '';
let allItems = [];
let previewJobs = [];
let previewObserver = null;
let activeRenderers = [];
let galleryGeneration = 0;
let activeRequestId = null;
let requestModal = null;

const categoryLabels = {
    tourist: { label: 'Туристическая', color: 'success' },
    business: { label: 'Деловая', color: 'warning' },
    student: { label: 'Студенческая', color: 'info' },
    work: { label: 'Рабочая', color: 'primary' },
    transit: { label: 'Транзитная', color: 'secondary' },
    user: { label: 'Свой обзор', color: 'dark' }
};

const visaTypes = ['tourist', 'business', 'student', 'work', 'transit'];

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function categoryOf(item) {
    return categoryLabels[item.category] || { label: item.category, color: 'secondary' };
}

function formatPassport(value) {
    const digits = String(value).replace(/\D/g, '');
    return `${digits.slice(0, 4)} ${digits.slice(4)}`.trim();
}

function formatDate(value) {
    return new Date(value).toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
}

function findService(id) {
    return visaServices.find(service => service.id === id);
}

function findServiceByDirection(value) {
    const query = String(value ?? '').trim().toLowerCase();
    if (!query) return null;

    return visaServices.find(service => {
        const title = service.title.toLowerCase();
        const country = service.country.toLowerCase();
        return service.id.toLowerCase() === query
            || title === query
            || `${country} — ${title}` === query
            || `${country} - ${title}` === query
            || `${country} ${title}` === query;
    }) || null;
}

function findClient(id) {
    return clients.find(client => client.id === Number(id));
}

function headerHTML() {
    return `
        <nav class="navbar">
            <div class="container-fluid d-flex justify-content-between align-items-center flex-wrap gap-2">
                <a class="navbar-brand mb-0 h1" href="index.html">🌍 Визовый центр РФ</a>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span id="total-badge" class="badge text-bg-primary fs-6">Направлений: ${visaServices.length}</span>
                    <button id="create-request" type="button" class="btn upload-button">＋ Создать заявку</button>
                </div>
            </div>
        </nav>
    `;
}

function heroHTML() {
    const averagePrice = Math.round(getAverageVisaPrice(visaServices));
    const processed = processVisaQueue(visaRequests).length;
    const giftClients = getGiftClients(clients).length;

    return `
        <section class="hero-panel">
            <div class="hero-copy">
                <span class="hero-kicker">Оформление виз онлайн</span>
                <h1>Визы в любимые страны —<br>без очередей и лишних хлопот</h1>
                <p>Выберите направление, рассмотрите главную достопримечательность в 3D и подготовьте документы вместе с нами.</p>
            </div>
            <div class="hero-stats">
                <div class="hero-stat">
                    <span>Направлений</span>
                    <strong>${visaServices.length}</strong>
                </div>
                <div class="hero-stat">
                    <span>Средняя стоимость</span>
                    <strong>${averagePrice.toLocaleString('ru-RU')} ₽</strong>
                </div>
                <div class="hero-stat">
                    <span>Обработано заявок</span>
                    <strong>${processed}</strong>
                </div>
                <div class="hero-stat">
                    <span>Персональных предложений</span>
                    <strong>${giftClients}</strong>
                </div>
            </div>
        </section>
    `;
}

function controlsHTML() {
    const countries = [...new Set(visaServices.map(service => service.country))];
    return `
        <div class="panel-row filter-row">
            <div class="filter-field">
                <label class="form-label mb-0" for="country-select">Страна</label>
                <select id="country-select" class="form-select">
                    <option value="all">Все направления</option>
                    ${countries.map(country => `<option value="${country}">${escapeHtml(country)}</option>`).join('')}
                </select>
            </div>
            <div class="filter-field filter-field-wide">
                <label class="form-label mb-0" for="search-input">Поиск по названию</label>
                <input id="search-input" class="filter-input" placeholder="Например, Франция или туристическая">
            </div>
        </div>
    `;
}

function galleryHTML() {
    return `
        <section class="gallery-section" id="gallery-section">
            <div class="section-head">
                <div>
                    <span class="section-kicker">Каталог</span>
                    <h2>Направления</h2>
                </div>
                <p class="section-note">Нажмите на карточку, чтобы рассмотреть страну в 3D</p>
            </div>
            <div id="gallery-page" class="visa-grid"></div>
            <p id="gallery-status" class="gallery-status" hidden></p>
        </section>
    `;
}

function requestsHTML() {
    return `
        <section class="requests-section" id="requests-section">
            <div class="section-head">
                <div>
                    <span class="section-kicker">Личный кабинет</span>
                    <h2>Мои заявки <span class="section-count" id="requests-count">0</span></h2>
                </div>
                <p class="section-note">Создайте заявку, а затем прикрепите к ней 3D-модель</p>
            </div>
            <div id="requests-list" class="requests-grid"></div>
            <p id="requests-empty" class="empty-state requests-empty">
                Заявок пока нет. Нажмите «＋ Создать заявку», выберите направление и клиента.
            </p>
        </section>
    `;
}

function requestModalHTML() {
    return `
        <div class="modal fade request-modal" id="request-modal" tabindex="-1"
             aria-labelledby="request-modal-title" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <form id="request-form">
                        <div class="modal-header">
                            <div>
                                <span class="section-kicker">Новая заявка</span>
                                <h2 class="modal-title" id="request-modal-title">Создание заявки</h2>
                            </div>
                            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Закрыть"></button>
                        </div>
                        <div class="modal-body request-form-fields">
                            <label class="form-label mb-0" for="request-service">Направление</label>
                            <input id="request-service" class="form-control" list="request-service-options"
                                   placeholder="Введите направление сами или выберите из списка" required>
                            <datalist id="request-service-options">
                                ${visaServices.map(service => `
                                    <option value="${escapeHtml(service.country)} — ${escapeHtml(service.title)}"></option>
                                `).join('')}
                            </datalist>

                            <label class="form-label mb-0" for="request-visa-type">Тип визы</label>
                            <select id="request-visa-type" class="form-select" required>
                                ${visaTypes.map(type => `
                                    <option value="${type}">${escapeHtml(categoryLabels[type].label)}</option>
                                `).join('')}
                            </select>

                            <label class="form-label mb-0" for="request-client">Клиент</label>
                            <select id="request-client" class="form-select" required>
                                ${clients.map(client => `
                                    <option value="${client.id}">${escapeHtml(client.clientName)} · ${formatPassport(client.passportNumber)}</option>
                                `).join('')}
                            </select>

                            <label class="form-label mb-0" for="request-comment">Комментарий</label>
                            <textarea id="request-comment" class="form-control" rows="3"
                                      placeholder="Например, планируемая дата поездки"></textarea>

                            <p class="request-form-note">
                                3D-модель можно будет добавить к заявке сразу после её создания.
                            </p>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn request-cancel" data-bs-dismiss="modal">Отмена</button>
                            <button type="submit" class="btn request-submit">Создать заявку</button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
        <input type="file" id="request-model-file" accept=".glb,model/gltf-binary" hidden>
    `;
}

function helperHTML() {
    return `
        <section class="helper-card">
            <div class="helper-copy">
                <span class="section-kicker">Помощь с выбором</span>
                <h2>Проверьте документы</h2>
                <p>Выберите клиента — покажем статус проверки и направления, которые подойдут для следующей поездки.</p>
            </div>
            <div class="helper-form">
                <label class="form-label mb-0" for="client-select">Клиент</label>
                <div class="helper-controls">
                    <select id="client-select" class="form-select"></select>
                    <button id="check-client" class="btn btn-primary">Проверить</button>
                </div>
                <div id="client-result" class="client-result" hidden></div>
            </div>
        </section>
    `;
}

function cardHTML(item, index) {
    const cat = categoryOf(item);
    const price = item.price
        ? `<span class="card-price">${item.price.toLocaleString('ru-RU')} ₽</span>`
        : `<span class="card-price card-price-muted">Индивидуально</span>`;
    const term = item.term
        ? `<span class="card-term">${item.term} дней</span>`
        : `<span class="card-term">По запросу</span>`;

    return `
        <article class="card visa-card">
            <a class="card-media" href="${item.link}" aria-label="${escapeHtml(item.title)}">
                <canvas class="preview" data-preview-index="${index}"></canvas>
                <span class="media-badge">3D</span>
                <span class="media-country">
                    <img src="${item.image}" alt="${escapeHtml(item.country)}" onerror="this.onerror=null;this.src='images/placeholder.svg'">
                    ${escapeHtml(item.country)}
                </span>
            </a>
            <div class="card-body d-flex flex-column">
                <div class="card-topline">
                    <h3 class="card-title mb-0">${escapeHtml(item.title)}</h3>
                    <span class="badge text-bg-${cat.color}">${escapeHtml(cat.label)}</span>
                </div>
                <p class="card-text">${escapeHtml(item.text)}</p>
                <div class="card-meta">
                    ${price}
                    ${term}
                </div>
                <a class="btn btn-primary card-action" href="${item.link}">Смотреть 3D</a>
            </div>
        </article>
    `;
}

function requestCardHTML(request) {
    const service = findService(request.serviceId);
    const client = findClient(request.clientId);
    const hasModel = Boolean(request.modelId);
    const visaType = request.visaType || service?.category;
    const visaTypeLabel = categoryLabels[visaType]?.label || 'Не указан';

    return `
        <article class="request-card" data-request-id="${request.id}">
            <div class="request-card-head">
                <div>
                    <span class="request-number">Заявка №${request.id}</span>
                    <h3 class="request-title">${escapeHtml(service?.title || request.direction || request.serviceId || 'Направление')}</h3>
                </div>
                <span class="badge text-bg-${hasModel ? 'success' : 'secondary'}">
                    ${hasModel ? '3D-модель добавлена' : 'Новая'}
                </span>
            </div>

            <p class="request-meta">
                ${escapeHtml(client?.clientName || 'Клиент')} · ${escapeHtml(service?.country || (request.direction && !service ? 'Своё направление' : '—'))}
                ${request.createdAt ? ` · ${formatDate(request.createdAt)}` : ''}
            </p>

            <p class="request-visa-type">
                <span class="request-visa-type-label">Тип визы</span>
                <span class="request-visa-type-value">${escapeHtml(visaTypeLabel)}</span>
            </p>

            ${request.comment
                ? `<p class="request-comment">${escapeHtml(request.comment)}</p>`
                : ''}

            <div class="request-model ${hasModel ? 'is-attached' : ''}">
                ${hasModel
                    ? `<span class="request-model-name">📎 ${escapeHtml(request.modelName || '3D-модель')}</span>`
                    : '<span class="request-model-empty">3D-модель пока не прикреплена</span>'}
            </div>

            <div class="request-actions">
                <button type="button" class="btn request-attach" data-attach-request="${request.id}">
                    ${hasModel ? 'Заменить 3D-модель' : 'Добавить 3D-модель'}
                </button>
                ${hasModel
                    ? `<a class="btn request-view" href="detail.html?user=${request.modelId}">Смотреть 3D</a>`
                    : ''}
                <button type="button" class="btn request-delete" data-delete-request="${request.id}">
                    Удалить заявку
                </button>
            </div>
        </article>
    `;
}

function disposePreviews() {
    if (previewObserver) {
        previewObserver.disconnect();
        previewObserver = null;
    }
    activeRenderers.forEach(renderer => {
        try {
            renderer.dispose();
            renderer.forceContextLoss();
        } catch (error) {
            console.warn('Не удалось освободить 3D-контекст:', error);
        }
    });
    activeRenderers = [];
}

async function renderPreview(canvas, modelUrls, generation) {
    const scene = new THREE.Scene();
    const camera = createCamera();
    const renderer = createRenderer(canvas, true);
    activeRenderers.push(renderer);
    resizeRenderer(renderer, camera, canvas);
    addLights(scene);

    try {
        const modelGroup = await buildModelGroup(modelUrls);
        if (generation !== galleryGeneration) {
            renderer.dispose();
            return;
        }
        scene.add(modelGroup);
        frameCamera(camera, modelGroup);
        renderer.render(scene, camera);
        canvas.closest('.card-media')?.classList.remove('is-loading');
    } catch (error) {
        canvas.closest('.card-media')?.classList.add('is-error');
        canvas.closest('.card-media')?.classList.remove('is-loading');
        console.error('Не удалось загрузить 3D-обзор:', modelUrls, error);
    }
}

function observePreviews(generation) {
    previewObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const canvas = entry.target;
            previewObserver.unobserve(canvas);
            renderPreview(canvas, previewJobs[Number(canvas.dataset.previewIndex)], generation);
        });
    }, { rootMargin: '160px' });

    document.querySelectorAll('canvas.preview').forEach(canvas => {
        canvas.closest('.card-media')?.classList.add('is-loading');
        previewObserver.observe(canvas);
    });
}

function getVisibleItems() {
    return allItems.filter(item => {
        const byCountry = selectedCountry === 'all' || item.country === selectedCountry;
        const bySearch = item.title.toLowerCase().includes(searchQuery.toLowerCase());
        return byCountry && bySearch;
    });
}

function drawCards(items) {
    disposePreviews();
    galleryGeneration += 1;

    const page = document.getElementById('gallery-page');
    page.innerHTML = '';
    previewJobs = [];

    if (items.length === 0) {
        page.insertAdjacentHTML('beforeend', '<p class="empty-state">По вашему запросу направлений не найдено</p>');
        return;
    }

    items.forEach(item => {
        const index = previewJobs.length;
        previewJobs.push(item.models);
        page.insertAdjacentHTML('beforeend', cardHTML(item, index));
    });

    observePreviews(galleryGeneration);
}

function showToast(message) {
    let toast = document.getElementById('app-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'app-toast';
        toast.className = 'app-toast';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
}

function syncVisaTypeWithService() {
    const direction = document.getElementById('request-service').value;
    const service = findServiceByDirection(direction);
    if (!service) return;

    const visaTypeSelect = document.getElementById('request-visa-type');
    if (visaTypes.includes(service.category)) {
        visaTypeSelect.value = service.category;
    }
}

function openRequestModal(serviceId) {
    const modalElement = document.getElementById('request-modal');
    const directionInput = document.getElementById('request-service');

    const service = serviceId ? findService(serviceId) : null;
    if (service) {
        directionInput.value = `${service.country} — ${service.title}`;
    }

    syncVisaTypeWithService();

    if (!window.bootstrap?.Modal) {
        showToast('Не удалось открыть форму заявки');
        return;
    }

    requestModal = window.bootstrap.Modal.getOrCreateInstance(modalElement);
    requestModal.show();
}

async function renderRequests() {
    const list = document.getElementById('requests-list');
    const empty = document.getElementById('requests-empty');
    const count = document.getElementById('requests-count');

    let requests = [];
    try {
        requests = await getAllRequests();
    } catch (error) {
        console.error('Не удалось прочитать заявки:', error);
        showToast('Сохранённые заявки недоступны в этом браузере');
    }

    requests.sort((first, second) => second.id - first.id);
    count.textContent = requests.length;
    empty.hidden = requests.length > 0;
    list.innerHTML = requests.map(requestCardHTML).join('');
}

async function handleCreateRequest(event) {
    event.preventDefault();

    const direction = document.getElementById('request-service').value.trim();
    const visaType = document.getElementById('request-visa-type').value;
    const clientId = Number(document.getElementById('request-client').value);
    const comment = document.getElementById('request-comment').value.trim();

    if (!direction || !findClient(clientId)) {
        showToast('Введите направление и выберите клиента');
        return;
    }

    if (!visaTypes.includes(visaType)) {
        showToast('Выберите тип визы');
        return;
    }

    const service = findServiceByDirection(direction);

    try {
        const requestId = await saveRequest({
            serviceId: service?.id || '',
            direction,
            visaType,
            clientId,
            comment,
            createdAt: Date.now(),
            modelId: null,
            modelName: null
        });

        event.target.reset();
        requestModal?.hide();
        showToast(`Заявка №${requestId} создана`);
        await renderRequests();

        document.getElementById('requests-section')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    } catch (error) {
        console.error('Не удалось создать заявку:', error);
        showToast('Не удалось создать заявку');
    }
}

function validateModelFile(file) {
    if (!file) return false;
    if (!/\.glb$/i.test(file.name)) {
        showToast('Выберите файл формата .glb');
        return false;
    }
    if (file.size > 60 * 1024 * 1024) {
        showToast('Файл слишком большой — максимум 60 МБ');
        return false;
    }
    return true;
}

async function attachModelToRequest(requestId, file) {
    if (!validateModelFile(file)) return;

    try {
        const request = await getRequest(requestId);
        if (!request) {
            showToast('Заявка не найдена');
            return;
        }

        const modelId = await saveModel(file.name, file);

        if (request.modelId) {
            await deleteModel(request.modelId).catch(error => {
                console.warn('Не удалось удалить старую 3D-модель:', error);
            });
        }

        await saveRequest({
            ...request,
            modelId,
            modelName: file.name,
            updatedAt: Date.now()
        });

        showToast(`3D-модель «${file.name}» добавлена в заявку №${requestId}`);
        await renderRequests();
    } catch (error) {
        console.error('Не удалось добавить 3D-модель в заявку:', error);
        showToast('Не удалось добавить 3D-модель');
    }
}

async function handleDeleteRequest(requestId) {
    const request = await getRequest(requestId);
    if (!request) return;

    if (!window.confirm(`Удалить заявку №${requestId}?`)) return;

    try {
        if (request.modelId) {
            await deleteModel(request.modelId).catch(error => {
                console.warn('Не удалось удалить 3D-модель заявки:', error);
            });
        }
        await deleteRequest(requestId);
        showToast(`Заявка №${requestId} удалена`);
        await renderRequests();
    } catch (error) {
        console.error('Не удалось удалить заявку:', error);
        showToast('Не удалось удалить заявку');
    }
}

function renderHelper() {
    const select = document.getElementById('client-select');
    select.innerHTML = clients
        .map(client => `<option value="${client.id}">${escapeHtml(client.clientName)}</option>`)
        .join('');

    const duplicatePassports = countRepeatedPassports(clients);
    const uniquePassportClients = clients.length - duplicatePassports;

    document.getElementById('check-client').addEventListener('click', () => {
        const client = clients.find(item => item.id === Number(select.value));
        if (!client) return;

        const available = getUnselectedServices(visaServices, client);
        const nameChecked = isPalindrom(client.clientName) === isPalindromByPointers(client.clientName);
        const passportChecked = isPalindrom(client.passportNumber) === isPalindromByPointers(client.passportNumber);
        const checked = nameChecked && passportChecked;

        const result = document.getElementById('client-result');
        result.hidden = false;
        result.innerHTML = `
            <div class="client-result-head">
                <span class="status-pill ${checked ? 'status-ok' : 'status-warn'}">
                    ${checked ? 'Проверка пройдена' : 'Нужна проверка'}
                </span>
                <strong>${escapeHtml(client.clientName)}</strong>
            </div>
            <p class="client-line">Паспорт: ${formatPassport(client.passportNumber)}</p>
            <p class="client-line">Клиентов в базе: ${clients.length} · с уникальным паспортом: ${uniquePassportClients}</p>
            <p class="client-line">Можно также рассмотреть:</p>
            <div class="client-chips">
                ${available.slice(0, 4).map(service => `<span class="chip">${escapeHtml(service.country)}</span>`).join('')}
            </div>
        `;
    });
}

function loadItems() {
    allItems = visaServices.map(service => ({
        ...service,
        link: `detail.html?id=${service.id}`
    }));

    const badge = document.getElementById('total-badge');
    if (badge) badge.textContent = `Направлений: ${allItems.length}`;

    drawCards(getVisibleItems());
}

async function render() {
    root.innerHTML = headerHTML()
        + '<div class="container pb-4">'
        + heroHTML()
        + controlsHTML()
        + galleryHTML()
        + requestsHTML()
        + helperHTML()
        + '</div>'
        + requestModalHTML();

    document.getElementById('create-request').addEventListener('click', () => {
        openRequestModal();
    });

    document.getElementById('country-select').addEventListener('change', event => {
        selectedCountry = event.target.value;
        drawCards(getVisibleItems());
    });
    document.getElementById('search-input').addEventListener('input', event => {
        searchQuery = event.target.value.trim();
        drawCards(getVisibleItems());
    });

    document.getElementById('request-form').addEventListener('submit', handleCreateRequest);
    document.getElementById('request-service').addEventListener('change', syncVisaTypeWithService);
    document.getElementById('request-service').addEventListener('input', syncVisaTypeWithService);

    const requestFileInput = document.getElementById('request-model-file');
    requestFileInput.addEventListener('change', () => {
        const file = requestFileInput.files[0];
        const requestId = activeRequestId;
        requestFileInput.value = '';
        activeRequestId = null;
        if (requestId) attachModelToRequest(requestId, file);
    });

    document.getElementById('requests-list').addEventListener('click', event => {
        const attachButton = event.target.closest('[data-attach-request]');
        if (attachButton) {
            activeRequestId = Number(attachButton.dataset.attachRequest);
            requestFileInput.value = '';
            requestFileInput.click();
            return;
        }

        const deleteButton = event.target.closest('[data-delete-request]');
        if (deleteButton) {
            handleDeleteRequest(Number(deleteButton.dataset.deleteRequest));
        }
    });

    renderHelper();
    loadItems();
    await renderRequests();

    const createServiceId = new URLSearchParams(window.location.search).get('create');
    if (createServiceId && findService(createServiceId)) {
        window.history.replaceState(null, '', window.location.pathname);
        openRequestModal(createServiceId);
    }
}

render();
