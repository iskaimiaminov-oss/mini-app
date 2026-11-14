const tg = (window.Telegram && window.Telegram.WebApp) || {
  initData: "", initDataUnsafe: {},
  ready() {}, expand() {}, setHeaderColor() {}, setBackgroundColor() {},
  BackButton: { onClick() {}, show() {}, hide() {} },
  HapticFeedback: { impactOccurred() {} },
  openLink(u) { window.open(u, "_blank"); },
  openTelegramLink(u) { window.open(u, "_blank"); }
};
tg.ready();
tg.expand();

// =====================================================================
//   НАСТРОЙКИ И СОДЕРЖИМОЕ (можно менять в коде)
// =====================================================================
const START = "2025-08-13"; // дата начала отношений (ГГГГ-ММ-ДД)

// Адрес сервера (Cloudflare Worker), например "https://diary-api.твой-ник.workers.dev"
// Пока пусто: приложение работает только на этом устройстве, без синхронизации.
const API_URL = "https://diary.iskaimiaminov.workers.dev";
const API_BASE = API_URL.replace(/\/+$/, "");
const SYNC_ON = !!API_BASE && !!tg.initData;
const REMOTE = SYNC_ON;

// Имена (менять только здесь)
const HIM = "Иса";
const HER = "Жанм";

const WELCOME_TITLE = "Привет, " + HER + "!";
const WELCOME_TEXT = "Добро пожаловать в наш виртуальный дневник";

const SECTIONS = {
  dates:   { icon: "calendar", title: "Важные даты" },
  trips:   { icon: "suitcase", title: "Наши поездки с воспоминаниями" },
  isa:     { icon: "user",     title: "Предпочтения Исы" },
  makosh:  { icon: "user",     title: "Предпочтения " + HER },
  wishes:  { icon: "compass",  title: "Хотим вместе" },
  gifts:   { icon: "gift",     title: "Идеи подарков" },
  reasons: { icon: "heart",    title: "Почему я тебя люблю" },
  coupons: { icon: "ticket",   title: "Купоны любви" },
  letters: { icon: "mail",     title: "Письма в будущее" }
};

const LEVELS = {
  red:    { name: "Красный", hint: "важно" },
  yellow: { name: "Жёлтый",  hint: "не сильно, но желательно" },
  green:  { name: "Зелёный", hint: "предпочтительно, но можно и без этого" }
};
const LEVEL_ORDER = { red: 0, yellow: 1, green: 2 };

// Варианты фона (выбирает только Иса; можно ещё загрузить своё фото)
const BG_PRESETS = [
  { id: "graphite", name: "Графит", css: "linear-gradient(160deg,#171a20,#0b0c0f)", top: "#14171c" },
  { id: "night",    name: "Ночь",   css: "linear-gradient(160deg,#142033,#070a11)", top: "#101a2a" },
  { id: "wine",     name: "Бордо",  css: "linear-gradient(160deg,#2a1219,#0c0608)", top: "#220f15" },
  { id: "forest",   name: "Хвоя",   css: "linear-gradient(160deg,#11251d,#060c09)", top: "#0e1f18" },
  { id: "coal",     name: "Уголь",  css: "#0a0a0b",                                  top: "#0a0a0b" }
];

const REASONS = [
  "Твоя улыбка, которая поднимает мне настроение",
  "Твои глаза, которые дают видение будущего",
  "Твоя целеустремлённость, которая вдохновляет меня",
  "Твоя энергетика, которая цепляет меня",
  "Твоя фигура, которая возбуждает меня",
  "Твоя любовь, которая заставляет меня жить",
  "Твоя забота, которая даёт мне силы",
  "Твоя честность, которая даёт доверие",
  "Твоё воспитание, которое подаёт пример"
];

// id менять не нужно: по нему запоминается, что купон использован
const COUPONS = [
  { id: "c_money",      title: "Купон на деньги" },
  { id: "c_kiss",       title: "Купон на поцелуй" },
  { id: "c_hugs",       title: "Купон на обнимашки" },
  { id: "c_sex",        title: "Купон на секс" },
  { id: "c_restaurant", title: "Купон на поход в ресторан" },
  { id: "c_park",       title: "Купон на прогулку по парку" },
  { id: "c_massage",    title: "Купон на массаж" },
  { id: "c_movie",      title: "Купон на просмотр фильма" }
];

// Даты, которые добавятся при первом запуске
const SEED_DATES = [
  { id: "seed_anniv",  title: "Наша годовщина",             date: START,        repeat: "yearly", note: "День, когда всё началось" },
  { id: "seed_bd_isa", title: "День рождения Исы",          date: "2005-08-16", repeat: "yearly", note: "" },
  { id: "seed_bd_mak", title: "День рождения " + HER,       date: "2006-03-20", repeat: "yearly", note: "" }
];

// Письма, которые лежат в приложении с самого начала.
// Пример: { id: "seed_l1", title: "Открой в годовщину", from: "isa", openDate: "2026-08-13", text: "Текст письма" }
// from: "isa" (от Исы) или "her" (от второго человека)
const SEED_LETTERS = [];
