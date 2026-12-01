// Postnummer → elområde (SE1–SE4), helt lokalt – inget anrop. Vanligt skript, sätter self.PB_ZONES. Läses av lookupZone() i store.js.
// ranges: [första 3 siffror, sista 3 siffror, zon, zon nära gränsen?]. exact: undantag på 5 siffror { "12345": [zon, gräns?] }.
// Handgjord (2026-11-28) ur länens postnummerserier och Svenska kraftnäts områdeskarta. Kontrollerad 2026-12-01 mot den allmänna indelningen av postnummerserier
// (alla entydiga serier stämmer, test i unit.test.js). Gränserna följer elnätet, inte postnummer – nära en gräns visar appen en varning. Se docs/DATA.md.
self.PB_ZONES = {
  ranges: [
    [100, 199, 'SE3'],          // Stockholm
    [200, 299, 'SE4'],          // Skåne
    [300, 319, 'SE4', 'SE3'],   // Halland söder (Halmstad, Laholm, Falkenberg)
    [330, 339, 'SE3', 'SE4'],   // Värnamo, Gislaved
    [340, 369, 'SE4', 'SE3'],   // Kronoberg (Ljungby, Älmhult, Växjö), Nybro
    [370, 379, 'SE4'],          // Blekinge
    [380, 399, 'SE4', 'SE3'],   // Kalmar
    [400, 509, 'SE3'],          // Göteborg, Bohuslän, Halland norr, Borås
    [510, 519, 'SE3', 'SE4'],   // Tranemo, Svenljunga, Mark – serien korsar en gräns, varning (2026-12-01)
    [520, 569, 'SE3'],          // Västra Götaland, Jönköping
    [570, 579, 'SE3', 'SE4'],   // Nässjö, Eksjö, Vetlanda, Oskarshamn – serien korsar en gräns, varning (2026-12-01)
    [580, 789, 'SE3'],          // Östergötland, Gotland, Sörmland, Värmland, Örebro, Västmanland, Uppsala, Dalarna söder
    [790, 799, 'SE3', 'SE2'],   // Dalarna norr (Mora, Älvdalen)
    [800, 809, 'SE3'],          // Gävle
    [810, 819, 'SE3', 'SE2'],   // Sandviken, Hofors, Älvkarleby
    [820, 829, 'SE2', 'SE3'],   // Hälsingland (Bollnäs, Söderhamn, Hudiksvall, Ljusdal)
    [830, 909, 'SE2'],          // Jämtland, Västernorrland, Umeå
    [910, 929, 'SE2', 'SE1'],   // Västerbottens inland (Vännäs, Lycksele, Storuman, Sorsele) – serien korsar en gräns, varning (2026-12-01)
    [930, 932, 'SE2', 'SE1'],   // Skellefteå
    [933, 933, 'SE1', 'SE2'],   // Arvidsjaur
    [934, 937, 'SE2', 'SE1'],   // Skellefteå, Norsjö
    [938, 938, 'SE1', 'SE2'],   // Arjeplog
    [939, 939, 'SE2', 'SE1'],   // Malå
    [940, 999, 'SE1'],          // Norrbotten
  ],
  exact: {},
};
