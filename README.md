# Data Quality Agent

[English demo](https://den8er.github.io/data-quality-agent/?lang=en) · [Демо на русском](https://den8er.github.io/data-quality-agent/?lang=ru)

Why did reported approval fall from 42% to 28%? Three synthetic snapshots have the same headline and different evidence. Inspect the executed SQL, query results and underlying records. The browser agent uses an explicit decision policy and runs real SQLite queries locally via sql.js. Its branching logic receives query results only.

Почему доля одобрений упала с 42% до 28%? Три набора данных дают одинаковую метрику. Агент сверяет отчёт с источником и выбирает следующую проверку по результату. Можно открыть SQL, результат запроса и все исходные строки. Сценарии охватывают пропуски в отчёте, снижение по каналу и недостаток данных.

## Run locally / Локальный запуск

```sh
python -m http.server 8000 --directory docs
```

Open http://localhost:8000. Rebuild the synthetic snapshots with `python fixtures.py`. Test the browser policy with `node test.cjs`.

## LLM agent / Агент с языковой моделью

Set `OPENAI_API_KEY` in the environment and run `python llm_agent.py partial`. Requires API access and uses billable model calls. The model chooses read-only tools, receives SQL results and writes its own conclusion. Each tool call prints its evidence. Choose a compatible model with `--model`.

Для запуска модели задайте ключ в переменной окружения. Доступные наборы: `lag`, `channel`, `partial`. Модель выбирает проверки сама. В API передаются результаты запросов к синтетическим данным. Публичное демо работает без ключа по воспроизводимым правилам. Тесты проверяют эти правила, качество выводов языковой модели оценивается отдельно.

SQLite runtime: sql.js 1.13.0, bundled license in docs/vendor/LICENSE.
