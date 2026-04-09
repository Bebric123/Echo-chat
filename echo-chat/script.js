// Задание: эхо-сервер из методички — wss://echo-ws-service.herokuapp.com (часто недоступен, 404).
// Рабочая замена с той же семантикой «эхо»: wss://echo.websocket.org
const WS_URL = "wss://echo.websocket.org";

const chatEl = document.getElementById("chat");
const inputEl = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const geoBtn = document.getElementById("geoBtn");
const statusEl = document.getElementById("status");

/** Сколько следующих входящих сообщений не показывать (ответы на геолокацию). */
let ignoreIncomingCount = 0;

let socket = null;
let reconnectTimer = null;

function setStatus(text, isError = false) {
    statusEl.textContent = text;
    statusEl.classList.toggle("error", isError);
}

function appendBubble(text, direction, isHtml = false) {
    const div = document.createElement("div");
    div.className = `bubble bubble--${direction === "out" ? "out" : "in"}`;
    if (isHtml) {
        div.innerHTML = text;
    } else {
        div.textContent = text;
    }
    chatEl.appendChild(div);
    chatEl.scrollTop = chatEl.scrollHeight;
}

function connect() {
    if (socket && socket.readyState === WebSocket.OPEN) return;

    setStatus("Подключение…");
    sendBtn.disabled = true;
    geoBtn.disabled = true;

    socket = new WebSocket(WS_URL);

    socket.addEventListener("open", () => {
        setStatus("Соединение установлено");
        sendBtn.disabled = false;
        geoBtn.disabled = false;
        if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }
    });

    socket.addEventListener("message", (event) => {
        const raw = typeof event.data === "string" ? event.data : String(event.data);
        if (ignoreIncomingCount > 0) {
            ignoreIncomingCount -= 1;
            return;
        }
        appendBubble(raw, "in");
    });

    socket.addEventListener("close", () => {
        setStatus("Соединение закрыто. Переподключение через 2 с…");
        sendBtn.disabled = true;
        geoBtn.disabled = true;
        reconnectTimer = setTimeout(connect, 2000);
    });

    socket.addEventListener("error", () => {
        setStatus("Ошибка WebSocket", true);
    });
}

function sendText(text) {
    if (!text || !socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(text);
}

function handleSend() {
    const text = inputEl.value.trim();
    if (!text) return;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
        setStatus("Нет соединения с сервером", true);
        return;
    }
    appendBubble(text, "out");
    sendText(text);
    inputEl.value = "";
    inputEl.focus();
}

function explainGeoError(err) {
    const code = err && err.code;
    const msg = (err && err.message) || "";
    const fromFile = window.location.protocol === "file:";
    let hint =
        "Откройте страницу через локальный сервер (например: npx --yes serve -l 3000), адрес http://127.0.0.1:3000. ";
    hint +=
        "В Windows: Параметры → Конфиденциальность → Местоположение. ";
    hint += "В Chrome разрешите геолокацию для сайта.";

    if (code === 1) {
        return "Доступ к геолокации запрещён. Разрешите запрос в адресной строке или в настройках сайта.";
    }
    if (code === 3) {
        return "Истекло время ожидания координат. Попробуйте снова.";
    }
    if (/network service/i.test(msg) || code === 2) {
        return (
            "Браузер не смог определить место через сетевой сервис. " +
            "Откройте сайт по http://localhost, не как файл с диска. " +
            hint
        );
    }
    return (msg || "Не удалось получить геолокацию.") + " " + (fromFile ? hint : "");
}

function finishGeoSuccess(pos) {
    const { latitude, longitude } = pos.coords;
    const payload = JSON.stringify({
        type: "geolocation",
        latitude,
        longitude,
    });
    ignoreIncomingCount += 1;
    const osmUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;
    appendBubble(
        `<a href="${osmUrl}" target="_blank" rel="noopener noreferrer">Открыть на OpenStreetMap</a>`,
        "out",
        true
    );
    sendText(payload);
    setStatus("Соединение установлено");
    geoBtn.disabled = false;
}

function handleGeo() {
    if (!navigator.geolocation) {
        setStatus("Геолокация не поддерживается браузером", true);
        return;
    }
    if (!window.isSecureContext) {
        setStatus(
            "Геолокация доступна только в безопасном контексте (https или localhost). Откройте страницу через локальный сервер.",
            true
        );
        return;
    }
    if (!socket || socket.readyState !== WebSocket.OPEN) {
        setStatus("Нет соединения с сервером", true);
        return;
    }

    geoBtn.disabled = true;
    setStatus("Запрос геолокации…");

    const optsFast = {
        enableHighAccuracy: false,
        timeout: 20000,
        maximumAge: 120000,
    };

    navigator.geolocation.getCurrentPosition(
        finishGeoSuccess,
        () => {
            navigator.geolocation.getCurrentPosition(
                finishGeoSuccess,
                (err) => {
                    setStatus(explainGeoError(err), true);
                    geoBtn.disabled = false;
                },
                { enableHighAccuracy: false, timeout: 25000, maximumAge: 600000 }
            );
        },
        optsFast
    );
}

sendBtn.addEventListener("click", handleSend);
inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleSend();
});
geoBtn.addEventListener("click", handleGeo);

connect();
