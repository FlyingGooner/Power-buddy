# Power buddy – manual

## Kom igång

Power buddy visar elpriset i ditt elområde och när det ligger över och under dagens snitt – så att du ser när det är bäst att köra disk, tvätt och laddning.
Första gången väljer du elområde och hur din el debiteras. Skriv ditt postnummer, eller välj SE1–SE4 själv. Postnumret sparas inte – bara elområdet. Språket (svenska eller engelska) byter du under Inställningar.
Knappen med elområdet (t.ex. **SE3**) i toppen, bredvid versionen, byter till nästa elområde när du trycker (SE1 → SE2 → SE3 → SE4 → SE1). På en zons sida under Sverige bläddrar den bland zonerna utan att ändra ditt område.
Debitering: inget är förvalt – välj det som står på elräkningen eller i avtalet (de flesta har Månadssnitt). Ändra under Inställningar → Pris. Debiteringen styr vilket pris som står överst på Dag: aktuellt kvartspris, timpris eller månadssnitt. Med Månadssnitt eller Fast pris sparar du inget på att flytta förbrukningen. Har du Fast pris kan du skriva in ditt pris (öre/kWh, utan elskatt och nätavgift). På Dag visas då en rad med ditt pris mot månadens rörliga snitt hittills. Det är ett enkelt snitt över dygnet – när du använder elen räknas inte in.
Öppna appen, titta på Dag, stäng. Mer behövs inte.

## Dag
Fliken Dag visar en dag i taget – först idag. Under varje dag står dagen efter i ett eget kort med rubriken Morgondagens snitt (under Igår: Dagens snitt). Innan morgondagens priser har kommit står det bara Morgondagens priser kommer ca 14.00. Kortet är mindre: en låg graf och Lägst · Snitt · Högst, med hur mycket lägst och högst ligger under och över den dagens snitt. Efter rubriken står hur mycket dyrare eller billigare dagen efter är än dagen ovanför (snitt mot snitt), t.ex. Morgondagens snitt 176 ▼ 29 % (snittet i öre/kWh och skillnaden) (rött dyrare, grönt billigare, blått ungefär samma). Svep åt höger eller tryck ‹ för tidigare dagar och › för att gå framåt igen; Dag i menyn tar dig alltid tillbaka till idag.
Överst står aktuellt pris enligt hur du debiteras, med perioden det gäller (snittet för timmen du är i, t.ex. Timpris 14:00–15:00 – samma som stapeln nu i grafen; med månadssnitt i stället Månadssnitt 1–29 nov), och hur mycket över eller under dagens snitt det ligger (▲/▼ %).
Grafen visar hela dygnet, en stapel per timme. Höjden är priset och färgen visar hur det ligger mot dagens snitt: grönt mer än 10 % under, blått inom ±10 % (normalt) och rött mer än 10 % över. Timmar som passerat är tonade. Med 15m/60m överst (eller Inställningar → Pris → Grafen) kan du i stället välja Kvartspris: då visas fyra smala staplar per timme, den pågående kvarten är vit och rutan överst visar Kvartspris för den pågående kvarten.
Under grafen står dygnets lägsta timme, dagens snitt (det allt jämförs mot) och den högsta timmen, med hur mycket lägsta och högsta ligger under och över snittet. Färgerna förklaras längst ner i kortet.
Gränsen 10 % är vald efter ett års riktiga priser: den ger ungefär 9 röda och 10 gröna timmar per dag, så att topparna syns tydligt.
Priserna är utan skatt och avgifter, om du inte valt Med skatt och påslag under Inställningar → Pris.

## Sverige
Fliken Sverige visar alla fyra elområden i rutor: priset nu (stort), dagens snitt och lägst–högst, färgat som på Dag mot zonens eget snitt: grönt under, blått normalt (±10 %), rött över, grått vid jämnt pris. Färgerna förklaras under rutorna. Ditt område har en ram.
Tryck på en ruta för att se den zonens dygn. Där finns Gör till mitt område.
Under rutorna visar ett linjediagram alla zoner i samma graf, så att skillnaden mellan t.ex. SE1 och SE4 syns.

## Månad
Månad: varje dag grön mer än 10 % under månadens snitt, blå inom ±10 % och röd mer än 10 % över (förklaras under kalendern), med dagens medelpris i liten text. Under står lägsta dag, månadens snitt och högsta dag (med ▼/▲ % mot snittet), och jämförelse med förra månaden och samma månad i fjol (t.ex. Mot oktober, Mot november 2025).
Byt månad med ‹ › eller genom att svepa. Tryck på rubriken för att komma tillbaka till nu. Tryck på en dag för att se den dagen.
År (knappen bredvid månaden): en stapel per månad med årets lägsta, snitt och högsta; tryck på en månad för att öppna den. Skriv in din förbrukning per månad under Inställningar → Pris (kWh, valfritt) så visas ungefär vad elen kostar i månaden – bara elpriset, utan skatt och avgifter.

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
Har priserna inte uppdaterats (det saknas priser för idag) visar Dag en röd ruta överst med vilken dag de senaste priserna gäller. Morgondagens priser visas under dagens när de finns, normalt från ca kl. 14.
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
