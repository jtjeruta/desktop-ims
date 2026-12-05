<div align="center">
  <h1 align="center">Inventory Management System</h1>
</div>

## Built With

-   [Next.js](https://nextjs.org/) - Frontend reactjs framework
-   [Nest.js](https://nestjs.com/) - Backend nodejs framework
-   [Postgres](https://www.postgresql.org/) - SQL database

## Prerequisites

-   [docker & docker compose](https://docs.docker.com/compose/) (optional) - makes setup a lot easier
-   [npm](https://nodejs.org/en/) - node package manager
-   [Postgres 16](https://www.postgresql.org/) (ignore if docker and docker compose is installed)

## Installation with docker

1. install development dependencies

```
  npm install
```

2. Install husky git hooks

```
  npx husky install
```

3. run the app with

```
  npm start
```

## Installation w/o docker

1. Start Postgres and create the `ims` database

```
  postgres://ims:ims@localhost:5432/ims
```

2. install development dependencies

```
  npm install
```

3. Install husky git hooks

```
  npx husky install
```

4. Open new terminal and install app dependencies

```
  cd app && npm install
```

5. Start the app

```
  npm run dev
```

6. Open new terminal and install backend dependencies

```
  cd backend && npm install
```

7. Start backend

```
  npm start
```

## Connecting to the database

```
postgres://ims:ims@localhost:5432/ims
```

## Deployment

Pushing to the production branch triggers deployment:

-   Server is deployed [here](https://dashboard.render.com/web/srv-ccb9atkgqg461mcodu70) through [render.com](https://dashboard.render.com/web/srv-ccb9atkgqg461mcodu70)

-   Frontend is deployed [here](https://desktop-ims.vercel.app) through [vercel.com](https://vercel.com/tristanjeruta/desktop-ims)

---

## Average Price/Cost Calculation

```
avePrice = (Σ(purchases.price * purchase.qty) + (product.price * product.qty)) / (Σ(purchases.quantity) + product.quantity)
```

## Docker Deployment

1. Build the docker images

```
  docker-compose -f docker-compose.prd.yml build
```

2. Login to docker hub

```
  docker login
```

3. Tag the images

```
  docker tag desktop-ims-app:latest jtjeruta/ims-app:latest
```

4. Push the images

```
  docker push jtjeruta/ims-app:latest
```
