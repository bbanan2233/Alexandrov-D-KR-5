# Проверка контейнеров и API

Команды выполняются в PowerShell из папки `practice-14` после [запуска проекта](../README.md).

## Состояние контейнеров

```powershell
docker ps
```

У контейнеров `kr5-api-1` и `kr5-db-1` должен быть статус `healthy`. По адресу [http://localhost:5505/api/health](http://localhost:5505/api/health) доступны состояние подключения к базе, время работы процесса в секундах и объём занятой памяти в МиБ.

## Проверка ответа и журнала

```powershell
curl.exe -i http://localhost:5505/api/health
docker compose logs --tail 10 api
```

Заголовок `X-Request-Id` в ответе и поле `requestId` в журнале содержат один и тот же идентификатор. По нему можно найти нужную запись среди нескольких запросов к одному адресу.

## Поведение при остановке учебной базы

Дополнительная проверка временно останавливает только сервис `db`.

```powershell
docker compose stop db
curl.exe -i http://localhost:5505/health/live
curl.exe -i http://localhost:5505/health/ready
docker compose start db
```

Пока база остановлена, маршрут `/health/live` возвращает HTTP 200, поскольку процесс сервера работает. Маршрут `/health/ready` возвращает HTTP 503. После запуска PostgreSQL и восстановления связи с базой повторный запрос к `/health/ready` возвращает HTTP 200.

## Остановка проекта

```powershell
docker compose down
```

Данные PostgreSQL сохраняются в томе `tasks`.
