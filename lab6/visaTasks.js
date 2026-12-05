// Домашнее задание 1, часть 1 — функции по варианту,
// внедрённые в приложение «Визовый центр РФ».
// Вариант: фамилия на Г → 2.4; имя на В → 1.2 и 1.8; группа РТ5 → 3.8.

/* ------------------------------------------------------------------ */
/* Задание 1.2: количество повторяющихся элементов массива              */
/* ------------------------------------------------------------------ */
export function countIdentic(arr) {
    const occurrenceCount = new Map();

    for (const element of arr) {
        occurrenceCount.set(element, (occurrenceCount.get(element) || 0) + 1);
    }

    let repeats = 0;
    for (const amount of occurrenceCount.values()) {
        if (amount > 1) repeats += amount;
    }
    return repeats;
}

// Привязка к теме: считаем номера паспортов, которые встретились более одного раза.
export function countRepeatedPassports(clientList) {
    return countIdentic(clientList.map(client => client.passportNumber));
}

/* ------------------------------------------------------------------ */
/* Задание 1.8: среднее арифметическое элементов массива                */
/* ------------------------------------------------------------------ */
export function average(values) {
    if (values.length === 0) return 0;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
}

// Привязка к теме: средняя стоимость визовых услуг.
export function getAverageVisaPrice(serviceList) {
    return average(serviceList.map(service => service.price));
}

/* ------------------------------------------------------------------ */
/* Задание 2.4: разница массивов — элементы первого, которых нет во втором */
/* ------------------------------------------------------------------ */
export function diff(first, second) {
    const secondSet = new Set(second);
    return first.filter(element => !secondSet.has(element));
}

// Привязка к теме: услуги, которые клиент ещё не выбрал.
export function getUnselectedServices(serviceList, client) {
    const selectedIds = client.selectedServiceIds;
    const unselectedIds = diff(serviceList.map(service => service.id), selectedIds);
    return serviceList.filter(service => unselectedIds.includes(service.id));
}

/* ------------------------------------------------------------------ */
/* Задание 3.8: палиндромы, два решения                                 */
/* ------------------------------------------------------------------ */
function normalize(value) {
    return String(value)
        .toLowerCase()
        .replace(/[^a-zа-яё0-9]/gi, '');
}

// Решение 1 — через переворот строки (сравнение с перевёрнутой копией).
export function isPalindrom(value) {
    const normalized = normalize(value);
    const reversed = normalized.split('').reverse().join('');
    return normalized === reversed;
}

// Решение 2 — два указателя с разных концов строки.
export function isPalindromByPointers(value) {
    const normalized = normalize(value);
    let left = 0;
    let right = normalized.length - 1;

    while (left < right) {
        if (normalized[left] !== normalized[right]) return false;
        left++;
        right--;
    }
    return true;
}

// Привязка к теме: клиенты, которым положен подарок (имя или паспорт-палиндром).
export function getGiftClients(clientList, checker = isPalindrom) {
    return clientList.filter(client =>
        checker(client.clientName) || checker(client.passportNumber)
    );
}

/* ------------------------------------------------------------------ */
/* Цикл с пост-условием, не по счётчику: обработка очереди заявок        */
/* ------------------------------------------------------------------ */
export function processVisaQueue(requestQueue) {
    // Крайний случай: пустая очередь. do...while выполнился бы один раз,
    // поэтому обрабатываем пустую очередь отдельно.
    if (requestQueue.length === 0) return [];

    const queue = [...requestQueue];
    const processed = [];

    do {
        const currentRequest = queue.shift();
        processed.push({
            ...currentRequest,
            status: 'оформлено'
        });
    } while (queue.length > 0);

    return processed;
}
