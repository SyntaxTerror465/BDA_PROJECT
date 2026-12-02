# Library Management — Polyglot Persistence Capstone

This repository will implement a library network: titles, physical copies, members, branches, and loans in PostgreSQL, with MongoDB used for denormalized catalogue documents.

## Start the databases

The university-provided `docker-compose.yml` is the source of truth. Start only the two services this project needs:

   ```powershell
   docker compose --profile sql --profile doc up -d
   ```

3. Confirm both services are healthy:

   ```powershell
   docker compose ps
   ```

4. Stop it when finished (data remains):

   ```powershell
   docker compose down
   ```

## Clean rebuild

The SQL and Mongo initialization scripts run only when their database volume is first created. To recreate everything from scratch (this deletes local development data):

```powershell
docker compose down -v
docker compose --profile sql --profile doc up -d
```

## Project folders

- `postgres/initdb/` — SQL initialization scripts used by the university Docker Compose file. PostgreSQL runs them alphabetically on a clean volume.
- `PostgreSQL/` — original planning placeholders for schema, PL/pgSQL logic, views, security, and seed data.
- `MongoDB/` — catalogue document model, seed data, and required queries.
- `Documentation/` — report material and design decisions.
- `Screenshots/` — evidence for the report and live demo.

The existing PostgreSQL files are intentionally empty placeholders; the next implementation step is the schema design.
