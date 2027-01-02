# HTF · Human Trust Federation

[English](https://htf.network/) · [Русский](https://htf.network/ru/) · [Homo Sapience](https://homosapience.org/)

На сайте опубликованы предложения к [манифесту](https://htf.network/ru/#manifest) и [статьям 2–3 и 10–14 устава](https://htf.network/ru/#changes) в связи с HInP 0.2. Они остаются проектом для обсуждения. В интерактивном каталоге можно сравнить подтверждение участия, право голоса и статус бюллетеня. Отказ от метода открывает путь к запросу альтернативы. Заявления формируются локально.

## Архив документов 0.1

| Документ | English | Русский |
| --- | --- | --- |
| Манифест | [PDF](public_html/HTF-Manifest-EN.pdf) · [DOCX](public_html/HTF-Manifest-EN.docx) | [PDF](public_html/HTF-Manifest-RU.pdf) · [DOCX](public_html/HTF-Manifest-RU.docx) |
| Проект устава | [PDF](public_html/HTF-Charter-EN.pdf) · [DOCX](public_html/HTF-Charter-EN.docx) | [PDF](public_html/HTF-Charter-RU.pdf) · [DOCX](public_html/HTF-Charter-RU.docx) |

[Human Internet Protocol](https://hinp.org/) описывает условия доступа и решения получателя. История до разделения сохранена в [исходном проекте](https://github.com/tulubyev/hinp/tree/c81b6d08a92fd6d1addb95bf4ea00c918e7472d3/public_html/federation).

Сайт статический. Примеры работают в браузере с вымышленными данными. Удостоверения не выдаются, подписи не проверяются. Английская и русская страницы используют общие стили, шрифты и JavaScript внутри этого проекта.

## Локальная проверка

Из корня репозитория запустите команды с Python 3. Для проверки синтаксиса JS нужен Node.js.

```sh
python3 tools/check_site.py
python3 tools/package_site.py
python3 -m http.server 8080 --bind 127.0.0.1 --directory public_html
```

Откройте [английскую страницу](http://127.0.0.1:8080/) и [русскую страницу](http://127.0.0.1:8080/ru/). Переход на hinp.org ведёт на публичный сайт в том же языке. При добавлении публичных файлов обновите список FILES в скрипте упаковки. Для обычного хостинга распакуйте `dist/htf.network.zip` в корень домена.

## Поиск и мобильная версия

[Карта сайта](https://htf.network/sitemap.xml) содержит канонические страницы `/` и `/ru/`. При изменении заголовка или описания обновите соответствующие поля Open Graph и JSON-LD в обеих версиях. Убедитесь, что мониторинг HTTPS на сервере принимает новые заголовки. Перед публикацией скрипт проверяет метаданные и ссылки в исходных файлах и готовом архиве.

На ширинах 320, 390, 768 и 1280 пикселей проверьте меню, смену языка с сохранением раздела, кнопки примера и загрузку документов. Для WOFF2 использована локальная версия Inter с латиницей и кириллицей. Сохранены исходные WOFF и лицензия. Изображения `preview-en.jpg` и `preview-ru.jpg` предназначены для предпросмотра ссылок.

## Docker Compose

Один сервис `htf`, Caddy на внутреннем порту 8080. Нужны внешняя сеть `traefik-public`, точка входа `websecure` и резолвер `letsencrypt`. Проверьте конфигурацию и соберите образ заранее.

```sh
docker compose -p htf config --quiet
docker compose -p htf build htf
```

При первом переносе согласуйте остановку прежнего маршрута для htf.network. Два маршрута одного домена одновременно не запускайте. Для самостоятельного запуска после переноса используйте следующие команды.

```sh
docker compose -p htf up -d --no-build --wait htf
curl -fsS https://htf.network/ | grep -F '<html lang="en">'
curl -fsS https://htf.network/ru/ | grep -F '<html lang="ru">'
```

При обновлении проверьте переходы между сайтами и сохранение выбранного раздела при смене языка. Для возврата к предыдущей версии пересоберите этот сервис из проверенного коммита.
