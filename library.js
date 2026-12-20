// Veil topic library: global topics → specific topics → words, in nine languages.
// Words are base forms (the matcher finds their inflected forms) and the words people actually put in
// titles, slang and names included. "lat" = shared by every Latin-script language (mostly names).
(() => {
  const L = ["en", "de", "fr", "es", "pt", "it", "pl", "uk", "ru"];
  const N = (arr) => Object.fromEntries(L.map((l, i) => [l, arr[i]]));
  const G = (id, names, topics) => ({ id, name: N(names), topics: topics.map((t) => ({ ...t, id: `${id}.${t.id}` })) });
  const T = (id, names, words) => ({ id, name: N(names), words });

  const LIBRARY = [
    G("war", ["War & conflict", "Krieg & Konflikte", "Guerre et conflits", "Guerra y conflictos", "Guerra e conflitos", "Guerra e conflitti", "Wojna i konflikty", "Війна й конфлікти", "Война и конфликты"], [
      T("battles", ["Battles & frontline", "Kämpfe & Front", "Combats et front", "Combates y frente", "Combates e front", "Combattimenti e fronte", "Walki i front", "Бої та фронт", "Бои и фронт"], {
        en: "war, wartime, invasion, frontline, front line, airstrike, air strike, shelling, drone strike, missile strike, counteroffensive, ceasefire, war crimes, casualties, combat footage",
        de: "Krieg, Invasion, Frontlinie, Luftangriff, Beschuss, Drohnenangriff, Raketenangriff, Gegenoffensive, Waffenstillstand, Kriegsverbrechen, Gefecht, Kampfhandlungen, Kriegsgebiet",
        fr: "guerre, invasion, ligne de front, frappe aérienne, bombardement, frappe de drone, frappe de missile, contre-offensive, cessez-le-feu, crimes de guerre, zone de guerre, point de situation",
        es: "guerra, invasión, frente de batalla, bombardeo, ataque aéreo, ataque con drones, ataque con misiles, contraofensiva, alto el fuego, crímenes de guerra, zona de guerra",
        pt: "guerra, invasão, linha de frente, bombardeio, ataque aéreo, ataque de drones, ataque com mísseis, contraofensiva, cessar-fogo, crimes de guerra, zona de guerra",
        it: "guerra, invasione, linea del fronte, bombardamento, raid aereo, attacco aereo, attacco con droni, attacco missilistico, controffensiva, cessate il fuoco, crimini di guerra, zona di guerra, droni russi, al fronte",
        pl: "wojna, inwazja, linia frontu, nalot, ostrzał, atak dronów, atak rakietowy, kontrofensywa, zawieszenie broni, zbrodnie wojenne, działania wojenne, strefa wojny, mapa frontu, raport z frontu",
        uk: "війна, вторгнення, лінія фронту, фронт, обстріл, авіаудар, удар дронів, ракетний удар, ракетна атака, контрнаступ, перемир'я, воєнні злочини, бойові дії, масований удар, масована атака, наслідки удару, удари по, приліт, шахеди",
        ru: "война, вторжение, линия фронта, фронт, обстрел, авиаудар, удар дронов, ракетный удар, ракетная атака, контрнаступление, перемирие, военные преступления, боевые действия, СВО, спецоперация, сводки, удар по НПЗ, прилёт",
      }),
      T("military", ["Army & weapons", "Armee & Waffen", "Armée et armes", "Ejército y armas", "Exército e armas", "Esercito e armi", "Armia i broń", "Армія та зброя", "Армия и оружие"], {
        en: "army, soldier, troops, military, artillery, missile, kamikaze drone, Shahed, HIMARS, fighter jet, warship, mobilization, conscription, mercenary, Wagner Group",
        de: "Armee, Bundeswehr, Soldat, Truppen, Militär, Artillerie, Marschflugkörper, Kamikaze-Drohne, Shahed, HIMARS, Kampfjet, Panzer, Kriegsschiff, Mobilmachung, Wehrpflicht, Söldner, Wagner-Gruppe",
        fr: "armée, soldat, troupes, militaire, artillerie, missile, drone kamikaze, Shahed, HIMARS, avion de chasse, navire de guerre, mobilisation, conscription, mercenaire, groupe Wagner",
        es: "ejército, soldado, tropas, militar, artillería, misil, dron kamikaze, Shahed, HIMARS, avión de combate, buque de guerra, movilización, reclutamiento, mercenario, Grupo Wagner",
        pt: "exército, soldado, tropas, militar, artilharia, míssil, drone kamikaze, Shahed, HIMARS, avião de caça, navio de guerra, mobilização, alistamento, mercenário, Grupo Wagner",
        it: "esercito, soldato, truppe, militare, artiglieria, missile, drone kamikaze, Shahed, HIMARS, aereo da caccia, nave da guerra, mobilitazione, leva obbligatoria, mercenario, Gruppo Wagner",
        pl: "armia, wojsko, żołnierz, wojskowy, artyleria, pocisk, dron kamikaze, Shahed, HIMARS, myśliwiec, okręt wojenny, mobilizacja, pobór, najemnik, Grupa Wagnera",
        uk: "армія, ЗСУ, військові, солдат, військо, артилерія, ракета, дрон-камікадзе, Шахед, HIMARS, винищувач, військовий корабель, мобілізація, ТЦК, найманець, ПВК Вагнер, Шторм Z, зетник, зетники, мобік, мобілізований, СВО, вагнерівець, ГУР",
        ru: "армия, ВСУ, военные, солдат, войска, артиллерия, ракета, дрон-камикадзе, Шахед, HIMARS, истребитель, военный корабль, мобилизация, военкомат, наёмник, ЧВК Вагнер, Шторм Z, зетник, зетники, мобик, мобилизованный, СВО, вагнеровец",
      }),
      T("ukraine", ["Russia & Ukraine", "Russland & Ukraine", "Russie et Ukraine", "Rusia y Ucrania", "Rússia e Ucrânia", "Russia e Ucraina", "Rosja i Ukraina", "Росія та Україна", "Россия и Украина"], {
        en: "Ukraine, Russia, Putin, Zelensky, Kremlin, Kyiv, Donbas, Crimea, Bakhmut, Avdiivka, Pokrovsk, Kharkiv, Kherson, Zaporizhzhia, Mariupol, Kursk, Prigozhin, peace talks",
        de: "Ukraine, Russland, Putin, Selenskyj, Kreml, Kiew, Kyjiw, Donbass, Krim, Bachmut, Awdijiwka, Pokrowsk, Charkiw, Cherson, Saporischschja, Mariupol, Kursk, Prigoschin, Friedensverhandlungen, Verhandlungen",
        fr: "Ukraine, Russie, Poutine, Zelensky, Kremlin, Kiev, Kyiv, Donbass, Crimée, Bakhmout, Avdiïvka, Pokrovsk, Kharkiv, Kherson, Zaporijia, Marioupol, Koursk, Prigojine",
        es: "Ucrania, Rusia, Putin, Zelenski, Kremlin, Kiev, Donbás, Crimea, Bajmut, Avdiivka, Pokrovsk, Járkov, Jersón, Zaporiyia, Mariúpol, Kursk, Prigozhin, negociaciones de paz",
        pt: "Ucrânia, Rússia, Putin, Zelensky, Kremlin, Kiev, Donbass, Crimeia, Bakhmut, Avdiivka, Pokrovsk, Kharkiv, Kherson, Zaporizhzhia, Mariupol, Kursk, Prigozhin",
        it: "Ucraina, Russia, Putin, Zelensky, Cremlino, Kiev, Donbass, Crimea, Bakhmut, Avdiivka, Pokrovsk, Kharkiv, Kherson, Zaporizhzhia, Mariupol, Kursk, Prigozhin, negoziati di pace",
        pl: "Ukraina, Rosja, Putin, Zełenski, Kreml, Kijów, Donbas, Krym, Bachmut, Awdijiwka, Pokrowsk, Charków, Chersoń, Zaporoże, Mariupol, Kursk, Prigożyn, rozmowy pokojowe",
        uk: "Україна, Росія, Путін, Зеленський, Кремль, Київ, Донбас, Крим, Бахмут, Авдіївка, Покровськ, Харків, Херсон, Запоріжжя, Маріуполь, Курськ, Пригожин, рашисти, окупанти, мирні переговори, переговори з росією",
        ru: "Украина, Россия, Путин, Зеленский, Кремль, Киев, Донбасс, Крым, Бахмут, Авдеевка, Покровск, Харьков, Херсон, Запорожье, Мариуполь, Курск, Пригожин, мирные переговоры",
      }),
      T("mideast", ["Israel & Middle East", "Israel & Nahost", "Israël et Proche-Orient", "Israel y Oriente Medio", "Israel e Oriente Médio", "Israele e Medio Oriente", "Izrael i Bliski Wschód", "Ізраїль і Близький Схід", "Израиль и Ближний Восток"], {
        en: "Israel, Gaza, Hamas, Hezbollah, IDF, Netanyahu, West Bank, Rafah, Iran, Houthis, Lebanon, Tel Aviv, hostages, Palestine, intifada, Israeli strikes",
        de: "Israel, Gaza, Hamas, Hisbollah, IDF, Netanjahu, Westjordanland, Rafah, Iran, Huthi, Libanon, Tel Aviv, Geiseln, Palästina, Intifada, Nahostkonflikt, Nahost",
        fr: "Israël, Gaza, Hamas, Hezbollah, Tsahal, Netanyahou, Cisjordanie, Rafah, Iran, Houthis, Liban, Tel-Aviv, otages, Palestine, intifada, Proche-Orient, Moyen-Orient, frappes",
        es: "Israel, Gaza, Hamás, Hezbolá, FDI, Netanyahu, Cisjordania, Rafah, Irán, hutíes, Líbano, Tel Aviv, rehenes, Palestina, intifada, Medio Oriente, Oriente Medio",
        pt: "Israel, Gaza, Hamas, Hezbollah, FDI, Netanyahu, Cisjordânia, Rafah, Irã, houthis, Líbano, Tel Aviv, reféns, Palestina, intifada, Oriente Médio",
        it: "Israele, Gaza, Hamas, Hezbollah, IDF, Netanyahu, Cisgiordania, Rafah, Iran, Houthi, Libano, Tel Aviv, ostaggi, Palestina, intifada, Medio Oriente",
        pl: "Izrael, Strefa Gazy, Gaza, Hamas, Hezbollah, Netanjahu, Zachodni Brzeg, Rafah, Iran, Huti, Liban, Tel Awiw, zakładnicy, Palestyna, intifada, Bliski Wschód",
        uk: "Ізраїль, Газа, Сектор Гази, ХАМАС, Хезболла, ЦАХАЛ, Нетаньягу, Західний берег, Рафах, Іран, хусити, Ліван, Тель-Авів, заручники, Палестина, Близький Схід",
        ru: "Израиль, Газа, Сектор Газа, ХАМАС, Хезболла, ЦАХАЛ, Нетаньяху, Западный берег, Рафах, Иран, хуситы, Ливан, Тель-Авив, заложники, Палестина",
      }),
      T("terror", ["Terror attacks", "Terroranschläge", "Attentats", "Atentados", "Atentados", "Attentati", "Zamachy terrorystyczne", "Теракти", "Теракты"], {
        en: "terror attack, terrorist, terrorism, ISIS, Islamic State, Al-Qaeda, Taliban, suicide bomber, car bomb, hostage crisis, jihadist, extremist, bomb threat",
        de: "Terroranschlag, Anschlag, Terrorist, Terrorismus, Islamischer Staat, IS-Terror, al-Qaida, Taliban, Selbstmordattentäter, Autobombe, Geiselnahme, Dschihadist, Extremist, Bombendrohung, Terror in, Anschlag verhindert",
        fr: "attentat, terroriste, terrorisme, Daech, État islamique, Al-Qaïda, talibans, attentat-suicide, voiture piégée, prise d'otages, djihadiste, extrémiste, alerte à la bombe",
        es: "atentado, terrorista, terrorismo, ISIS, Estado Islámico, Al Qaeda, talibanes, terrorista suicida, coche bomba, toma de rehenes, yihadista, extremista, amenaza de bomba",
        pt: "atentado, terrorista, terrorismo, ISIS, Estado Islâmico, Al-Qaeda, talibã, homem-bomba, carro-bomba, sequestro de reféns, jihadista, extremista, ameaça de bomba",
        it: "attentato, terrorista, terrorismo, ISIS, Stato Islamico, Al Qaeda, talebani, kamikaze, autobomba, presa di ostaggi, jihadista, estremista, allarme bomba",
        pl: "zamach, terrorysta, terroryzm, ISIS, Państwo Islamskie, Al-Kaida, talibowie, zamachowiec samobójca, samochód pułapka, branie zakładników, dżihadysta, ekstremista, alarm bombowy",
        uk: "теракт, терорист, тероризм, ІДІЛ, Ісламська держава, Аль-Каїда, таліби, смертник, замінований автомобіль, захоплення заручників, джихадист, екстреміст, мінування, терористична атака",
        ru: "теракт, террорист, терроризм, ИГИЛ, Исламское государство, Аль-Каида, талибы, смертник, заминированный автомобиль, захват заложников, джихадист, экстремист, минирование, Крокус",
      }),
    ]),

    G("politics", ["Politics", "Politik", "Politique", "Política", "Política", "Politica", "Polityka", "Політика", "Политика"], [
      T("elections", ["Elections", "Wahlen", "Élections", "Elecciones", "Eleições", "Elezioni", "Wybory", "Вибори", "Выборы"], {
        en: "election, vote, voting, voters, polls, ballot, candidate, election campaign, presidential debate, referendum, runoff, exit poll, electoral, swing states, midterms",
        de: "Wahl, Wahlen, Bundestagswahl, Landtagswahl, Wahlkampf, Kandidat, Umfrage, Stimmzettel, Wähler, TV-Duell, Volksentscheid, Stichwahl, Hochrechnung, Wahlergebnis, Wahlumfrage, Sonntagsfrage",
        fr: "élection, vote, électeurs, sondage, bulletin de vote, candidat, campagne électorale, débat présidentiel, référendum, second tour, présidentielle, législatives",
        es: "elecciones, votación, votar, votantes, encuesta, papeleta, candidato, campaña electoral, debate presidencial, referéndum, segunda vuelta, comicios, resultados electorales, elecciones generales",
        pt: "eleição, votação, votar, eleitores, pesquisa eleitoral, urna, candidato, campanha eleitoral, debate presidencial, referendo, segundo turno, apuração",
        it: "elezioni, voto, votare, elettori, sondaggio, scheda elettorale, candidato, campagna elettorale, dibattito elettorale, referendum, ballottaggio, exit poll, legge elettorale, risultati elezioni",
        pl: "wybory, głosowanie, wyborcy, sondaż, karta do głosowania, kandydat, kampania wyborcza, debata prezydencka, referendum, druga tura, frekwencja, wyniki wyborów",
        uk: "вибори, голосування, виборці, опитування, бюлетень, кандидат, передвиборча кампанія, дебати, референдум, другий тур, ЦВК",
        ru: "выборы, голосование, избиратели, опрос, бюллетень, кандидат, предвыборная кампания, дебаты, референдум, второй тур, ЦИК, итоги выборов",
      }),
      T("people", ["Politicians", "Politiker", "Personnalités politiques", "Políticos", "Políticos", "Politici", "Politycy", "Політики", "Политики"], {
        lat: "Trump, Biden, Kamala Harris, JD Vance, Obama, Macron, Le Pen, Merz, Scholz, Weidel, Meloni, Orbán, Tusk, Erdoğan, Xi Jinping, Starmer, Milei, Lula, Bolsonaro",
        en: "Lukashenko, Navalny, Farage, JD Vance",
        de: "Lukaschenko, Nawalny, Söder, Habeck, Alice Weidel, Friedrich Merz, Olaf Scholz, Sommerinterview",
        fr: "Loukachenko, Navalny, Bardella, Mélenchon, Marine Le Pen, Jordan Bardella, Emmanuel Macron",
        es: "Lukashenko, Navalni, Pedro Sánchez, Feijóo, Abascal",
        pt: "Lukashenko, Navalny, Alexandre de Moraes, Flávio Bolsonaro",
        it: "Lukashenko, Navalny, Salvini, Schlein, Giorgia Meloni, Elly Schlein, Matteo Salvini",
        pl: "Łukaszenka, Nawalny, Kaczyński, Nawrocki, Trzaskowski, Jarosław Kaczyński, Donald Tusk, Karol Nawrocki",
        uk: "Трамп, Байден, Камала Гарріс, Венс, Обама, Макрон, Ле Пен, Мерц, Шольц, Вайдель, Мелоні, Орбан, Туск, Ердоган, Лукашенко, Сі Цзіньпін, Стармер, Мілей, Лула, Болсонару, Навальний, Буданов, Залужний",
        ru: "Трамп, Байден, Камала Харрис, Вэнс, Обама, Макрон, Ле Пен, Мерц, Шольц, Вайдель, Мелони, Орбан, Туск, Эрдоган, Лукашенко, Си Цзиньпин, Стармер, Милей, Лула, Болсонару, Навальный",
      }),
      T("parties", ["Parties & ideologies", "Parteien & Ideologien", "Partis et idéologies", "Partidos e ideologías", "Partidos e ideologias", "Partiti e ideologie", "Partie i ideologie", "Партії та ідеології", "Партии и идеологии"], {
        en: "left-wing, right-wing, far right, far left, MAGA, woke, liberals, conservatives, leftist, socialism, communism, fascism, populist, Republicans, Democrats, GOP, Brexit",
        de: "linksextrem, rechtsextrem, Rechtsruck, AfD, CDU, CSU, SPD, die Grünen, FDP, BSW, Linkspartei, Querdenker, Populismus, Faschismus, Kommunismus, woke, Parteitag",
        fr: "extrême gauche, extrême droite, Rassemblement national, RN, La France insoumise, LFI, Les Républicains, wokisme, woke, fascisme, communisme, populisme, macronistes, Parti socialiste",
        es: "extrema derecha, extrema izquierda, ultraderecha, izquierda radical, Vox, PSOE, Partido Popular, woke, fascismo, comunismo, populismo, kirchnerismo, peronismo, PP",
        pt: "extrema direita, extrema esquerda, bolsonarista, petista, centrão, woke, fascismo, comunismo, populismo, esquerdista, direitista",
        it: "estrema destra, estrema sinistra, Fratelli d'Italia, Movimento 5 Stelle, leghisti, sovranisti, fascismo, comunismo, populismo, woke, Partito Democratico",
        pl: "PiS, Platforma Obywatelska, Konfederacja, Lewica, prawica, skrajna prawica, faszyzm, komunizm, populizm, lewactwo",
        uk: "ультраправі, ультраліві, ліберали, консерватори, комуністи, фашизм, популізм, Слуга народу, Європейська солідарність, Партія регіонів",
        ru: "ультраправые, ультралевые, либералы, консерваторы, коммунисты, фашизм, популизм, Единая Россия, ЛДПР, КПРФ, оппозиция, Жириновский",
      }),
      T("protests", ["Protests & unrest", "Proteste & Unruhen", "Manifestations et troubles", "Protestas y disturbios", "Protestos e distúrbios", "Proteste e disordini", "Protesty i zamieszki", "Протести та заворушення", "Протесты и беспорядки"], {
        en: "protest, protesters, riot, demonstration, military coup, coup attempt, uprising, unrest, martial law, tear gas, clashes with police, civil war, insurrection, march against",
        de: "Protest, Demonstration, Krawalle, Ausschreitungen, Putsch, Putschversuch, Aufstand, Unruhen, Kriegsrecht, Tränengas, Bürgerkrieg, Massenproteste, Bauernprotest, Demo gegen, Klimaaktivisten",
        fr: "manifestation, manifestants, émeutes, coup d'État, soulèvement, troubles, loi martiale, gaz lacrymogène, affrontements, guerre civile, gilets jaunes, révolte, grève",
        es: "protesta, manifestantes, disturbios, golpe de Estado, levantamiento, ley marcial, gases lacrimógenos, enfrentamientos, guerra civil, revuelta, estallido social, huelga general, manifestación",
        pt: "protesto, manifestantes, tumulto, golpe de Estado, levante, lei marcial, gás lacrimogêneo, confronto, guerra civil, revolta, atos antidemocráticos, greve dos caminhoneiros, manifestação",
        it: "protesta, manifestanti, scontri, colpo di Stato, rivolta, disordini, legge marziale, lacrimogeni, guerra civile, insurrezione, corteo, sciopero generale, in piazza, manifestazione",
        pl: "protest, protestujący, zamieszki, demonstracja, zamach stanu, powstanie, stan wojenny, gaz łzawiący, starcia, wojna domowa, rewolucja, Marsz Niepodległości, strajk kobiet",
        uk: "протест, протестувальники, мітинг, заворушення, державний переворот, повстання, воєнний стан, сльозогінний газ, сутички, громадянська війна, Майдан, акція протесту",
        ru: "протест, протестующие, митинг, беспорядки, государственный переворот, восстание, военное положение, слезоточивый газ, столкновения, гражданская война, Майдан, массовые задержания",
      }),
      T("government", ["Government & world affairs", "Regierung & Weltgeschehen", "Gouvernement et actualité", "Gobierno y actualidad", "Governo e mundo", "Governo e attualità", "Rząd i świat", "Уряд і світ", "Правительство и мир"], {
        en: "government, parliament, president, prime minister, Congress, Senate, White House, sanctions, tariffs, immigration, NATO, European Union, United Nations, impeachment, politics, political, press briefing",
        de: "Regierung, Bundesregierung, Bundestag, Kanzler, Bundeskanzler, Präsident, Minister, Sanktionen, Zölle, Migration, Abschiebung, NATO, EU-Kommission, UNO, Politik, politisch, Ampel",
        fr: "gouvernement, Assemblée nationale, président, Premier ministre, ministre, Sénat, Élysée, sanctions, droits de douane, immigration, OTAN, Union européenne, ONU, dissolution, politique, réforme des retraites",
        es: "gobierno, Congreso, presidente, primer ministro, ministro, Senado, Casa Blanca, sanciones, aranceles, inmigración, OTAN, Unión Europea, ONU, moción de censura, política, político",
        pt: "governo, Congresso, presidente, ministro, Senado, Câmara dos Deputados, STF, Planalto, sanções, tarifas, imigração, OTAN, União Europeia, ONU, impeachment, política, político, governo federal",
        it: "governo, Parlamento, presidente, premier, ministro, Senato, Palazzo Chigi, sanzioni, dazi, immigrazione, NATO, Unione Europea, ONU, crisi di governo, politica, politico",
        pl: "rząd, Sejm, Senat, prezydent, premier, minister, sankcje, cła, imigracja, NATO, Unia Europejska, ONZ, Pałac Prezydencki, polityka, polityczny, posiedzenie Sejmu",
        uk: "уряд, Верховна Рада, президент, прем'єр-міністр, міністр, Конгрес, санкції, мита, імміграція, НАТО, Євросоюз, ООН, імпічмент, Офіс президента, політика, політичний, пленарне засідання",
        ru: "правительство, Госдума, президент, премьер-министр, министр, Конгресс, санкции, пошлины, иммиграция, НАТО, Евросоюз, ООН, импичмент, Совбез, политика, политический",
      }),
    ]),

    G("crime", ["Crime & violence", "Kriminalität & Gewalt", "Crime et violence", "Crimen y violencia", "Crime e violência", "Crimine e violenza", "Przestępczość i przemoc", "Злочини та насильство", "Преступность и насилие"], [
      T("truecrime", ["True crime", "True Crime", "Faits divers", "Crímenes reales", "Crimes reais", "Cronaca nera", "Kryminalne historie", "Тру-крайм", "Тру-крайм"], {
        en: "true crime, murder, murderer, serial killer, homicide, cold case, missing person, kidnapping, abduction, crime scene, body found, manhunt, death row, interrogation, unsolved",
        de: "True Crime, Mord, Mörder, Serienmörder, Tötungsdelikt, Cold Case, vermisst, Entführung, Tatort, Leiche*, Fahndung, Verhör, lebenslang, Femizid, Mordfall",
        fr: "faits divers, meurtre, meurtrier, tueur en série, homicide, affaire non résolue, disparition, enlèvement, scène de crime, corps retrouvé, interrogatoire, féminicide, assassinat, Faites entrer l'accusé, affaire criminelle",
        es: "crimen, asesinato, asesino, asesino en serie, homicidio, caso sin resolver, desaparecida, secuestro, escena del crimen, cuerpo encontrado, interrogatorio, feminicidio, sicario",
        pt: "crime, assassinato, assassino, serial killer, homicídio, caso arquivado, desaparecida, sequestro, cena do crime, corpo encontrado, interrogatório, feminicídio, latrocínio, caso criminal",
        it: "cronaca nera, omicidio, assassino, serial killer, delitto, caso irrisolto, scomparsa, rapimento, scena del crimine, cadavere, interrogatorio, femminicidio, ergastolo",
        pl: "zbrodnia, morderstwo, morderca, seryjny morderca, zabójstwo, zabójca, zaginięcie, porwanie, miejsce zbrodni, znaleziono ciało, przesłuchanie, dożywocie, nierozwiązana zagadka, seryjni mordercy",
        uk: "тру-крайм, вбивство, вбивця, серійний вбивця, зникнення, викрадення, місце злочину, знайшли тіло, допит, довічне, фемінцид, маніяк",
        ru: "тру-крайм, убийство, убийца, серийный убийца, пропажа, похищение, место преступления, нашли тело, допрос, пожизненное, маньяк, расследование, тру крайм, загадочное убийство",
      }),
      T("violence", ["Shootings & violence", "Schießereien & Gewalt", "Fusillades et violence", "Tiroteos y violencia", "Tiroteios e violência", "Sparatorie e violenza", "Strzelaniny i przemoc", "Стрілянина та насильство", "Стрельба и насилие"], {
        en: "mass shooting, school shooting, shot dead, gunman, stabbing, stabbed, knife attack, assault, beaten, violence, brutal attack, road rage, street fight, gore",
        de: "Schießerei, Amoklauf, Amokläufer, erschossen, Messerangriff, Messerstecherei, niedergestochen, Körperverletzung, Gewalt, Prügelei, Schlägerei, Gewalttat, Messerattacke, Schüsse",
        fr: "fusillade, tuerie, abattu, tireur, coups de couteau, attaque au couteau, agression, roué de coups, violence, règlement de comptes, rixe, bagarre",
        es: "tiroteo, balacera, masacre, abatido, pistolero, apuñalado, ataque con cuchillo, agresión, golpiza, violencia, pelea callejera, balazo, apuñalamiento",
        pt: "tiroteio, chacina, baleado, atirador, esfaqueado, ataque a faca, agressão, espancado, violência, briga de rua, bala perdida, troca de tiros",
        it: "sparatoria, strage, accoltellato, accoltellamento, aggressione, pestaggio, violenza, rissa, sparato, ucciso",
        pl: "strzelanina, masakra, zastrzelony, napastnik, dźgnięty nożem, atak nożownika, napaść, pobicie, przemoc, bójka, nożownik",
        uk: "стрілянина, розстріл, застрелили, стрілок, ножове поранення, напад з ножем, напад, побиття, насильство, бійка, різанина",
        ru: "стрельба, расстрел, застрелили, стрелок, ножевое ранение, нападение с ножом, нападение, избиение, насилие, драка, поножовщина, резня, напал на",
      }),
      T("police", ["Police & gangs", "Polizei & Banden", "Police et gangs", "Policía y pandillas", "Polícia e facções", "Polizia e mafia", "Policja i gangi", "Поліція та банди", "Полиция и банды"], {
        en: "police, cops, arrested, arrest, bodycam, police chase, prison, jail, gang, cartel, mafia, drug bust, SWAT, inmate, traffic stop",
        de: "Polizei, Polizeieinsatz, festgenommen, Festnahme, Bodycam, Verfolgungsjagd, Gefängnis, Knast, Clankriminalität, Kartell, Mafia, Razzia, Hells Angels, Razzia gegen",
        fr: "police, flics, interpellé, arrestation, garde à vue, course-poursuite, prison, gang, cartel, mafia, trafic de drogue, détenu, interpellation",
        es: "policía, arrestado, detenido, detención, persecución policial, cárcel, prisión, pandilla, cártel, narco, mafia, redada, recluso, narcotráfico, operación policial",
        pt: "polícia, preso, prisão, perseguição policial, cadeia, facção, PCC, Comando Vermelho, milícia, tráfico, operação policial, detento, BOPE, tráfico de drogas, Polícia Federal",
        it: "polizia, carabinieri, arrestato, arresto, inseguimento, carcere, prigione, gang, mafia, camorra, ndrangheta, narcotraffico, blitz, spaccio di droga",
        pl: "policja, aresztowany, zatrzymany, aresztowanie, pościg policyjny, więzienie, gang, kartel, mafia, przemyt narkotyków, nalot policji, osadzony, pijany kierowca",
        uk: "поліція, затримали, затримання, арешт, погоня, в'язниця, тюрма, банда, картель, мафія, наркотики, обшук, СБУ, НАБУ, ДБР",
        ru: "полиция, задержали, задержание, арест, погоня, тюрьма, СИЗО, банда, картель, мафия, наркотики, обыск, ОМОН, ФСБ",
      }),
    ]),

    G("tragedy", ["Disasters & tragedy", "Katastrophen & Unglücke", "Catastrophes et drames", "Desastres y tragedias", "Desastres e tragédias", "Disastri e tragedie", "Katastrofy i tragedie", "Катастрофи та трагедії", "Катастрофы и трагедии"], [
      T("disasters", ["Natural disasters", "Naturkatastrophen", "Catastrophes naturelles", "Desastres naturales", "Desastres naturais", "Disastri naturali", "Klęski żywiołowe", "Стихійні лиха", "Стихийные бедствия"], {
        en: "earthquake, tsunami, hurricane, tornado, flood, flooding, wildfire, volcanic eruption, landslide, typhoon, cyclone, avalanche, heatwave, natural disaster",
        de: "Erdbeben, Tsunami, Hurrikan, Tornado, Hochwasser, Überschwemmung, Flut, Waldbrand, Vulkanausbruch, Erdrutsch, Taifun, Lawine, Hitzewelle, Unwetter, Naturkatastrophe, Katastrophe",
        fr: "séisme, tremblement de terre, tsunami, ouragan, tornade, inondation, crue, incendie de forêt, feu de forêt, éruption volcanique, glissement de terrain, typhon, avalanche, canicule, catastrophe naturelle, bilan humain, inondations",
        es: "terremoto, sismo, tsunami, huracán, tornado, inundación, incendio forestal, erupción volcánica, deslizamiento de tierra, tifón, avalancha, ola de calor, desastre natural, DANA",
        pt: "terremoto, tsunami, furacão, tornado, enchente, inundação, incêndio florestal, queimada, erupção vulcânica, deslizamento de terra, tufão, avalanche, onda de calor, desastre natural",
        it: "terremoto, sisma, tsunami, uragano, tornado, alluvione, inondazione, incendio boschivo, eruzione, frana, tifone, valanga, ondata di calore, maltempo, disastro naturale",
        pl: "trzęsienie ziemi, tsunami, huragan, tornado, powódź, pożar lasu, erupcja wulkanu, osuwisko, tajfun, lawina, fala upałów, nawałnica, klęska żywiołowa",
        uk: "землетрус, цунамі, ураган, торнадо, повінь, лісова пожежа, виверження вулкана, зсув, тайфун, лавина, спека, буревій, стихійне лихо, зникли безвісти",
        ru: "землетрясение, цунами, ураган, торнадо, наводнение, лесной пожар, извержение вулкана, оползень, тайфун, лавина, аномальная жара, паводок, стихийное бедствие",
      }),
      T("accidents", ["Accidents & crashes", "Unfälle & Abstürze", "Accidents", "Accidentes", "Acidentes", "Incidenti", "Wypadki i katastrofy", "Аварії та катастрофи", "Аварии и катастрофы"], {
        en: "accident, car crash, plane crash, helicopter crash, train derailment, collision, explosion, fatal accident, dashcam, near miss, shipwreck, sinking, building collapse, derailment",
        de: "Unfall, Autounfall, Flugzeugabsturz, Hubschrauberabsturz, Zugunglück, Entgleisung, Zusammenstoß, Explosion, tödlicher Unfall, Dashcam, Schiffsunglück, Einsturz, Massenkarambolage, Absturz, Mayday",
        fr: "accident, accident de voiture, crash d'avion, déraillement, collision, explosion, accident mortel, dashcam, naufrage, effondrement, carambolage, accident de train",
        es: "accidente, accidente de tráfico, choque, accidente aéreo, descarrilamiento, colisión, explosión, accidente mortal, naufragio, derrumbe, choque múltiple, accidente de tren, accidente ferroviario",
        pt: "acidente, acidente de carro, batida, queda de avião, acidente aéreo, descarrilamento, colisão, explosão, acidente fatal, naufrágio, desabamento, engavetamento, acidente grave",
        it: "incidente, incidente stradale, schianto, incidente aereo, deragliamento, scontro frontale, esplosione, incidente mortale, naufragio, crollo, maxi tamponamento, incidente ferroviario, disastro aereo",
        pl: "wypadek, wypadek samochodowy, katastrofa lotnicza, katastrofa kolejowa, wykolejenie, zderzenie, wybuch, eksplozja, śmiertelny wypadek, wideorejestrator, zatonięcie, zawalenie, karambol",
        uk: "ДТП, аварія, авіакатастрофа, катастрофа, сходження з рейок, зіткнення, вибух, смертельна аварія, відеореєстратор, затонув, обвал, авіааварія",
        ru: "ДТП, авария, авиакатастрофа, катастрофа, сход с рельсов, столкновение, взрыв, смертельное ДТП, видеорегистратор, затонул, обрушение, крушение",
      }),
      T("death", ["Death & loss", "Tod & Verlust", "Décès et deuil", "Muerte y duelo", "Morte e luto", "Morte e lutto", "Śmierć i żałoba", "Смерть і втрата", "Смерть и утрата"], {
        en: "death, died, dies, passed away, funeral, RIP, tragic death, killed, victims, death toll, suicide, overdose, last moments, tragedy",
        de: "Tod, tot, gestorben, stirbt, verstorben, Beerdigung, Trauerfeier, RIP, tragischer Tod, getötet, Todesopfer, Suizid, Überdosis, Tragödie, Trauer um, Abschied von",
        fr: "mort, décès, décédé, meurt, obsèques, funérailles, RIP, mort tragique, tué, victimes, suicide, overdose, tragédie, hommage",
        es: "muerte, murió, muere, fallecido, falleció, funeral, velorio, QEPD, DEP, muerte trágica, asesinado, víctimas, suicidio, sobredosis, tragedia",
        pt: "morte, morreu, morre, faleceu, falecimento, velório, enterro, luto, RIP, morte trágica, vítimas, suicídio, overdose, tragédia, morre aos",
        it: "morte, morto, muore, deceduto, funerale, lutto, RIP, morte tragica, vittime, suicidio, overdose, tragedia, addio a",
        pl: "śmierć, nie żyje, zmarł, zmarła, umarł, pogrzeb, żałoba, RIP, tragiczna śmierć, ofiary, samobójstwo, przedawkowanie, tragedia",
        uk: "смерть, помер, померла, загинув, загинула, похорон, прощання, RIP, трагічна смерть, жертви, самогубство, передозування, трагедія",
        ru: "смерть, умер, умерла, скончался, погиб, похороны, прощание, RIP, трагическая смерть, жертвы, самоубийство, передозировка, трагедия",
      }),
      T("health", ["Disease & outbreaks", "Krankheiten & Seuchen", "Maladies et épidémies", "Enfermedades y epidemias", "Doenças e epidemias", "Malattie ed epidemie", "Choroby i epidemie", "Хвороби та епідемії", "Болезни и эпидемии"], {
        en: "cancer, pandemic, epidemic, outbreak, virus, COVID, coronavirus, bird flu, measles, mpox, Ebola, lockdown, vaccine, terminal illness, depression, anxiety, burnout, mental health, panic attacks, diagnosis",
        de: "Krebs, Pandemie, Epidemie, Ausbruch, Virus, Corona, Covid, Vogelgrippe, Masern, Affenpocken, Ebola, Lockdown, Impfung, unheilbar, Depression, Angststörung, Burnout, psychische Gesundheit, Panikattacken",
        fr: "cancer, pandémie, épidémie, virus, Covid, coronavirus, grippe aviaire, rougeole, variole du singe, Ebola, confinement, vaccin, maladie incurable, dépression, anxiété, burn-out, santé mentale, crises de panique, post-partum",
        es: "cáncer, pandemia, epidemia, brote, virus, COVID, coronavirus, gripe aviar, sarampión, viruela del mono, ébola, confinamiento, vacuna, enfermedad terminal, depresión, ansiedad, burnout, salud mental, ataques de pánico",
        pt: "câncer, pandemia, epidemia, surto, vírus, covid, coronavírus, gripe aviária, sarampo, varíola dos macacos, ebola, lockdown, vacina, doença terminal, dengue, depressão, ansiedade, burnout, saúde mental, ataques de pânico",
        it: "cancro, tumore, pandemia, epidemia, focolaio, virus, Covid, coronavirus, influenza aviaria, morbillo, vaiolo delle scimmie, Ebola, lockdown, vaccino, malattia terminale, depressione, ansia, burnout, salute mentale, attacchi di panico",
        pl: "nowotwór, pandemia, epidemia, wirus, COVID, koronawirus, ptasia grypa, małpia ospa, ebola, lockdown, szczepionka, nieuleczalna choroba, depresja, lęk, wypalenie, zdrowie psychiczne, ataki paniki, nerwica, nerwica natręctw",
        uk: "рак, онкологія, пандемія, епідемія, спалах, вірус, ковід, коронавірус, пташиний грип, кір, мавпяча віспа, Ебола, локдаун, вакцина, невиліковна хвороба, депресія, тривожність, вигорання, психічне здоров'я, панічні атаки",
        ru: "рак, онкология, пандемия, эпидемия, вирус, ковид, коронавирус, птичий грипп, корь, оспа обезьян, Эбола, локдаун, вакцина, неизлечимая болезнь, депрессия, тревожность, выгорание, психическое здоровье, панические атаки, эмоциональное выгорание",
      }),
    ]),

    G("celebrity", ["Celebrity & gossip", "Promis & Klatsch", "Célébrités et potins", "Famosos y cotilleos", "Famosos e fofocas", "Vip e gossip", "Celebryci i plotki", "Зірки та плітки", "Звёзды и сплетни"], [
      T("gossip", ["Gossip & scandals", "Klatsch & Skandale", "Potins et scandales", "Cotilleos y escándalos", "Fofocas e escândalos", "Gossip e scandali", "Plotki i skandale", "Плітки та скандали", "Сплетни и скандалы"], {
        en: "gossip, scandal, rumors, rumours, affair, cheating, divorce, breakup, dating rumors, paparazzi, baby bump, celebrity news, spill the tea",
        de: "Klatsch, Tratsch, Skandal, Gerüchte, Affäre, fremdgehen, Trennung, Scheidung, Liebes-Aus, Paparazzi, Babybauch, Promi-News, getrennt",
        fr: "potins, ragots, scandale, rumeurs, liaison, tromperie, infidélité, divorce, rupture, séparation, paparazzi",
        es: "cotilleo, chisme, escándalo, rumores, infidelidad, cuernos, divorcio, ruptura, separación, paparazzi, embarazo, prensa rosa, salseo",
        pt: "fofoca, escândalo, boatos, traição, chifre, divórcio, término, separação, paparazzi, gravidez, affair",
        it: "gossip, pettegolezzi, scandalo, tradimento, divorzio, rottura, separazione, paparazzi, flirt, incinta, crisi di coppia",
        pl: "plotki, skandal, romans, zdrada, rozwód, rozstanie, paparazzi, ciąża, afera, Pudelek",
        uk: "плітки, скандал, чутки, роман, зрада, розлучення, розрив, папараці, вагітність, зіркові новини",
        ru: "сплетни, скандал, слухи, роман, измена, развод, расставание, папарацци, беременность",
      }),
      T("royals", ["Royals", "Royals & Adel", "Familles royales", "Realeza", "Realeza", "Reali", "Rodziny królewskie", "Королівські родини", "Королевские семьи"], {
        en: "royal family, royals, King Charles, Prince Harry, Meghan Markle, Kate Middleton, Princess of Wales, Prince William, Buckingham Palace, Queen Camilla, monarchy, Camilla, Harry and Meghan",
        de: "Königshaus, Royals, König Charles, Prinz Harry, Herzogin Meghan, Prinzessin Kate, Prinz William, Buckingham-Palast, Königin Camilla, Monarchie, Meghan Markle",
        fr: "famille royale, roi Charles, prince Harry, Meghan Markle, Kate Middleton, princesse de Galles, prince William, palais de Buckingham, reine Camilla, monarchie, Charles III, le roi Charles, Meghan",
        es: "familia real, Casa Real, rey Carlos, príncipe Harry, Meghan Markle, Kate Middleton, princesa de Gales, príncipe Guillermo, palacio de Buckingham, reina Camila, monarquía, reina Letizia, rey Felipe, los reyes, princesa Leonor",
        pt: "família real, rei Charles, príncipe Harry, Meghan Markle, Kate Middleton, princesa de Gales, príncipe William, Palácio de Buckingham, rainha Camilla, monarquia",
        it: "famiglia reale, re Carlo, principe Harry, Meghan Markle, Kate Middleton, principessa del Galles, principe William, Buckingham Palace, regina Camilla, monarchia, Harry e Meghan, Carlo III",
        pl: "rodzina królewska, król Karol, książę Harry, Meghan Markle, Kate Middleton, księżna Kate, książę William, Pałac Buckingham, królowa Kamila, monarchia, Karol III",
        uk: "королівська родина, король Чарльз, принц Гаррі, Меган Маркл, Кейт Міддлтон, принцеса Уельська, принц Вільям, Букінгемський палац, королева Камілла, монархія, Гаррі, Меган",
        ru: "королевская семья, король Карл, принц Гарри, Меган Маркл, Кейт Миддлтон, принцесса Уэльская, принц Уильям, Букингемский дворец, королева Камилла, монархия",
      }),
      T("stars", ["Celebrities & influencers", "Stars & Influencer", "Stars et influenceurs", "Celebridades e influencers", "Celebridades e influenciadores", "Star e influencer", "Gwiazdy i influencerzy", "Зірки та інфлюенсери", "Звёзды и блогеры"], {
        lat: "Kardashian, Kanye West, Diddy, Drake, Taylor Swift, Justin Bieber, Selena Gomez, Andrew Tate, MrBeast, Logan Paul, Jake Paul",
        en: "influencer, celebrity, celebrities, Hollywood, what happened to, downfall",
        de: "Influencer, Promi, Promis, Dschungelcamp, Was wurde aus",
        fr: "influenceur, influenceuse, célébrité, star déchue, que devient",
        es: "influencer, famosos, celebridad, qué fue de",
        pt: "influenciador, influenciadora, celebridade, famosos, BBB, o que aconteceu com",
        it: "influencer, vip, Ferragni, Fedez",
        pl: "influencer, influencerka, celebryta, celebrytka, co się stało z",
        uk: "інфлюенсер, блогер, блогерка, зірки шоу-бізнесу, Кардаш'ян, Каньє Вест, Тейлор Свіфт, Джастін Бібер, Ендрю Тейт, MrBeast, що сталося з",
        ru: "блогер, блогерша, инфлюенсер, звёзды шоу-бизнеса, Кардашьян, Канье Уэст, Тейлор Свифт, Джастин Бибер, Эндрю Тейт, MrBeast, карма настигла, настигла карма",
      }),
    ]),

    G("drama", ["Drama & reactions", "Drama & Reaktionen", "Drama et réactions", "Drama y reacciones", "Treta e reacts", "Drama e reaction", "Dramy i reakcje", "Драми та реакції", "Драмы и реакции"], [
      T("creators", ["Creator drama", "YouTuber-Drama", "Clashs de youtubeurs", "Salseo de youtubers", "Treta de youtubers", "Drama tra youtuber", "Dramy youtuberów", "Драми блогерів", "Драмы блогеров"], {
        en: "drama, beef, diss track, cancelled, canceled, apology video, callout, feud, exposing, exposed, controversy, allegations, response video, youtuber drama",
        de: "Drama, Beef, Disstrack, gecancelt, Entschuldigungsvideo, Stellungnahme, Shitstorm, Streit, aufgedeckt, Vorwürfe, Kontroverse, Abrechnung, Entschuldigung an, YouTuber-Drama",
        fr: "drama, embrouille, clash de rappeurs, diss, cancel, vidéo d'excuses, polémique, règlement de comptes, accusations, mes excuses, excuses publiques",
        es: "drama, salseo, beef, tiradera, funado, funa, disculpa pública, polémica, acusaciones, pelea, enfrentamiento, cancelado",
        pt: "treta, polêmica, cancelado, cancelamento, beef, diss, pedido de desculpas, exposed, barraco, indireta, acusações",
        it: "drama, dissing, polemica, scuse, cancellato, beef, lite, accuse, frecciatine, litigio, polemica influencer",
        pl: "drama, beef, diss, afera, przeprosiny, oświadczenie, kontrowersje, oskarżenia, kłótnia, spina, cancel",
        uk: "драма, біф, дис, вибачення, звинувачення, конфлікт, розбірки, хейт, срач, кенселінг, вибачився",
        ru: "драма, биф, дисс, разборки, извинения, обвинения, конфликт, хейт, срач, наезд, разоблачение",
      }),
      T("reactions", ["Reaction videos", "Reaction-Videos", "Vidéos de réaction", "Videos de reacción", "Reacts", "Video reaction", "Filmy z reakcjami", "Відео-реакції", "Реакции"], {
        en: "reaction, reacts, reacting to, first time hearing, first time watching, reaction video, live reaction, reacts to",
        de: "Reaktion, reagiert auf, reagiere auf, Reaction, zum ersten Mal hören, React, TikTok Cringe",
        fr: "réaction, réagit, je réagis, réagir à, première écoute, react",
        es: "reacción, reacciona, reaccionando a, primera vez escuchando, primera vez viendo, react",
        pt: "react, reagindo, reação, reage, reagindo a, primeira vez ouvindo, primeira vez assistindo, vergonha alheia",
        it: "reaction, reagisco, reazione, reagisce, prima volta che ascolto, reaction a",
        pl: "reakcja, reaguję, reaguje, reagujemy, pierwszy raz słucham, react, reaguje na, żenada",
        uk: "реакція, реагую, реагує, реакція на, вперше слухаю, вперше дивлюся",
        ru: "реакция, реагирую, реагирует, реакция на, впервые слушаю, впервые смотрю",
      }),
      T("rants", ["Rants & cringe", "Rants & Cringe", "Coups de gueule et malaise", "Rants y cringe", "Cringe e desabafos", "Sfoghi e cringe", "Żale i cringe", "Кринж і ниття", "Кринж и нытьё"], {
        en: "rant, cringe, cringey, roast, roasted, karen, entitled, public freakout, toxic, meltdown, instant karma",
        de: "Rant, Cringe, Fremdscham, Ausraster, rastet aus, Karen, toxisch, peinlich, Wutrede, Instant Karma, ich rege mich auf, rege mich auf, Frechheit",
        fr: "coup de gueule, gênant, malaise, cringe, pète un câble, toxique, Karen, karma instantané, ras le bol, j'en peux plus",
        es: "cringe, vergüenza ajena, rant, berrinche, se vuelve loco, tóxico, Karen, karma instantáneo, momentos incómodos, estoy harto, me indigna, indignado",
        pt: "cringe, vergonha alheia, desabafo, surto, surtou, tóxico, Karen, karma instantâneo, mico, estou cansado, tô cansado",
        it: "cringe, imbarazzante, sfogo, sbrocca, tossico, Karen, karma istantaneo, figuracce, sono stufo",
        pl: "cringe, żenada, żenujące, rant, histeria, toksyczny, Karen, natychmiastowa karma, mam dość, wkurza mnie, cała prawda",
        uk: "кринж, кріндж, ниття, істерика, токсичний, Карен, миттєва карма, набридло, мене бісить",
        ru: "кринж, испанский стыд, нытьё, истерика, токсичный, Карен, мгновенная карма, достало, меня бесит",
      }),
    ]),

    G("clickbait", ["Clickbait & rage bait", "Clickbait & Ragebait", "Pièges à clics", "Clickbait y rage bait", "Clickbait e rage bait", "Clickbait e rage bait", "Clickbait i rage bait", "Клікбейт і рейджбейт", "Кликбейт и рейджбейт"], [
      T("shock", ["Shock titles", "Schock-Titel", "Titres choc", "Títulos impactantes", "Títulos chocantes", "Titoli shock", "Szokujące tytuły", "Шок-заголовки", "Шок-заголовки"], {
        en: "shocking, unbelievable, insane, you won't believe, gone wrong, must watch, not clickbait, mind blowing, jaw dropping, terrifying, scariest, gone viral, OMG, scam, scammed, fraud, won't believe",
        de: "schockierend, unglaublich, krass, Wahnsinn, das glaubst du nicht, eskaliert, kein Clickbait, unfassbar, gruselig, Schock, Betrug, Abzocke, Scam",
        fr: "choquant, incroyable, hallucinant, vous n'allez pas croire, ça tourne mal, pas un clickbait, à voir absolument, terrifiant, choc, dingue, arnaque, escroquerie, pas croire",
        es: "impactante, increíble, no vas a creer, salió mal, no es clickbait, tienes que ver, aterrador, brutal, impresionante, flipante, locura, estafa, timo, no creerás",
        pt: "chocante, inacreditável, você não vai acreditar, deu errado, não é clickbait, imperdível, assustador, surreal, bizarro, golpe, fraude, vai acreditar",
        it: "scioccante, incredibile, non ci crederai, finisce male, non è clickbait, da vedere, terrificante, assurdo, pazzesco, truffa, fregatura",
        pl: "szokujące, niewiarygodne, nie uwierzysz, poszło nie tak, to nie clickbait, musisz to zobaczyć, przerażające, szok, masakra, nie do wiary, oszustwo, scam",
        uk: "шок, шокуюче, неймовірно, ви не повірите, пішло не так, не клікбейт, жесть, моторошно, треш, скам, шахрайство, розвод",
        ru: "шок, шокирующее, невероятно, вы не поверите, пошло не так, не кликбейт, жесть, жуть, треш, кошмар, скам, мошенничество, развод, лохотрон",
      }),
      T("rage", ["Rage bait", "Ragebait", "Indignation", "Rage bait", "Rage bait", "Rage bait", "Rage bait", "Рейджбейт", "Рейджбейт"], {
        en: "rage bait, outrage, triggered, destroyed, humiliated, slammed, destroys, furious, backlash, woke mob",
        de: "Ragebait, Empörung, getriggert, zerlegt, rasiert, gedemütigt, wütend, Aufregung, Shitstorm, Abzocke",
        fr: "indignation, scandaleux, révoltant, humilié, détruit, recadre, s'emporte, fait polémique, colère, honteux, scandale",
        es: "indignación, humillado, destrozado, le cierra la boca, zasca, furioso, rabia, indignante, vergüenza ajena, estafadores",
        pt: "revoltante, humilhado, destruído, lacrou, mitou, lacração, fúria, indignação, vergonha, absurdo",
        it: "indignazione, umiliato, distrutto, asfaltato, blastato, furioso, rabbia, vergognoso, truffa, vergogna",
        pl: "oburzające, upokorzony, zmiażdżony, zaorał, zaorany, wściekły, furia, skandaliczne",
        uk: "обурення, принизив, знищив, рознос, розніс, лють, ганьба, зашквар",
        ru: "возмущение, унизил, уничтожил, разнёс, жёстко ответил, ярость, позор, зашквар",
      }),
      T("conspiracy", ["Conspiracy & doom", "Verschwörung & Weltuntergang", "Complots et fin du monde", "Conspiraciones y fin del mundo", "Conspirações e fim do mundo", "Complotti e fine del mondo", "Spiski i koniec świata", "Змови та кінець світу", "Заговоры и конец света"], {
        en: "conspiracy, conspiracy theory, illuminati, flat earth, chemtrails, end of the world, apocalypse, doomsday, cover-up, they don't want you to know, World War 3, WW3, collapse, reptilians, New World Order, what they don't want you to know, don't want you to know, conspiracy theories",
        de: "Verschwörung, Verschwörungstheorie, Illuminaten, flache Erde, Chemtrails, Weltuntergang, Apokalypse, Vertuschung, Dritter Weltkrieg, Neue Weltordnung, Reichsbürger, Zusammenbruch, Die Wahrheit über, verschwiegen, Verschwörungstheorien",
        fr: "complot, théorie du complot, complotiste, illuminati, Terre plate, chemtrails, fin du monde, apocalypse, on vous cache, troisième guerre mondiale, nouvel ordre mondial, effondrement, on nous cache, nous cache, théories du complot",
        es: "conspiración, teoría conspirativa, illuminati, tierra plana, chemtrails, fin del mundo, apocalipsis, encubrimiento, lo que no quieren que sepas, tercera guerra mundial, nuevo orden mundial, colapso, no quieren que sepas, teorías de conspiración",
        pt: "conspiração, teoria da conspiração, illuminati, terra plana, chemtrails, fim do mundo, apocalipse, acobertamento, o que não querem que você saiba, terceira guerra mundial, nova ordem mundial, colapso, teorias da conspiração",
        it: "complotto, teoria del complotto, complottisti, illuminati, terra piatta, scie chimiche, fine del mondo, apocalisse, insabbiamento, terza guerra mondiale, nuovo ordine mondiale, collasso, ci nascondono, cosa nascondono",
        pl: "spisek, teoria spiskowa, iluminaci, płaska ziemia, chemtrails, koniec świata, apokalipsa, tuszowanie, trzecia wojna światowa, nowy porządek świata, upadek, teorie spiskowe",
        uk: "змова, теорія змови, ілюмінати, пласка земля, хімтрейли, кінець світу, апокаліпсис, приховують, третя світова, новий світовий порядок, колапс, рептилоїди, масони, приховують від нас",
        ru: "заговор, теория заговора, иллюминаты, плоская земля, химтрейлы, конец света, апокалипсис, скрывают, третья мировая, новый мировой порядок, коллапс, рептилоиды, мировое правительство",
      }),
    ]),

    G("gambling", ["Gambling & get-rich", "Glücksspiel & schnelles Geld", "Jeux d'argent et argent facile", "Apuestas y dinero fácil", "Apostas e dinheiro fácil", "Azzardo e soldi facili", "Hazard i szybka kasa", "Азарт і швидкі гроші", "Азарт и быстрые деньги"], [
      T("casino", ["Casino & betting", "Casino & Wetten", "Casino et paris", "Casino y apuestas", "Cassino e apostas", "Casinò e scommesse", "Kasyno i zakłady", "Казино та ставки", "Казино и ставки"], {
        en: "casino, slots, slot machine, sports betting, betting, poker, jackpot, roulette, blackjack, bookie, big win, gambling, free spins, roulette strategy",
        de: "Casino, Spielautomat, Slots, Sportwetten, \"Wette\", Wetten, Poker, Jackpot, Roulette, Blackjack, Buchmacher, Glücksspiel, Freispiele, Spielsucht, Book of Ra, Casino Gewinn",
        fr: "casino, machine à sous, paris sportifs, poker, jackpot, roulette, blackjack, bookmaker, jeux d'argent, gros gain, tours gratuits",
        es: "casino, tragamonedas, tragaperras, apuestas deportivas, apuesta, póker, jackpot, ruleta, blackjack, casa de apuestas, juegos de azar, giros gratis",
        pt: "cassino, caça-níqueis, apostas esportivas, aposta, bets, pôquer, jackpot, roleta, blackjack, tigrinho, jogo do tigre, giros grátis, jogo do tigrinho, Fortune Tiger",
        it: "casinò, slot machine, slot, scommesse, scommessa, poker, jackpot, roulette, blackjack, bookmaker, gioco d'azzardo, giri gratis, gratta e vinci",
        pl: "kasyno, automaty, sloty, zakłady bukmacherskie, zakłady sportowe, poker, jackpot, ruletka, blackjack, bukmacher, hazard, darmowe spiny",
        uk: "казино, слоти, ігрові автомати, ставки на спорт, ставки, покер, джекпот, рулетка, блекджек, букмекер, азартні ігри, лудоман",
        ru: "казино, слоты, игровые автоматы, ставки на спорт, ставки, покер, джекпот, рулетка, блэкджек, букмекер, азартные игры, лудоман, заносы, заносы недели",
      }),
      T("crypto", ["Crypto & trading", "Krypto & Trading", "Crypto et trading", "Cripto y trading", "Cripto e trading", "Cripto e trading", "Krypto i trading", "Крипта та трейдинг", "Крипта и трейдинг"], {
        lat: "crypto, bitcoin, Ethereum, memecoin, altcoin, NFT, Solana, Dogecoin, forex, day trading",
        en: "to the moon, pump and dump, airdrop, 100x, BTC, XRP, altcoins, bitcoin price",
        de: "Krypto, Kryptowährung, Krypto Prognose, Bitcoin Prognose, XRP",
        fr: "cryptomonnaie",
        es: "criptomonedas, cripto, trading",
        pt: "criptomoeda, cripto, day trade",
        it: "criptovalute, cripto",
        pl: "kryptowaluty, krypto, trading",
        uk: "крипта, криптовалюта, біткоїн, ефіріум, мемкоїн, альткоїн, NFT, форекс, трейдинг",
        ru: "крипта, криптовалюта, биткоин, эфириум, мемкоин, альткоин, NFT, форекс, трейдинг",
      }),
      T("richquick", ["Get-rich-quick", "Schnell reich", "Argent facile", "Dinero fácil", "Dinheiro fácil", "Soldi facili", "Szybka kasa", "Швидкі гроші", "Быстрые деньги"], {
        en: "passive income, side hustle, get rich, make money online, dropshipping, financial freedom, millionaire mindset, quit my job, sigma male, hustle culture, MLM",
        de: "passives Einkommen, Nebeneinkommen, schnell reich, online Geld verdienen, Dropshipping, finanzielle Freiheit, Millionär werden, Geld verdienen, reich werden",
        fr: "revenus passifs, argent facile, devenir riche, gagner de l'argent en ligne, dropshipping, liberté financière, millionnaire, gagner de l'argent",
        es: "ingresos pasivos, dinero fácil, hacerse rico, ganar dinero por internet, dropshipping, libertad financiera, millonario, generar ingresos",
        pt: "renda passiva, renda extra, dinheiro fácil, ficar rico, ganhar dinheiro na internet, dropshipping, liberdade financeira, milionário, ganhar dinheiro, formas de renda",
        it: "reddito passivo, soldi facili, diventare ricco, guadagnare online, dropshipping, libertà finanziaria, milionario, rendita passiva",
        pl: "dochód pasywny, łatwe pieniądze, szybkie pieniądze, jak się wzbogacić, zarabianie w internecie, dropshipping, wolność finansowa, milioner, jak zarabiać, jak zarobić",
        uk: "пасивний дохід, легкі гроші, швидкі гроші, як розбагатіти, заробіток в інтернеті, дропшипінг, фінансова свобода, мільйонер, без вкладень, як заробити, заробити в інтернеті, заробляти гроші",
        ru: "пассивный доход, лёгкие деньги, быстрые деньги, как разбогатеть, заработок в интернете, дропшиппинг, финансовая свобода, миллионер, как заработать, без вложений, заработать школьнику",
      }),
    ]),

    G("adult", ["Suggestive content", "Anzügliche Inhalte", "Contenus suggestifs", "Contenido sugerente", "Conteúdo sensual", "Contenuti allusivi", "Treści erotyczne", "Відверті матеріали", "Откровенный контент"], [
      T("suggestive", ["Suggestive", "Anzüglich", "Suggestif", "Sugerente", "Sensual", "Allusivo", "Sugestywne", "Відверте", "Откровенное"], {
        en: "sexy, thirst trap, bikini, lingerie, twerk, twerking, OnlyFans, NSFW, 18+, seductive, try on haul, hot girl, e-girl, see through, sheer, micro bikini, lingerie haul, transparent lingerie",
        de: "sexy, Bikini, Dessous, Twerk, OnlyFans, NSFW, 18+, verführerisch, Unterwäsche, freizügig",
        fr: "sexy, bikini, lingerie, twerk, OnlyFans, NSFW, 18+, sensuel, séduisante, sous-vêtements, décolleté",
        es: "sexy, bikini, lencería, twerk, perreo, OnlyFans, NSFW, 18+, sensual, provocativa, escote",
        pt: "sexy, biquíni, lingerie, rebolando, twerk, OnlyFans, NSFW, 18+, sensual, provocante, decote, biquíni fio dental, fio dental, biquíni cavadão",
        it: "sexy, bikini, lingerie, twerk, OnlyFans, NSFW, 18+, sensuale, provocante, scollatura",
        pl: "seksowna, sexy, bikini, bielizna, twerk, OnlyFans, NSFW, 18+, zmysłowa, prowokacyjna, dekolt",
        uk: "сексуальна, бікіні, білизна, тверк, OnlyFans, NSFW, 18+, спокуслива, відверта, декольте, примірка купальників, прозора білизна, примірка білизни",
        ru: "сексуальная, бикини, бельё, тверк, OnlyFans, NSFW, 18+, соблазнительная, откровенная, декольте, примерка купальников, примерка белья",
      }),
      T("explicit", ["Sex & nudity", "Sex & Nacktheit", "Sexe et nudité", "Sexo y desnudos", "Sexo e nudez", "Sesso e nudità", "Seks i nagość", "Секс і оголеність", "Секс и обнажёнка"], {
        en: "sex, porn, nude, naked, nudity, erotic, stripper, hookup, adult content, XXX, sex tape, leaked nudes",
        de: "Sex, Porno, nackt, Nacktbilder, Nacktheit, erotisch, Erotik, Stripperin, Sexvideo, XXX",
        fr: "sexe, porno, nue, nudité, érotique, strip-teaseuse, sextape, XXX, plan cul",
        es: "sexo, porno, desnuda, desnudo, desnudez, erótico, stripper, video íntimo, XXX",
        pt: "sexo, pornô, nua, nudez, erótico, stripper, vídeo íntimo, nudes, XXX",
        it: "sesso, porno, nuda, nudità, erotico, spogliarellista, video hot, XXX",
        pl: "seks, porno, naga, nagi, nagość, erotyczny, striptizerka, sekstaśma, XXX",
        uk: "секс, порно, оголена, \"гола\", оголеність, еротика, стриптизерка, секс-відео, XXX, інтим",
        ru: "секс, порно, обнажённая, \"голая\", обнажёнка, эротика, стриптизёрша, секс-видео, XXX, интим",
      }),
    ]),

    G("spoilers", ["Spoilers", "Spoiler", "Spoilers", "Spoilers", "Spoilers", "Spoiler", "Spoilery", "Спойлери", "Спойлеры"], [
      T("screen", ["Films & series", "Filme & Serien", "Films et séries", "Películas y series", "Filmes e séries", "Film e serie", "Filmy i seriale", "Фільми та серіали", "Фильмы и сериалы"], {
        en: "spoiler, spoilers, ending explained, season finale, series finale, finale, plot twist, episode recap, season recap, post-credit scene, who dies, final episode, death scene, movie recap, recap, finale explained",
        de: "Spoiler, Ende erklärt, Staffelfinale, Finale, Plot-Twist, Post-Credit-Szene, wer stirbt, letzte Folge, Filmzusammenfassung",
        fr: "spoiler, divulgâcheur, fin expliquée, final de saison, rebondissement, scène post-générique, qui meurt, dernier épisode, résumé du film, fin de saison",
        es: "spoiler, final explicado, final de temporada, giro argumental, escena post créditos, quién muere, último capítulo, desenlace, resumen de película",
        pt: "spoiler, final explicado, final de temporada, reviravolta, cena pós-créditos, quem morre, último episódio, desfecho, resumo do filme",
        it: "spoiler, finale spiegato, finale di stagione, colpo di scena, scena post-credit, chi muore, ultimo episodio, riassunto",
        pl: "spoiler, zakończenie wyjaśnione, finał sezonu, zwrot akcji, scena po napisach, kto zginie, ostatni odcinek, streszczenie, wyjaśnienie zakończenia",
        uk: "спойлер, пояснення фіналу, фінал сезону, сюжетний поворот, сцена після титрів, хто помре, останній епізод, переказ, переказ фільму, фінал серіалу",
        ru: "спойлер, объяснение концовки, финал сезона, сюжетный поворот, сцена после титров, кто умрёт, последняя серия, пересказ, разбор финала, финал сериала",
      }),
      T("games", ["Games", "Spiele", "Jeux vidéo", "Videojuegos", "Games", "Videogiochi", "Gry", "Ігри", "Игры"], {
        en: "all endings, final boss, true ending, secret ending, story explained, lore explained, full playthrough, all cutscenes, GTA 6, GTA VI, Grand Theft Auto VI, leaked gameplay, game leak",
        de: "alle Enden, Endboss, wahres Ende, geheimes Ende, Story erklärt, Lore erklärt, alle Zwischensequenzen, GTA 6",
        fr: "toutes les fins, boss final, vraie fin, fin secrète, histoire expliquée, lore expliqué, toutes les cinématiques, GTA 6, les fins, fin du jeu",
        es: "todos los finales, jefe final, final verdadero, final secreto, historia explicada, lore explicado, todas las cinemáticas, GTA 6, filtración, final del juego",
        pt: "todos os finais, chefe final, final verdadeiro, final secreto, história explicada, lore explicado, todas as cutscenes, GTA 6, vazamento, vazou",
        it: "tutti i finali, boss finale, vero finale, finale segreto, storia spiegata, lore spiegata, tutti i filmati, GTA 6",
        pl: "wszystkie zakończenia, ostatni boss, prawdziwe zakończenie, sekretne zakończenie, fabuła wyjaśniona, lore wyjaśnione, wszystkie przerywniki, GTA 6, koniec gry, przeciek",
        uk: "усі кінцівки, фінальний бос, справжня кінцівка, секретна кінцівка, пояснення сюжету, повне проходження, катсцени, злив гри, кінцівка гри",
        ru: "все концовки, финальный босс, истинная концовка, секретная концовка, объяснение сюжета, полное прохождение, катсцены, слив игры, концовка игры",
      }),
      T("sports", ["Sports results", "Sportergebnisse", "Résultats sportifs", "Resultados deportivos", "Resultados esportivos", "Risultati sportivi", "Wyniki sportowe", "Спортивні результати", "Спортивные результаты"], {
        en: "highlights, extended highlights, all goals, final score, full match, penalty shootout, post-match, match recap, matchday, Premier League, Champions League",
        de: "Highlights, alle Tore, Endstand, ganzes Spiel, Elfmeterschießen, nach dem Spiel, Spielbericht, Spieltag, Highlights Bundesliga",
        fr: "résumé du match, temps forts, tous les buts, score final, match complet, tirs au but, après-match, Coupe du monde, Ligue des nations",
        es: "resumen del partido, mejores jugadas, todos los goles, resultado final, partido completo, tanda de penaltis, post partido, LaLiga",
        pt: "melhores momentos, gols do jogo, todos os gols, placar final, jogo completo, disputa de pênaltis, pós-jogo, Brasileirão",
        it: "highlights, sintesi, tutti i gol, risultato finale, partita completa, calci di rigore, post partita, highlights Serie A",
        pl: "skrót meczu, wszystkie gole, wynik końcowy, cały mecz, rzuty karne, po meczu, Ekstraklasa, Liga Narodów",
        uk: "огляд матчу, усі голи, фінальний рахунок, повний матч, серія пенальті, після матчу, УПЛ, Динамо Київ, Шахтар",
        ru: "обзор матча, все голы, итоговый счёт, полный матч, серия пенальти, после матча, РПЛ, ЦСКА",
      }),
    ]),
  ];

  // ------------------------------------------------------------ helpers
  const LATIN = new Set(["en", "de", "fr", "es", "pt", "it", "pl"]);
  const split = (s) => (s || "").split(",").map((w) => w.trim()).filter(Boolean);
  const key = (w) => w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’ʼ]/g, "'");

  // Words of a topic in one language (shared Latin names included).
  const wordsIn = (topic, lang) => [...(LATIN.has(lang) ? split(topic.words.lat) : []), ...split(topic.words[lang])];
  // Words of a topic in several languages, in that order, without repeats: [{word, lang}].
  function wordsOf(topic, langs) {
    const seen = new Set(), out = [];
    for (const l of langs) for (const w of wordsIn(topic, l)) {
      const k = key(w);
      if (!seen.has(k)) { seen.add(k); out.push({ word: w, lang: l }); }
    }
    return out;
  }
  const TOPIC = new Map();
  for (const g of LIBRARY) for (const t of g.topics) TOPIC.set(t.id, { g, t });
  // Recognise a typed word: the first topic (library order) that has it, in any language.
  let index = null;
  function topicOfWord(w) {
    if (!index) {
      index = new Map();
      for (const g of LIBRARY) for (const t of g.topics) for (const l of L) for (const x of wordsIn(t, l)) if (!index.has(key(x))) index.set(key(x), t.id);
    }
    return index.get(key(w)) || null;
  }

  // Context words for Content Recognition → text analysis only. Everyday words that are too broad to veil on
  // their own ("tank", "dead", "final") but tell which topic a title is about when a real topic word is
  // there too. Never shown in Topics or added to Keywords. Per global topic.
  const CONTEXT = {
    war: {
      en: "tank, tanks, weapons, rifle, bomb, bombs, soldiers, troops, attack, killed, destroyed, enemy, defense, offensive, battlefield, footage, combat, Russia, Ukraine, NATO",
      de: "Panzer, Waffen, Gewehr, Bombe, Soldaten, Angriff, getötet, zerstört, Feind, Verteidigung, Offensive, Schlachtfeld, Aufnahmen, Russland, Ukraine, NATO",
      fr: "char, armes, fusil, bombe, soldats, attaque, tués, détruit, ennemi, défense, offensive, champ de bataille, Russie, Ukraine, OTAN",
      es: "tanque, armas, rifle, bomba, soldados, ataque, muertos, destruido, enemigo, defensa, ofensiva, campo de batalla, Rusia, Ucrania, OTAN",
      pt: "tanque, armas, fuzil, bomba, soldados, ataque, mortos, destruído, inimigo, defesa, ofensiva, campo de batalha, Rússia, Ucrânia, OTAN",
      it: "carro armato, armi, fucile, bomba, soldati, attacco, uccisi, distrutto, nemico, difesa, offensiva, campo di battaglia, Russia, Ucraina, NATO",
      pl: "czołg, broń, karabin, bomba, żołnierze, atak, zabici, zniszczony, wróg, obrona, ofensywa, pole bitwy, Rosja, Ukraina, NATO",
      uk: "танк, зброя, гвинтівка, бомба, солдати, військові, атака, загинули, знищено, ворог, оборона, наступ, поле бою, відео з фронту, Росія, Україна, НАТО, зек, ув'язнені, вербування",
      ru: "танк, оружие, винтовка, бомба, солдаты, военные, атака, погибли, уничтожен, враг, оборона, наступление, поле боя, Россия, Украина, НАТО, зек, зэк, заключённые, вербовка",
    },
    crime: {
      en: "shootout, shot, shooting, chase, officer, suspect, caught, stolen, robbery, knife, gun, court, sentenced, victim, investigation",
      de: "Schießerei, Schüsse, Verfolgungsjagd, Polizist, Verdächtiger, gefasst, gestohlen, Raub, Messer, Waffe, Gericht, verurteilt, Opfer, Ermittlungen",
      fr: "fusillade, coups de feu, course-poursuite, policier, suspect, arrêté, volé, braquage, couteau, arme, tribunal, condamné, victime, enquête",
      es: "tiroteo, disparos, persecución, policía, sospechoso, detenido, robado, robo, cuchillo, arma, tribunal, condenado, víctima, investigación",
      pt: "tiroteio, tiros, perseguição, policial, suspeito, preso, roubado, assalto, faca, arma, tribunal, condenado, vítima, investigação",
      it: "sparatoria, spari, inseguimento, agente, sospettato, arrestato, rubato, rapina, coltello, pistola, tribunale, condannato, vittima, indagine",
      pl: "strzelanina, strzały, pościg, policjant, podejrzany, złapany, skradziony, napad, nóż, broń, sąd, skazany, ofiara, śledztwo",
      uk: "стрілянина, постріли, погоня, поліцейський, підозрюваний, затримали, вкрали, пограбування, ніж, суд, вирок, жертва, розслідування",
      ru: "перестрелка, выстрелы, погоня, полицейский, подозреваемый, задержали, украли, ограбление, нож, суд, приговор, жертва, расследование",
    },
    tragedy: {
      en: "dead, killed, died, death toll, victims, injured, survivors, rescue, destroyed, collapse, emergency, tragic, horrific",
      de: "tot, Tote, getötet, gestorben, Opfer, Verletzte, Überlebende, Rettung, zerstört, Einsturz, Notfall, tragisch",
      fr: "morts, tués, décédé, bilan, victimes, blessés, survivants, secours, détruit, effondrement, urgence, tragique",
      es: "muertos, fallecidos, víctimas, heridos, supervivientes, rescate, destruido, derrumbe, emergencia, trágico",
      pt: "mortos, morreram, vítimas, feridos, sobreviventes, resgate, destruído, desabamento, emergência, trágico",
      it: "morti, uccisi, vittime, feriti, sopravvissuti, soccorsi, distrutto, crollo, emergenza, tragico",
      pl: "zabici, zginęli, ofiary, ranni, ocaleni, akcja ratunkowa, zniszczony, zawalenie, tragiczny",
      uk: "загинули, загиблі, жертви, поранені, вцілілі, рятувальники, зруйновано, обвал, надзвичайна ситуація, трагедія",
      ru: "погибли, погибшие, жертвы, раненые, выжившие, спасатели, разрушен, обрушение, чрезвычайная ситуация, трагедия",
    },
    spoilers: {
      en: "final, finals, goals, match, game, season finale, Champions League, Premier League, World Cup, NBA, NFL, F1, trailer, episode, ending, explained",
      de: "Finale, Tore, Spiel, Bundesliga, Champions League, WM, Staffelfinale, Folge, Ende, erklärt",
      fr: "finale, buts, match, Ligue des champions, Coupe du monde, épisode, fin, expliqué",
      es: "final, goles, partido, Champions League, LaLiga, Mundial, episodio, final explicado",
      pt: "final, gols, jogo, partida, Champions League, Copa do Mundo, Brasileirão, episódio, final explicado",
      it: "finale, gol, partita, Champions League, Serie A, Mondiali, episodio, finale spiegato",
      pl: "finał, gole, mecz, Liga Mistrzów, Ekstraklasa, mundial, odcinek, zakończenie",
      uk: "фінал, голи, матч, Ліга чемпіонів, чемпіонат світу, серія, кінцівка, пояснення",
      ru: "финал, голы, матч, Лига чемпионов, чемпионат мира, серия, концовка, объяснение",
    },
    gambling: {
      en: "win, won, jackpot, bet, money, profit, rich, millions, free spins, bonus, 100x",
      de: "Gewinn, gewonnen, Jackpot, \"Wette\", Geld, Profit, reich, Millionen, Freispiele, Bonus",
      fr: "gain, gagné, jackpot, pari, argent, profit, riche, millions, tours gratuits, bonus",
      es: "ganar, gané, jackpot, apuesta, dinero, ganancia, rico, millones, giros gratis, bono",
      pt: "ganhar, ganhei, jackpot, aposta, dinheiro, lucro, rico, milhões, giros grátis, bônus",
      it: "vincita, vinto, jackpot, scommessa, soldi, profitto, ricco, milioni, giri gratis, bonus",
      pl: "wygrana, wygrałem, jackpot, zakład, pieniądze, zysk, bogaty, miliony, darmowe spiny, bonus",
      uk: "виграш, виграв, джекпот, ставка, гроші, прибуток, багатий, мільйони, фриспіни, бонус",
      ru: "выигрыш, выиграл, джекпот, ставка, деньги, прибыль, богатый, миллионы, фриспины, бонус",
    },
    politics: {
      en: "president, minister, government, vote, votes, debate, speech, campaign, party, sanctions, law, scandal, Russians, Russia, Europe, EU, border, migrants, refugees, passport, propaganda, Kremlin",
      de: "Präsident, Minister, Regierung, Abstimmung, Debatte, Rede, Wahlkampf, Partei, Sanktionen, Gesetz, Skandal, Russen, Russland, Europa, EU, Grenze, Migranten, Flüchtlinge, Pass, Propaganda, Kreml",
      fr: "président, ministre, gouvernement, vote, débat, discours, campagne, parti, sanctions, loi, scandale",
      es: "presidente, ministro, gobierno, votación, debate, discurso, campaña, partido, sanciones, ley, escándalo",
      pt: "presidente, ministro, governo, votação, debate, discurso, campanha, partido, sanções, lei, escândalo",
      it: "presidente, ministro, governo, voto, dibattito, discorso, campagna, partito, sanzioni, legge, scandalo",
      pl: "prezydent, minister, rząd, głosowanie, debata, przemówienie, kampania, partia, sankcje, ustawa, afera",
      uk: "президент, міністр, уряд, голосування, дебати, промова, кампанія, партія, санкції, закон, скандал, росіяни, Росія, Європа, Євросоюз, кордон, мігранти, біженці, паспорт, пропаганда, Кремль",
      ru: "президент, министр, правительство, голосование, дебаты, речь, кампания, партия, санкции, закон, скандал, россияне, русские, Россия, Европа, Евросоюз, граница, мигранты, беженцы, паспорт, пропаганда, Кремль",
    },
  };
  const contextOf = (langs) => {
    const out = [];
    for (const [g, by] of Object.entries(CONTEXT)) for (const l of langs) for (const w of (by[l] || "").split(",")) if (w.trim()) out.push({ word: w.trim(), global: g });
    return out;
  };

  // Names that turn a topic's words into something else: games, fiction, toys, recipes, "no spoilers".
  // A title naming one of these never counts towards the listed global topics (rules, AI model and picture
  // alike). Found on 17,590 everyday YouTube titles in nine languages (0.14): War Thunder and World of Tanks
  // alone made half of the rules' false veils ("war" + "tank").
  const CANCEL = {
    war: "War Thunder, World of Tanks, World of Warships, World of Warplanes, Warzone, Call of Duty, Battlefield, Hell Let Loose, Arma Reforger, Arma 3, Enlisted, Company of Heroes, Hearts of Iron, Total War, Warhammer, Star Wars, Helldivers, Halo, Gundam, Girls und Panzer, Attack on Titan, Shingeki no Kyojin, Atak Tytanów, Attaque des Titans, Ataque a los Titanes, Ataque dos Titãs, Attacco dei Giganti, Атака титанов, Атака титанів, Clash of Clans, Clash Royale, Fortnite, Minecraft, Roblox, LEGO, Playmobil, Nerf, Airsoft, recipe, Rezept, recette, receta, receita, ricetta, przepis, рецепт, borscht, Borschtsch, bortsch, borsch, barszcz, борщ",
    crime: "murder mystery, Murder Mystery Party, murder party, Krimidinner, Krimispiel, cena con delitto, Cluedo, Among Us, Minecraft, Roblox, GTA, Grand Theft Auto, Red Dead, LEGO, Playmobil, board game, Brettspiel, jeu de société, juego de mesa, jogo de tabuleiro, gioco da tavolo, gra planszowa, настольная игра, настільна гра",
    tragedy: "BeamNG, Teardown, Minecraft, Roblox, LEGO, Playmobil, relaxing music, Entspannungsmusik, musique relaxante, música relajante, música relaxante, musica rilassante, muzyka relaksacyjna, расслабляющая музыка, релакс музика",
    spoilers: "no spoilers, spoiler-free, spoiler free, without spoilers, spoilerfrei, ohne Spoiler, sans spoiler, sans spoilers, sin spoilers, sem spoilers, sem spoiler, senza spoiler, bez spoilerów, bez spoilera, без спойлеров, без спойлерів",
  };
  const cancelOf = () => {
    const out = [];
    for (const [g, s] of Object.entries(CANCEL)) for (const w of s.split(",")) if (w.trim()) out.push({ word: w.trim(), global: g });
    return out;
  };

  Object.assign(YTV, { LIBRARY, LIB_LANGS: L, libTopic: (id) => TOPIC.get(id) || null, libWords: wordsOf, libTopicOf: topicOfWord, libKey: key, libContext: contextOf, libCancel: cancelOf });
})();
