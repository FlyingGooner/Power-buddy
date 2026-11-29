# Power buddy – manual

## Kom igång
Power buddy visar elpriset i ditt elområde och när det ligger över och under dagens snitt – så att du ser när det är bäst att köra disk, tvätt och laddning.
Första gången väljer du språk, elområde och hur din el debiteras. Skriv ditt postnummer, eller välj SE1–SE4 själv. Postnumret sparas inte – bara elområdet.
Debitering: inget är förvalt – välj det som står på elräkningen eller i avtalet (de flesta har Månadssnitt). Debiteringen styr vilket pris som står överst på Dag: aktuellt kvartspris, timpris eller månadssnitt. Med Månadssnitt eller Fast pris sparar du inget på att flytta förbrukningen.
Öppna appen, titta på Dag, stäng. Mer behövs inte.

## Dag
Fliken Dag visar en dag i taget – först idag. Svep åt vänster eller tryck › för imorgon (när priserna finns, ca kl. 13), åt höger eller ‹ för tidigare dagar. Tryck på rubriken för att komma tillbaka till idag.
Överst står aktuellt pris enligt hur du debiteras med perioden det gäller (Aktuellt pris 14:45–15:00 med kvartspris, 14:00–15:00 med timpris, eller Månadssnitt 1–29 nov) och hur mycket över eller under dagens snitt det ligger (▲/▼ %). För andra dagar står Över snittet, t.ex. 12–21 – samma som de röda staplarna.
Under grafen står dygnets lägsta timme, dagens snitt (det allt jämförs mot) och den högsta timmen, med hur mycket lägsta och högsta ligger under och över snittet (▼/▲ %).
Under snittet visar nästa period då priset ligger under dagens snitt, också över midnatt när morgondagens priser finns (ca kl. 13): t.ex. 21–05 när det är dyrt nu, eller till 05:00 när det redan är billigt. Priset nu är rött över snittet och grönt under, med hur mycket över eller under snittet det ligger (▲/▼ %).
Grafen visar hela dygnet, en stapel per timme: höjden är priset, grönt under dygnets snitt och rött över. Skiljer det mindre än 10 öre/kWh mellan dygnets lägsta och högsta timme är staplarna grå – då spelar det ingen roll när du använder elen. Timmar som passerat är tonade.
Priserna är utan skatt och avgifter, om du inte valt Med skatt och påslag under Inställningar → Pris.

Under Inställningar → Pris → Marginal runt snittet kan du välja hur långt från snittet priset ska ligga för att räknas som över eller under (0 %, 5 %, 10 %, 15 % eller 20 %). Förval 10 % – då markeras bara de tydliga topparna och dalarna. 0 % = exakt snittet. Med en marginal blir timmar däremellan blå (normalt). Färgerna förklaras längst ner i kortet.

## Alla zoner
Fliken Zoner visar alla fyra elområden i rutor: priset nu (stort), dagens snitt och lägst–högst, färgat som på Dag mot zonens eget snitt: grönt under, blått normalt (inom marginalen), rött över, grått vid jämnt pris. Ditt område har en ram.
Tryck på en ruta för att se den zonens dygn. Där finns Gör till mitt område.
Under rutorna visar ett linjediagram alla zoner i samma graf, så att skillnaden mellan t.ex. SE1 och SE4 syns.

## Månad
Månad: varje dag grön under månadens snitt och röd över, med dagens medelpris i liten text. Under står lägsta dag, månadens snitt och högsta dag (med ▼/▲ % mot snittet), och jämförelse med förra månaden och samma månad i fjol (t.ex. Mot oktober, Mot november 2025).
Byt månad med ‹ › eller genom att svepa. Tryck på rubriken för att komma tillbaka till nu. Tryck på en dag för att se den dagen.

## Program
Under Inställningar → Program finns Hushållsel (disk, tvätt, torktumlare, dusch – allt som kan vänta till kvällen) och Ladda bil från början. Tryck på ett program för att ändra det, skriva egna exempel eller ange kW, eller + Nytt program.
Per program: namn, hur länge det går (i kvartar), startfönster (start tidigast och senast), vilka dagar, och effekt i kW om du vill se besparingen i kronor.
Ett fönster kan gå över midnatt, t.ex. 22:00–02:00.
Ta bort ett program med Ta bort – Ångra finns direkt efteråt.

## Pris
Appen visar först bara elpriset – priset på elbörsen, utan skatt, moms och påslag. Välj Med skatt och påslag för att lägga till ditt påslag, elskatten och moms. Nätavgiften ingår inte.
Elskatten är förvald till 36 öre/kWh (2026, utan moms). Vissa kommuner i norra Sverige har lägre elskatt – ändra då värdet.

## Elområde
Sverige har fyra elområden: SE1 Luleå, SE2 Sundsvall, SE3 Stockholm och SE4 Malmö. Byt under Inställningar → Allmänt → Elområde.
Postnummersökningen är ungefärlig. Gränserna följer elnätet, inte postnummer. Nära en gräns säger appen till – kolla då elområdet på din elräkning.

## Varifrån priserna kommer
Elpriser tillhandahålls av Elpriset just nu.se.
En GitHub Action hämtar priserna några gånger om dagen (ca 13:30, 15:00 och 18:00), kontrollerar dem och sparar dem som filer på appens egen sida. Appen hämtar bara därifrån – din telefon pratar aldrig med någon annan.
Priserna sparas i telefonen, så appen fungerar utan nät med det som redan hämtats. Rensa dem under Inställningar → Data.

## Bakåt
Bakåt stänger det som är öppet (en dag, en stapel, ett program) och går sedan tillbaka genom flikarna du besökt.

## Backup och flytt
Backup-filen innehåller bara dina inställningar och program – priserna hämtas igen. Under Inställningar → Allmänt → Data: tryck Spara backup-fil.
Filen krypteras alltid med din kod, som appen skapar åt dig. Under Din kod finns Visa, Kopiera och Ny kod. Spara koden i din lösenordshanterare.
Läs in backup-fil ersätter inställningarna – Ångra finns direkt efteråt.
Radera all data tar bort inställningar, program, sparade priser och koden från telefonen.

## Installera som app
Android (Chrome): öppna appens länk, tryck ⋮ och välj Installera app.
iPhone (Safari): tryck Dela och välj Lägg till på hemskärmen.

## Integritet
Inget konto, ingen analys, ingen reklam. Webbläsaren spärrar alla anrop utom till appens egen sida. Postnumret används bara i telefonen och sparas inte.
