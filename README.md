## Бронирования билетов

### Установка

```bash
npm ci
```

### Запуск

#### 1) Поднять PostgreSQL через docker-compose

Переменные окружения:
Создать .env с

- `POSTGRES_HOST`
- `POSTGRES_PORT`
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `POSTGRES_DB`
- `PORT`

```bash
docker-compose up -d
```

#### 2) Запустить миграции

```bash
npm run migration:run
```

#### 3) Запустить приложение

Запуск:

```bash
npm run start:dev
```
