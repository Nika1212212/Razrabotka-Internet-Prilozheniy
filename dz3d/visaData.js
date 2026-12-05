// Данные приложения «Визовый центр РФ».

export const visaServices = [
    {
        id: 'france',
        title: 'Туристическая виза во Францию',
        country: 'Франция',
        city: 'Париж',
        landmark: 'Эйфелева башня',
        category: 'tourist',
        price: 6800,
        term: 12,
        image: 'images/fr.svg',
        models: ['models/france.glb'],
        text: 'Шенгенская виза для поездок во Францию: туризм, экскурсии и личные визиты. Помогаем собрать документы и записаться на подачу.'
    },
    {
        id: 'italy',
        title: 'Туристическая виза в Италию',
        country: 'Италия',
        city: 'Рим',
        landmark: 'Колизей',
        category: 'tourist',
        price: 6200,
        term: 10,
        image: 'images/it.svg',
        models: ['models/italy.glb'],
        text: 'Шенгенская виза для путешествия по Италии. Подходит для отдыха, экскурсий и поездок по городам страны.'
    },
    {
        id: 'spain',
        title: 'Туристическая виза в Испанию',
        country: 'Испания',
        city: 'Барселона',
        landmark: 'Саграда Фамилия',
        category: 'tourist',
        price: 5500,
        term: 10,
        image: 'images/es.svg',
        models: ['models/spain.glb'],
        text: 'Мультивиза до одного года для туристических поездок по Испании и странам Шенгена.'
    },
    {
        id: 'greece',
        title: 'Туристическая виза в Грецию',
        country: 'Греция',
        city: 'Афины',
        landmark: 'Парфенон',
        category: 'tourist',
        price: 5200,
        term: 9,
        image: 'images/gr.svg',
        models: ['models/greece.glb'],
        text: 'Оформление шенгенской визы для отдыха на островах и экскурсий по материковой Греции.'
    },
    {
        id: 'turkey',
        title: 'Туристическая виза в Турцию',
        country: 'Турция',
        city: 'Стамбул',
        landmark: 'Собор Святой Софии',
        category: 'tourist',
        price: 4500,
        term: 7,
        image: 'images/tr.svg',
        models: ['models/turkey.glb'],
        text: 'Быстрое оформление для отдыха, экскурсий и коротких поездок. Подходит для самостоятельного путешествия.'
    },
    {
        id: 'germany',
        title: 'Деловая виза в Германию',
        country: 'Германия',
        city: 'Берлин',
        landmark: 'Бранденбургские ворота',
        category: 'business',
        price: 7200,
        term: 15,
        image: 'images/de.svg',
        models: ['models/germany.glb'],
        text: 'Виза по приглашению компании-партнёра для деловых встреч, выставок и переговоров.'
    },
    {
        id: 'britain',
        title: 'Мультивиза в Великобританию',
        country: 'Великобритания',
        city: 'Лондон',
        landmark: 'Биг-Бен',
        category: 'business',
        price: 12500,
        term: 18,
        image: 'images/gb.svg',
        models: ['models/britain.glb'],
        text: 'Мультивиза до двух лет для командировок, конференций и частых деловых поездок.'
    },
    {
        id: 'usa',
        title: 'Туристическая виза в США',
        country: 'США',
        city: 'Нью-Йорк',
        landmark: 'Статуя Свободы',
        category: 'tourist',
        price: 14500,
        term: 30,
        image: 'images/us.svg',
        models: ['models/usa.glb'],
        text: 'Подготовка к собеседованию и полное сопровождение оформления туристической визы.'
    },
    {
        id: 'uae',
        title: 'Транзитная виза в ОАЭ',
        country: 'ОАЭ',
        city: 'Дубай',
        landmark: 'Бурдж-Халифа',
        category: 'transit',
        price: 3900,
        term: 4,
        image: 'images/ae.svg',
        models: ['models/uae.glb'],
        text: 'Быстрое оформление для остановки в ОАЭ на пути к основному направлению.'
    }
];

// Клиенты и их документы — для подбора услуг и персональных предложений.
export const clients = [
    { id: 1, clientName: 'Горбунова Вероника', passportNumber: '4510112345', selectedServiceIds: ['turkey', 'spain'] },
    { id: 2, clientName: 'Соколова Анна', passportNumber: '4510110154', selectedServiceIds: ['greece'] },
    { id: 3, clientName: 'Морозов Олег', passportNumber: '4510550154', selectedServiceIds: ['turkey', 'uae'] },
    { id: 4, clientName: 'Петров Иван', passportNumber: '4510112345', selectedServiceIds: ['germany'] },
    { id: 5, clientName: 'Смирнова Мария', passportNumber: '9876543210', selectedServiceIds: ['britain', 'france'] },
    { id: 6, clientName: 'Волков Дмитрий', passportNumber: '4510330154', selectedServiceIds: ['usa'] }
];

export const visaRequests = [
    { requestId: 101, serviceId: 'turkey', clientId: 1 },
    { requestId: 102, serviceId: 'germany', clientId: 4 },
    { requestId: 103, serviceId: 'uae', clientId: 3 },
    { requestId: 104, serviceId: 'usa', clientId: 6 }
];

export const findServiceById = (id) => visaServices.find(service => service.id === id);
