# StartupSpace

Крос-платформний робочий простір для командної роботи над стартап-проєктами (ASP.NET Core + React TypeScript PWA + PostgreSQL + SignalR + Docker).

## Швидкий запуск через Docker

1. Скопіюй змінні середовища: `cp .env.example .env`
2. Запусти контейнери: `docker compose up --build`

- **Frontend (PWA):** http://localhost:3000
- **Health Check:** http://localhost:3000/health