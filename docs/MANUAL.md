# Power buddy – manual

## Kom igång
Power buddy visar elpriset i ditt elområde och säger när det är bäst att starta disk, tvätt och laddning.
Första gången väljer du språk, elområde och hur din el debiteras. Skriv ditt postnummer, eller välj SE1–SE4 själv. Postnumret sparas inte – bara elområdet.
Debitering: inget är förvalt – välj det som står på elräkningen eller i avtalet (de flesta har Månadssnitt). Står det timpris på elräkningen, välj Per timme – då visar planen hela timmar (Disk fr. 23:00). Med Månadssnitt eller Fast pris visas planen ändå, men du sparar inget på att flytta förbrukningen.
Öppna appen, läs planen överst, stäng. Mer behövs inte.

## Dag
Fliken Dag visar en dag i taget – först idag. Svep åt vänster eller tryck › för imorgon (när priserna finns, ca kl. 13), åt höger eller ‹ för tidigare dagar. Tryck på rubriken (↺) för att komma tillbaka till idag.
Överst är en tidslinje: Nu (priset just nu) → när de två billigaste timmarna i följd börjar, bland alla priser som finns (snittpriset då, ▼ hur mycket lägre) → när priset stiger igen (▲ hur mycket). Punkterna har samma färg som staplarna: grönt = lägre, gult = normalt, rött = högre än dygnets snitt. Tiden gäller för allt du kan vänta med: disk, tvätt, dusch, laddning.
För en annan dag än idag visar den dygnets låga period (grönt) och höga period (rött), i tidsordning.
Är priset nu högst 5 % (minst 2 öre) över det lägsta står det bäst nu (gult) eller lågt pris (grönt), och hur länge det dröjer tills priset stiger (om 42 min).
prel. betyder preliminär: alla priser för natten är inte publicerade än. Morgondagens priser kommer ca kl. 13.
Om programmen inte kan starta samtidigt visas en rad per program med egen tid i stället.
Under tidslinjen visar Pris per timme hela dygnet: höjden är priset, färgen lägre (▼ grönt), normalt (● gult) eller högre (▲ rött) jämfört med dygnets snitt. Skiljer det mindre än 10 öre/kWh mellan dygnets lägsta och högsta timme är staplarna grå och appen säger Jämnt pris – då spelar det ingen roll när du startar. Priset står vid nu, billigaste och dyraste timmen. Timmar som passerat är tonade.
Priserna är utan skatt och avgifter, om du inte valt Med skatt och påslag under Inställningar → Pris.

## Så väljs tiden
Varje program har ett startfönster – när du kan trycka på start, t.ex. Disk 18:00–23:00. Appen föreslår aldrig en tid utanför fönstret.
För varje kvart i fönstret räknas snittpriset över hela programmets längd, även in i natten. Den billigaste starten är B.
Appen visar den tidigaste start som är högst 10 % dyrare än B (minst 2 öre). Då slipper du vänta en timme för att spara några öre. Marginalen ändrar du under Inställningar → Pris.

## Alla zoner
Fliken Zoner visar alla fyra elområden i rutor: priset nu (stort), dagens snitt och lägst–högst, färgat lägre/normalt/högre mot zonens eget snitt (grått vid jämnt pris). Ditt område har en ram.
Tryck på en ruta för att se den zonens dygn. Där finns Gör till mitt område.
Under rutorna visar ett linjediagram alla zoner i samma graf, så att skillnaden mellan t.ex. SE1 och SE4 syns.

## Månad
Månad: varje dag färgad efter medelpriset, med siffran i liten text. Under står månadens medel, lägsta och högsta dag, och jämförelse med förra månaden och samma månad i fjol.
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
