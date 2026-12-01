# chap12 – Full stack

React (Vite) → Express API → Prisma → PostgreSQL, kaikki Dockerissa.

| Palvelu  | Osoite                |
| -------- | --------------------- |
| Frontend | http://localhost:5173 |
| API      | http://localhost:8002 |
| Postgres | localhost:5435        |

Frontendin Vite-proxy ohjaa `/api`-pyynnöt API:lle, joten CORSia ei tarvita.

## Käyttöönotto

1. Kopioi `.env.example` tiedostoksi `.env` ja täytä arvot.
2. Käynnistä: `docker compose up --build` (tai `docker compose up --build --watch`).
3. Avaa http://localhost:5173.

Jos build antaa virheen `additional privileges requested`, rakenna imaget erikseen:

```bash
docker build -t chap12-api .
docker build -t chap12-frontend ./chap12-frontend
docker compose up --no-build
```

## Kehitys ilman API- ja frontend-kontteja

```bash
npm ci                             # API:n paketit
npm install -C chap12-frontend     # frontendin paketit
docker compose up -d db            # vain tietokanta
npm run db:generate
npx prisma migrate deploy
npm run dev                        # API, portti 8000
npm run dev -C chap12-frontend     # toisessa terminaalissa
```

Pysäytä ensin Dockerin `frontend`-kontti, jotta portti 5173 on vapaa.

## Muutokset chap11:een

- Uusi reitti `GET /api/v1/posts/mine`: omat postaukset, myös luonnokset.
- Uusi frontend kansiossa `chap12-frontend`.
- Access token on vain muistissa ja refresh token httpOnly-evästeessä.
- Refresh-pyyntöjä on käynnissä vain yksi kerrallaan, koska saman refresh tokenin
  uudelleenkäyttö mitätöi kaikki käyttäjän istunnot.

  Vastaan Villen kysymyksiin:

  React front ja express api yhdistettiin siten että react lähettää http pyynnön selaimen omalla fetch pyynnöllä, pyyntö on json muotoa joka sisältää headerin sekä pyynnön. Pyyntö ohjautuu itse tehtyyn api.ts tiedostoon, jossa on pyynnöille omat middlewarensa.
  Middleware lukee pyynnön ja prisma kääntää kyselyn sql syntaksiin, tietokannasta haetaan postaus ja data palaa samaareittiä takaisin. Middlewaren next funktio sitten ohjaa pyynnön eteenpäin, tai palauttaa sen takaisin.
