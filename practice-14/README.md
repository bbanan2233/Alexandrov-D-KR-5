# ПР14. Контейнеры, состояние API и журнал

Два сервиса описаны в [compose.yaml](compose.yaml). `db` запускает PostgreSQL 17 и при первом старте применяет схему и данные из sql. `api` запускает Express под Node.js 24. Node.js на компьютере для этого не нужен.

## Быстрый запуск из PowerShell

Откройте терминал в папке `practice-14` при запущенном Docker Desktop. При первом запуске создайте файл настроек. Сохраните этот файл для повторного запуска с тем же томом БД.

```powershell
if (!(Test-Path .env)) {
  "POSTGRES_PASSWORD=$([guid]::NewGuid().ToString('N'))" | Set-Content .env -Encoding ascii
}
docker compose up --build -d --wait
docker ps
curl.exe -i http://localhost:5505/api/health
docker compose logs --tail 10 api
```

Если переменная POSTGRES_PASSWORD уже задана в PowerShell, она имеет приоритет над .env. Для остановки используйте `docker compose down`. Содержимое именованного тома сохранится.

[Проверка контейнеров и API](docs/DEMO.md) · [Эксплуатация](docs/OPERATIONS.md) · [Изменения](CHANGELOG.md)

## Автоматические проверки

`npm ci` и `npm run quality` требуют Node.js 24. `npm run release:check` дополнительно проверяет БД и документы. Для него задайте DATABASE_URL отдельной пустой базы с суффиксом `_test`. Тесты восстанавливают учебный набор. Не используйте для них рабочие данные. Проверка уже запущенного сервиса выполняется командой `npm run smoke`.
