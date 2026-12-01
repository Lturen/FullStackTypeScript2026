Salasanoja ei ikinä tallenneta tietokantaan,
sen sijaan salasanasta muodostetaan hashattu koodi mikä tallennetaan tietokantaan.
Käytetään tarkoitukseen suunniteltua salasanahashia, kuten Argon2idia.

JWT tokeniin ei tallenneta salasanan tietoja,
tokeni pitää sisällään dataa roolista, ja oikeuksista.

access token säilytetään java scriptin muistissa,
reffresh token säilytetään http-only cookiessa.
Cookie estää java scripti lukemasta tokenia, tietoturvallisuuteen liittyvä ominaisuus, jossa pyritään minimoimaan tietoturva riskit.
Vuotanut tokenin data mahdollistaisi käyttäjän esiintymisen toisena käyttäjänä, ja on validi riski.

(http oli suojaamaton)
https yhteys, tällä salataan seuraavat:

kirjautumistiedot,
JWT-tokenit,
cookiet,
api-liikenteen.

Käyttäjän syötteen validointi:

Frontendissä tehdään käyttäjäystävällinen validointi, onko sähköpostissa vaikka miukumauku.
Todellinen validointi tehdään aina backendissä, jossa tarkastetaan salasanan pituus, käyttäjänimen pituus && sama kuin hashattu tietokannan salasana yms.
Validointi suoritetaan myös apipyynnön rakenteeseen.

Rate-liming:
Tällä rajoitetaan salasanan arvaaminen esim. viiteen kertaan tietyn aikarajan sisään.
Pyritään välttämään brute force hyökkäystä, jossa salasana koitetaan arvata väkisin.

HELMET:
express sovellukseen voidaan lisätä helmet kirjasto, mikä parantaa (res) eli responsen turvallisuutta.
Responsessa on header dataa, ja helmet on juuri se kirjasto jolla parannetaan vastauksen turvallisuutta, lisäämällä siihen kirjaston suomia http headereita.

Vähimmät oikeudet:
käyttäjälle annetaan juuri minimin mukaiset oikeudet.
Kirjautunut käyttäjä ei voi muokata toisen käyttäjän tietoja, ja tähän pureudutaan seuraavilla keinoilla:

-rooleilla
-authorize-middlewarella

Erinlaisia Authentication toimintoja:

Istuntopohjainen authentication
-kirjautuessa järjestelmään antaa käyttäjälle session id:n cookien sisällä, jokaisessa pyynnössä cookie lähetetään takaisin serverille.
Tuolloin ei tarvita athenticationia kun http pyynnön sisällä data sisältää kaiken istunnon aikana tehdystä.

Token pohjainen athentication JWT tokenilla:
"json web token", kirjautuessa käyttäjälle annetaan allekirjoitettu tokeni lupineen, mitä käyttäjä saa tehdä. Tuo tokeni sitten kestää istunnon ajan, toki järjestelmissä voi olla että passiivinen käyttäjä kirjataan ulos tietyn ajan jälkeen.

OAuth 2.0 and OpenID Connect:
Tässä mallissa kirjaudutaan käyttäen toista sovellusta esim. google.
Tarkoittanee seuraavaa:
Kun aplikaatio tarjoaa mahdollisuutta kirjautua käyttäen googlea, ohjaa googlen kirjautumisalustalle.
Onnistunut kirjautuminen ohjaa sinun takaisin alkuperäiseen sovellukseen.
Tämän myötä server antaa sinulle lyhytaikaisen authorization koodin, ja vaihdat sen googlen kanssa pääsy (access) tokenin sekä id tokenin kanssa (jwt token).
Nykyaikainen ratkaisu.
Id token sisältää käyttäjän datan (sähköposti, nimi, osoite ym.) Järjestelmä vertaa löytyykö vastaavilla tiedoilla käyttäjää, jos ei, luo uuden oheisilla tiedoilla.
Tästä lähin järjestelmä antaa kirjautuessa sovelluksen oman jwt tokenin, eikä ulkopuolista authentication validointia tehdä.
OpenID Connect (OIDC) on OAuth 2.0:n päälle rakennettu kerros.

TWJ token (JSON WEB TOKEN)

tokenin on vain kolme merkkijonoa joka on eroteltu "{}" sulkeilla.

Ensimmäinen osia (header) sisältää tiedon minkälainen tokeni on kyseessä, sekä algoritmin.

Kun server saa pyynnön jossa on mukana jwt tokeni, se laskee uudelleen allekirjoituksen ja vertaa sitä tokenin allekirjoitukseen.
Jos vastaavat toisiaan, tokeni on oikea.

![alt text](image-1.png)
algoritmi kertoo miten tokeni on koodattu, esim. käyttäen "alg": "HS256".
Milloin tokeni luetaankaan, kertoo tokeni on allekirjoitettu käyttäen HMAC-SHA256.

![alt text](image.png)
Toinen on (pay loads)
Kertoo käyttäjästä.

![alt text](image-2.png)
Allekitjoitus luodaa headeristä sekä payloadista.
Ne yhdistetään pisteellä".".
Allekirjoitus kirjoitetaan headeristä löytyvällä alg: syntaksin perusteella.

![alt text](image-3.png)
Lopputulos voi olla tuon näköinen.

Refresh token on hieman pidempi ikäisempi kuin access token.
noin 7pv. Tämä tokeni tallennetaan selaimessa toivivaan httponlycookiien, joten sitä ei ikinä lähetetä apille.
Javascript ei voi lukea tuota cookieta, joten turvallinen.

Token rotation:
Kun access token vanhenee, luodaan uudet tokenit.
Tietokonnasta poistetaan vanhat tiedot tokeneista, kutsutaan token rotaatioksi.