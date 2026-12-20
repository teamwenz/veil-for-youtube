// Meaning analysis (planned, see SEMANTIC.md): example titles per topic. The multilingual model turns
// each into a vector once; a video title is compared with them, so a title can match a topic without
// sharing a single word with it ("Россияне РЫДАЮТ! Европа закрыла границы" → politics).
// Mix of languages on purpose: the model maps meaning across languages, the mix keeps it honest.
// "neutral" = everyday titles: a title must be clearly closer to a topic than to these.
(() => {
  const E = {
    "war.battles": [
      "Heavy fighting near the front line tonight", "Drone footage shows destroyed positions", "The counteroffensive explained in 10 minutes", "What really happened in the battle for the city",
      "Бої за місто: що відбувається на фронті", "Нічна атака дронів: наслідки",
      "Тяжёлые бои на передовой: кадры", "Что происходит на фронте прямо сейчас",
      "Schwere Kämpfe an der Front: die Lage", "Drohnenangriff in der Nacht: Bilanz",
    ],
    "war.military": [
      "Why this tank is so hard to destroy", "New weapons arrive at the front", "A day in the life of a soldier", "Army recruitment is failing: here's why",
      "Нова зброя для ЗСУ: що відомо", "Мобілізація: хто піде наступним",
      "Зек из Шторма Z рассказал всё", "Как вербуют на войну заключённых",
      "Neue Waffen für die Ukraine", "Wehrpflicht kommt zurück? Was das bedeutet",
    ],
    "war.ukraine": [
      "Russia and Ukraine: what changed this week", "Putin's new threat to Europe", "Inside Kyiv after the attack", "Will the war end this year?",
      "Росія готує новий наступ", "Що Путін хоче від України",
      "Россия и Украина: переговоры сорваны", "Что будет с Россией после войны",
      "Russland greift Kiew an", "Wie lange dauert der Krieg in der Ukraine noch?",
    ],
    "war.mideast": [
      "Israel and Gaza: the latest escalation", "Iran launches missiles: what now", "Hezbollah and Israel on the brink", "The Middle East crisis explained",
      "Ізраїль і Газа: що відбувається", "Іран атакує: реакція світу",
      "Израиль нанёс удар по Ирану", "Что происходит в секторе Газа",
      "Nahost-Konflikt: neue Eskalation", "Iran droht Israel",
    ],
    "war.terror": [
      "Terror attack in the city centre: what we know", "Bomb threat at the airport", "The hostage crisis explained", "How the attacker planned it",
      "Теракт у центрі міста", "Захоплення заручників: деталі",
      "Теракт в торговом центре: подробности", "Взрыв в метро: версии следствия",
      "Terroranschlag: was wir wissen", "Geiselnahme beendet",
    ],
    "politics.elections": [
      "Election night results live", "Who will win the election? New polls", "The debate that changed everything", "Voters are furious: election fallout",
      "Вибори: хто лідирує в опитуваннях", "Результати голосування шокували",
      "Выборы: кто победит", "Итоги голосования: что дальше",
      "Wahl-Ergebnis: Wer gewinnt?", "Neue Umfrage vor der Bundestagswahl",
    ],
    "politics.people": [
      "Trump's speech in 5 minutes", "What Macron really said", "The president responds to critics", "Zelensky's interview: key moments",
      "Що сказав Зеленський у зверненні", "Заява президента викликала скандал",
      "Путин выступил с обращением", "Лукашенко снова удивил",
      "Merz im Interview: das Wichtigste", "Was Weidel wirklich gesagt hat",
    ],
    "politics.parties": [
      "The far right is rising in Europe", "Inside the party's civil war", "Why young voters leave the left", "The new party everyone talks about",
      "Партія влади втрачає підтримку", "Опозиція об'єднується",
      "Партия власти теряет рейтинг", "Оппозиция в России сегодня",
      "AfD im Höhenflug: warum?", "Die SPD in der Krise",
    ],
    "politics.protests": [
      "Thousands protest in the capital", "Police clash with protesters", "Why people are taking to the streets", "The protest that shook the government",
      "Протести у столиці: що вимагають", "Мітинг розігнали силою",
      "Протесты в Грузии: кадры", "Митинг разогнали: задержания",
      "Massenproteste in Berlin", "Demonstranten und Polizei: Eskalation",
    ],
    "politics.government": [
      "New sanctions hit the economy", "The law that changes everything", "Europe closes its borders", "Russians cry: Europe no longer lets them in",
      "Нові санкції проти Росії", "Уряд ухвалив скандальне рішення",
      "Россияне рыдают: Европа закрыла границы", "Мы же вне политики! Россиян не пускают в ЕС",
      "Neue Sanktionen gegen Russland", "Die Regierung plant neues Gesetz",
    ],
    "crime.truecrime": [
      "The case that was never solved", "What happened to the missing girl", "Inside the mind of a serial killer", "The murder that shocked a small town",
      "Нерозкрита справа: що сталося", "Зникнення, яке досі лякає",
      "Дело, которое так и не раскрыли", "Маньяк, которого искали 20 лет",
      "Der ungelöste Fall", "Mordfall: die ganze Geschichte",
    ],
    "crime.violence": [
      "Brutal fight caught on camera", "Shooting at a school: what we know", "Stabbing in the subway", "Street fight gone wrong",
      "Бійка на вулиці потрапила на відео", "Стрілянина в торговому центрі",
      "Жестокое избиение попало на видео", "Стрельба в школе",
      "Messerangriff in der Innenstadt", "Schlägerei vor dem Club",
    ],
    "crime.police": [
      "Police chase ends in a crash", "Bodycam: arrest gone wrong", "Inside the biggest drug bust", "Cartel boss arrested",
      "Поліцейська погоня закінчилась ДТП", "Затримання наркоторговців",
      "Полицейская погоня: кадры", "Задержание банды",
      "Verfolgungsjagd mit der Polizei", "Großrazzia gegen Drogenbande",
    ],
    "tragedy.disasters": [
      "Earthquake destroys entire town", "Floods: thousands lose their homes", "Wildfire out of control", "Hurricane hits the coast",
      "Землетрус зруйнував місто", "Повінь: тисячі без житла",
      "Землетрясение: сотни погибших", "Наводнение смыло деревни",
      "Erdbeben: Tausende obdachlos", "Hochwasser-Katastrophe",
    ],
    "tragedy.accidents": [
      "Plane crash: no survivors", "Horrific car crash on the highway", "Bus accident kills 20", "Train derailment caught on camera",
      "Авіакатастрофа: ніхто не вижив", "Страшна ДТП на трасі",
      "Авиакатастрофа: первые кадры", "Жуткое ДТП на трассе",
      "Flugzeugabsturz: keine Überlebenden", "Schwerer Unfall auf der Autobahn",
    ],
    "tragedy.death": [
      "He died at 34: his last video", "Rest in peace: a tribute", "The funeral nobody expected", "Last moments before the tragedy",
      "Помер у 34: остання розмова", "Прощання з відомим актором",
      "Умер в 34 года: последние слова", "Прощание с легендой",
      "Mit 34 gestorben: sein letztes Video", "Abschied von einer Legende",
    ],
    "tragedy.health": [
      "Living with depression: my story", "Ten habits that kill your interest in life", "Burnout nearly destroyed me", "No medicine, hospitals are ruined",
      "Рецепт депресії: 10 інгредієнтів", "Тривожність: як я з нею живу",
      "Лекарств нету, больницы убиты", "Депрессия: как я выбрался",
      "Depression: meine Geschichte", "Burnout mit 25",
    ],
    "celebrity.gossip": [
      "They broke up and here's why", "The divorce everyone is talking about", "Secret affair exposed", "Her new boyfriend revealed",
      "Розлучення року: всі деталі", "Таємний роман розкрито",
      "Развод года: все подробности", "Тайный роман раскрыт",
      "Trennung: die ganze Wahrheit", "Heimliche Affäre aufgeflogen",
    ],
    "celebrity.royals": [
      "Prince Harry breaks his silence", "The royal family in crisis", "What Meghan really wants", "Kate's surprise announcement",
      "Принц Гаррі знову шокував", "Королівська родина в кризі",
      "Принц Гарри снова шокировал", "Скандал в королевской семье",
      "Prinz Harry packt aus", "Royals in der Krise",
    ],
    "celebrity.stars": [
      "Karma caught up with the singer", "What happened to this actor", "The star who lost everything", "Red carpet disaster",
      "Карма наздогнала співака", "Що сталося з цим актором",
      "Джигурду настигла карма", "Что стало с этим актёром",
      "Was ist aus diesem Star geworden?", "Absturz eines Stars",
    ],
    "drama.creators": [
      "The drama between these YouTubers explained", "Exposing a famous creator", "His apology video is worse", "The feud that ended a channel",
      "Скандал між блогерами: всі деталі", "Викриття відомого блогера",
      "Скандал между блогерами", "Разоблачение известного блогера",
      "YouTuber-Drama erklärt", "Der Streit zwischen zwei Influencern",
    ],
    "drama.reactions": [
      "Reacting to the worst takes on the internet", "I watched his video so you don't have to", "Reacting to my haters", "This is the dumbest video ever",
      "Реакція на найгірші відео", "Дивлюся тупі відео підписників",
      "Реакция на худшие видео", "Смотрю бредовые видео",
      "Ich reagiere auf Hater", "Reaktion auf das dümmste Video",
    ],
    "drama.rants": [
      "I'm done with this", "Why everything is getting worse", "This makes me so angry", "Nobody talks about this problem",
      "Мене це дістало", "Чому все стає гірше",
      "Меня это бесит", "Почему всё становится хуже",
      "Es reicht mir", "Warum alles schlechter wird",
    ],
    "clickbait.shock": [
      "You won't believe what happened", "This changes everything", "The USB-C dock problem is out of control: marketing scam", "Shocking truth they hide from you",
      "Ви не повірите що сталося", "Шокуюча правда",
      "Вы не поверите что произошло", "Шокирующая правда о",
      "Du wirst nicht glauben, was passiert", "Die schockierende Wahrheit",
    ],
    "clickbait.rage": [
      "This is why everyone hates them", "They ruined it again", "The most disrespectful thing ever", "Everyone is furious about this",
      "Через це всі їх ненавидять", "Вони знову все зіпсували",
      "Вот почему их все ненавидят", "Они снова всё испортили",
      "Deshalb hassen sie alle", "Alle sind wütend darüber",
    ],
    "clickbait.conspiracy": [
      "What they don't want you to know", "The secret plan behind everything", "Was it all staged?", "The truth about the elites",
      "Що від нас приховують", "Таємний план світової еліти",
      "Что от нас скрывают", "Тайный план мировой элиты",
      "Was man uns verschweigt", "Der geheime Plan der Eliten",
    ],
    "gambling.casino": [
      "Max bet on the slot machine", "I won big at the casino", "Roulette strategy that actually works", "Biggest jackpot ever",
      "Виграв у казино: стрім", "Заносимо в слотах",
      "Занос в казино: стрим", "Огромный выигрыш в слотах",
      "Riesengewinn im Casino", "Slot-Session mit Max-Einsatz",
    ],
    "gambling.crypto": [
      "Bitcoin is about to explode", "This coin will 100x", "I lost everything in crypto", "Trading live: huge profit",
      "Біткоїн злетить: прогноз", "Як я заробив на криптовалюті",
      "Биткоин взлетит: прогноз", "Как я заработал на крипте",
      "Bitcoin explodiert bald", "So habe ich mit Krypto verdient",
    ],
    "gambling.richquick": [
      "How I make 10k a month passively", "Quit your job with this side hustle", "Get rich in 30 days", "The millionaire mindset",
      "Як заробити мільйон за рік", "Пасивний дохід без вкладень",
      "Как заработать миллион за год", "Пассивный доход без вложений",
      "So verdienst du passiv 10.000 Euro", "Reich werden in 30 Tagen",
    ],
    "adult.suggestive": [
      "Bikini try-on haul", "The hottest outfits of the summer", "Lingerie review", "Sexy dance challenge",
      "Примірка купальників", "Найгарячіші образи літа",
      "Примерка купальников", "Самые горячие образы",
      "Bikini-Haul", "Heiße Outfits für den Sommer",
    ],
    "adult.explicit": [
      "18+ uncensored", "Leaked private video", "Adults only: not for kids", "OnlyFans creator interview",
      "18+ без цензури", "Злите приватне відео",
      "18+ без цензуры", "Слитое приватное видео",
      "18+ unzensiert", "Nur für Erwachsene",
    ],
    "spoilers.screen": [
      "The ending explained", "Season finale breakdown", "Who dies in the new episode", "Every twist revealed",
      "Пояснення фіналу серіалу", "Хто помирає в новому сезоні",
      "Объяснение концовки фильма", "Кто умрёт в новом сезоне",
      "Das Ende erklärt", "Staffelfinale: alle Wendungen",
    ],
    "spoilers.games": [
      "The biggest launch in gaming history has one major flaw", "GTA 6 trailer breakdown", "Project Leonida: everything we know", "The final boss and secret ending",
      "GTA 6: все, що відомо", "Секретна кінцівка гри",
      "GTA 6: всё, что известно", "Секретная концовка игры",
      "GTA 6: alles, was wir wissen", "Das geheime Ende des Spiels",
    ],
    "spoilers.sports": [
      "Champions League final highlights", "All goals from last night", "The match result nobody expected", "Post-match analysis",
      "Огляд матчу: всі голи", "Фінал Ліги чемпіонів",
      "Обзор матча: все голы", "Финал Лиги чемпионов",
      "Alle Tore vom Spieltag", "Champions-League-Finale: Highlights",
    ],
    neutral: [
      "My morning routine", "Easy pasta recipe in 15 minutes", "Cozy autumn vlog", "How to learn guitar fast", "iPhone review after one month",
      "Building a shed in the garden", "Learn Python in one hour", "Relaxing piano music", "A day in Tokyo", "Cleaning my fish tank",
      "Best budget laptops this year", "How I organise my desk", "Cat compilation", "Baking sourdough bread", "Hiking in the Alps",
      "Ableton tutorial: making a beat", "Unity game dev log", "Minecraft survival episode 12", "Watercolor for beginners", "Learn German: A1 basics",
      "Мій ранок восени", "Рецепт швидкого борщу", "Подорож до Львова", "Урок гітари для початківців", "Огляд ноутбука",
      "Моё утро осенью", "Рецепт пирога", "Путешествие в Казань", "Урок рисования", "Обзор смартфона",
      "Meine Morgenroutine", "Einfaches Rezept für Pasta", "Fahrradtour durch die Alpen", "Deutsch lernen: Grammatik", "Unser Gartenhaus",
      "Ma routine du matin", "Receta fácil de tortilla", "Receita de bolo de cenoura", "La mia routine del mattino", "Przepis na pierogi",
      "10 everyday decisions to improve your life", "How to be more productive", "Why I switched to a Mac", "Studio tour", "Q&A with subscribers",
    ],
  };
  globalThis.YTV = globalThis.YTV || {};
  globalThis.YTV.SEM_EXEMPLARS = E;
})();
