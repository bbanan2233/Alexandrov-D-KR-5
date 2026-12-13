# Alexandrov-D-KR-5

**Контрольная работа № 5 по ТИП** · Александров Дмитрий Иванович · ЭФБО-16-25

Два проекта работают с общим набором задач из КР2. Первый проверяет целостность данных, второй запускает сервер и PostgreSQL в контейнерах.

| Задание | Что показать | Где смотреть |
| --- | --- | --- |
| 1 | Второй UPDATE вызывает ошибку 23514. ROLLBACK возвращает исходное значение | [Метод finishTask](practice-13/src/store.js) и [запуск](practice-13/tools/transaction.mjs) |
| 2 | PATCH меняет задачу № 4. Отдельный SELECT подтверждает запись | [Сквозные тесты](practice-13/tests/database/postgres.test.js) |
| 3 | Два контейнера в docker ps | [Dockerfile](practice-14/Dockerfile) и [Compose](practice-14/compose.yaml) |
| 4 | Ответ API и строка журнала с одинаковым идентификатором | [Метрики](practice-14/src/health.js), [логирование](practice-14/src/logger.js) и [GitHub Actions](.github/workflows/quality.yml) |

## Демонстрация на Windows

1. Запустите Docker Desktop с Linux-контейнерами. Откройте PowerShell в корне этого репозитория.
2. Выполните `powershell -NoProfile -File .\demo.ps1`. При первом запуске Docker загрузит образы. Проверки первых двух заданий идут в отдельной временной базе.
3. Посмотрите результат по адресу [http://localhost:5505/api/health](http://localhost:5505/api/health). Сопоставьте X-Request-Id с requestId в журнале. Повторный запуск команд для защиты описан в [памятке](practice-14/docs/DEMO.md).
4. Для остановки выполните `docker compose -f practice-14/compose.yaml down`. Том с данными приложения сохранится.

Можно запускать по частям. Отдельные инструкции есть в [ПР13](practice-13/README.md) и [ПР14](practice-14/README.md). Установка Node.js на основной компьютер для запуска через Docker не требуется.

## Основа работы

[Стартовые материалы преподавателя](https://github.com/dmgimatdinov/TIP-JS/tree/0f43c218c363131c0b8ebed235873612f7bf803d/practices) и [сценарии КР2](https://github.com/bbanan2233/Alexandrov-Dmitriy-EFBO-16-25/tree/main/practice-06). Для контроля повторяется фильтр по приоритету high и статусу completed=false. До изменения получаются задачи 4, 13, 34, после изменения — 13 и 34.
