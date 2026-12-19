# Глоссарий VoiceTutor

Проектно-технологическая практика ИТМО. Тема ВКР — «Исследование эффективности голосового интерфейса для образовательных веб-приложений».

[Открыть глоссарий](https://zaharenkoliza.github.io/voicetutor-glossary-itmo/) · [Посмотреть карту WER](https://zaharenkoliza.github.io/voicetutor-glossary-itmo/#map/wer) · [Пример ответа API](https://zaharenkoliza.github.io/voicetutor-glossary-itmo/api/v1/terms/wer.json)

## Развёртывание в Docker

**[Скачать полный комплект VoiceTutor-Docker-v1.0.zip](https://github.com/zaharenkoliza/voicetutor-glossary-itmo/releases/download/docker-v1.0/VoiceTutor-Docker-v1.0.zip)** · [Релиз и контрольная сумма](https://github.com/zaharenkoliza/voicetutor-glossary-itmo/releases/tag/docker-v1.0)

В комплекте есть исходный код сервера на Go, интерфейс, данные, Dockerfile, Compose, готовые образы Linux для AMD64 и ARM64, сценарий автоматической проверки и четыре протокола. Для запуска готового образа нужен Docker с поддержкой Linux-контейнеров. Папка `images` находится внутри ZIP из релиза.

1. Распакуйте архив и откройте терминал в папке с `images` и `voicetutor-glossary`.
2. Загрузите один образ. Для Intel или AMD x86-64 выполните `docker load -i images/glossary-linux-amd64.tar`. Для Apple Silicon или Linux ARM64 выполните `docker load -i images/glossary-linux-arm64.tar`.
3. Запустите контейнер и проверьте состояние сервера.

```sh
docker run -d --name vt-glossary -p 127.0.0.1:8080:8080 --read-only voicetutor-glossary:1.0
docker exec vt-glossary /glossary healthcheck
```

При успешной проверке сервер выведет `ok`. Откройте [интерфейс](http://127.0.0.1:8080/), [состояние сервера](http://127.0.0.1:8080/api/v1/health.json) или [карточку WER](http://127.0.0.1:8080/api/v1/terms/wer.json). Для остановки и удаления контейнера выполните `docker stop vt-glossary` и `docker rm vt-glossary`.

## Сборка из исходного кода

В корневой папке репозитория или распакованного комплекта выполните

```sh
cd voicetutor-glossary
docker compose up --build -d
docker compose exec -T glossary /glossary healthcheck
```

Для остановки выполните `docker compose down`. [Подробная инструкция и описание API](voicetutor-glossary/README.md) · [Исходный код](voicetutor-glossary/) · [Dockerfile](voicetutor-glossary/Dockerfile) · [Compose](voicetutor-glossary/compose.yaml)

## Контрольный запуск 19 декабря 2026 г.

[GitHub Actions](https://github.com/zaharenkoliza/voicetutor-glossary-itmo/actions/runs/50494337192) собрал образы на двух архитектурах. На каждой проверен запуск после сборки и после загрузки сохранённого образа командой `docker load`. Во всех четырёх случаях Docker сообщил `running healthy`. Сервер вернул 51 карточку и 5 разделов. Проверены 63 связи, 14 источников и ответы сервера на ошибочные запросы.

| Платформа | После сборки | После загрузки из архива |
| --- | --- | --- |
| Linux AMD64 | [Протокол сборки и запуска](evidence/docker-v1.0/build-amd64.txt) | [Протокол повторного запуска](evidence/docker-v1.0/load-amd64.txt) |
| Linux ARM64 | [Протокол сборки и запуска](evidence/docker-v1.0/build-arm64.txt) | [Протокол повторного запуска](evidence/docker-v1.0/load-arm64.txt) |

Для повторения проверки в каталоге `voicetutor-glossary` выполните `python3 scripts/verify_docker.py`. Результат записывается в `docker-check.txt`.

[Сценарий проверки](voicetutor-glossary/scripts/verify_docker.py) · [Конфигурация GitHub Actions](.github/workflows/verify.yml) · [Версия исходников](https://github.com/zaharenkoliza/voicetutor-glossary-itmo/tree/5824298d88cc0652436b40fff915da75a63c0452) · [Лицензии](THIRD_PARTY_NOTICES.txt)
