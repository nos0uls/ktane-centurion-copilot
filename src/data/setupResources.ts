export interface SetupLink {
  title: string;
  url: string;
  note: string;
  badge?: string;
}

export const GAME_SETUP_LINKS: SetupLink[] = [
  {
    title: 'The Centurion (миссия от Bashly)',
    url: 'https://steamcommunity.com/sharedfiles/filedetails/?id=952828429',
    note: 'Сама бомба на 101 модуль и 100 минут (требует моды из коллекции ниже).',
    badge: 'ID 952828429',
  },
  {
    title: "The Centurion's Modules (все моды)",
    url: 'https://steamcommunity.com/sharedfiles/filedetails/?id=1292273355',
    note: 'Коллекция из 86 предметов Steam Workshop (покрывают все 98 модовых модулей). Нажми «Подписаться на всё».',
    badge: 'ID 1292273355',
  },
  {
    title: 'Road to Centurion (тренировка)',
    url: 'https://steamcommunity.com/sharedfiles/filedetails/?id=2098407568',
    note: 'Кампания из 11 постепенных этапов — лучший способ выучить все 98 модулей без боли.',
    badge: 'ID 2098407568',
  },
  {
    title: 'Mod Selector',
    url: 'https://steamcommunity.com/sharedfiles/filedetails/?id=801400247',
    note: 'Включает чистый профиль строго под Centurion, чтобы лишние моды не сломали случайный Needy.',
    badge: 'ID 801400247',
  },
  {
    title: 'Tweaks',
    url: 'https://steamcommunity.com/sharedfiles/filedetails/?id=1366808675',
    note: 'Включи Demand-Based Mod Loading (экономит ОЗУ) и Zen Mode для тренировок.',
    badge: 'ID 1366808675',
  },
  {
    title: 'Dynamic Mission Generator',
    url: 'https://steamcommunity.com/sharedfiles/filedetails/?id=1633427044',
    note: 'Позволяет собирать свои тренировочные бомбы под конкретные сложные модули.',
    badge: 'ID 1633427044',
  },
];

export const MANUAL_LINKS: SetupLink[] = [
  {
    title: 'ktane.timwi.de — главный каталог мануалов',
    url: 'https://ktane.timwi.de/',
    note: 'Удобнее всего: выбери фильтр Centurion и открывай сжатые (Condensed) версии.',
    badge: 'Рекомендуем',
  },
  {
    title: 'lotsofs — единый Centurion.html (244 стр.)',
    url: 'https://lotsofs.github.io/KTANE/Centurion.html',
    note: 'Все мануалы Centurion в одном файле (удобно для печати или офлайна).',
  },
  {
    title: 'lotsofs — расширенный MyManual.html (407 стр.)',
    url: 'https://lotsofs.github.io/KTANE/MyManual.html',
    note: 'Сборник с доп. таблицами и параметрами сжатия через URL.',
  },
  {
    title: 'Logfile Analyzer — разбор ошибок',
    url: 'https://ktane.timwi.de/More/Logfile%20Analyzer.html',
    note: 'Загрузи output_log.txt после взрыва или победы, чтобы увидеть точную причину страйка.',
  },
  {
    title: 'bombs.samfun.dev — рекорды и правила CBS',
    url: 'https://bombs.samfun.dev/mission/Centurion',
    note: 'Официальная таблица прохождений и правила честного зачёта (там авто-солверы запрещены).',
  },
];

export const FIRST_RUN_STEPS = [
  {
    title: 'Заполни Edgework',
    text: 'В начале бомбы сапёр диктует серийный номер, батарейки, индикаторы и порты — впиши их во вкладке «Edgework».',
  },
  {
    title: 'Отмечайте модули',
    text: 'Во вкладке «Модули» начни вводить название (например, Maze или Two Bits), открой мануал, нажми «Взять» → после решения «Решить».',
  },
  {
    title: 'Следи за двумя боссами',
    text: 'Forget Me Not просит записывать по 1 цифре после каждого решённого модуля. Souvenir в конце спросит детали уже решённых — записывай их сразу.',
  },
  {
    title: 'Проверяй ключи сразу',
    text: 'Во вкладке «Ключи (TTK)» сразу впиши время для Turn the Key (если не повернуть вовремя — мгновенный взрыв).',
  },
];
