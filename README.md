# Centurion Co-Pilot (KTANE)

Статическое веб-приложение для команды из **2–3 игроков** (Сапёр + 1–2 Эксперта) на **The Centurion** в *Keep Talking and Nobody Explodes*.  
Работает **без собственного сервера и WebRTC**: все сообщения **шифруются прямо в браузере** (`XChaCha20-Poly1305` + `PBKDF2-SHA256`) по паролю комнаты и передаются через публичные **Nostr WSS-реле** (порт 443). Работает на GitHub Pages, с телефона через 4G, за VPN и даже на обычном HTTP в локальной сети.

## Возможности
- **Режим «Простой / Полный»:** по умолчанию включён спокойный «Простой» интерфейс (на карточке только название, мануал и `Взять`/`Решить`, без шума из бейджей). Опытные игроки могут в один клик включить «Полный».
- **Окно «Старт и моды»:** прямые ссылки на версию игры, Steam Workshop коллекцию Centurion, кампанию *Road to Centurion*, утилиты (*Mod Selector*, *Tweaks*, *DMG*), мануалы Timwi / lotsofs, Logfile Analyzer и памятка на 4 шага.
- **Модули (100 активных):** 98 фиксированных модовых модулей + выбор 2 выпавших ванильных + скрываемый селектор Needy + быстрый поиск (`/`).
- **Edgework и блокнот:** ввод внешних меток бомбы, авто-сводка (скрыта, пока поля пустые) и общий блокнот команды.
- **Forget Me Not:** быстрый ввод стадий клавишами `0–9` и крупной экранной клавиатурой (без выпрыгивающей клавиатуры на телефоне), автоподсчёт и режим **«Вручную»** для правил Challenge Bombs.
- **Souvenir:** по умолчанию показывает только решённые модули, ждущие заметку (сам модуль `Souvenir` исключён из само-предупреждений).
- **Ключи (TTK):** таймер *Turn the Key* + жёсткая проверка порядка *Turn the Keys*.

> **Горячие клавиши:** `Alt+1..5` — вкладки, `/` — поиск модуля, `Alt+M` (или двойной клик / `Shift+клик` по любому фильтру кроме «Все») — режим «Моё», `Escape` — закрыть модалку/меню.

---

## Локальный запуск (селфхост) и доступ с телефона

```bash
npm install
npm run dev
```

В `vite.config.ts` включён `server: { host: true }`, поэтому терминал выведет две ссылки:
- `Local:   http://localhost:5173/` — только для самого ПК.
- `Network: http://192.168.x.x:5173/` — **открывай её на телефоне** (в том же Wi-Fi).

> Если адрес `Network:` всё равно не открывается с телефона, чаще всего мешает **VPN на ПК** (включите split-tunnel / разрешение LAN-доступа в VPN) или фаервол на порту `5173`. Либо просто задеплойте на бесплатный **GitHub Pages** — тогда и локальная сеть не нужна.

---

## Бесплатный деплой на GitHub Pages

1. Создай репозиторий на GitHub и запушь туда папку `ktane-centurion-copilot` в ветку `main`.
2. Открой **Settings → Pages → Source: GitHub Actions**.
3. Workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) автоматически соберёт `dist/` и выложит сайт.

---

## Комната, пароль и шифрование (без WebRTC)

- Ссылка-приглашение имеет вид `#room=BOMB-XXXX&key=XXXXXX` — код комнаты и пароль находятся после `#` и не попадают в query-параметры HTTP-логов.
- Открытый реле видит только случайный SHA-256 тег канала и зашифрованный блоб; без пароля прочитать сообщения невозможно (если друг зашёл с другим паролем, интерфейс покажет явную ошибку).
- Для разрешения конфликтов при рассинхроне часов устройств используется **Lamport LWW** (логический счётчик + `clientId`), а не сырой `Date.now()`.
- По умолчанию используются 4 публичных WSS-реле (`relay.primal.net`, `relay.snort.social`, `nos.lol`, `relay.damus.io`). Транспорт изолирован в [`src/sync/roomSync.ts`](./src/sync/roomSync.ts).

---

## Нужные ссылки (Centurion)
- Игра: Steam PC, ветка **1.9.31** (без бет), язык **English**.
- Миссия **The Centurion**: <https://steamcommunity.com/sharedfiles/filedetails/?id=952828429>
- Коллекция **The Centurion's Modules (86 модов)**: <https://steamcommunity.com/sharedfiles/filedetails/?id=1292273355>
- Тренировка **Road to Centurion**: <https://steamcommunity.com/sharedfiles/filedetails/?id=2098407568>
- **Mod Selector**: <https://steamcommunity.com/sharedfiles/filedetails/?id=801400247>
- **Tweaks**: <https://steamcommunity.com/sharedfiles/filedetails/?id=1366808675>
- **Dynamic Mission Generator**: <https://steamcommunity.com/sharedfiles/filedetails/?id=1633427044>
- Мануалы: <https://ktane.timwi.de/> и <https://lotsofs.github.io/KTANE/Centurion.html>
- Разбор логов: <https://ktane.timwi.de/More/Logfile%20Analyzer.html>
- Рекорды и правила: <https://bombs.samfun.dev/mission/Centurion>

---

## Проверки

```bash
npx tsc --noEmit
npm test
npm run build
```
