# student-records-docker

A small CRUD app for managing student records. I built it to practice Docker: the API, the database and a database viewer each run in their own container, and Docker Compose ties them together.

## Stack

- Node.js 22 + Express 5 (TypeScript)
- PostgreSQL 17
- Adminer (web UI for the database)
- Docker and Docker Compose

## Project structure

```
.
├── src/
│   ├── index.ts            # starts the server after the db is ready
│   ├── app.ts              # express setup, routes, error handling
│   ├── db.ts               # postgres connection + table creation
│   ├── validation.ts       # checks the student data before saving
│   └── routes/students.ts  # the CRUD endpoints
├── public/index.html       # simple page to manage students in the browser
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

## Containers

| Service | Image | Port | What it does |
|---|---|---|---|
| `api` | built from the `Dockerfile` | 3000 | Express API and web page |
| `db` | `postgres:17-alpine` | not exposed | Stores the data in the `pgdata` volume |
| `adminer` | `adminer` | 8080 | Lets you browse the database |

All three are on the same network (`student-net`), so the API reaches Postgres using the service name `db` as the hostname. The database port is not published to the host on purpose. Only the API and Adminer need to talk to it.

## Running it

You need Docker and Docker Compose installed.

```bash
git clone https://github.com/tuyisengeaurele/student-records-docker.git
cd student-records-docker
docker compose up -d --build
```

The defaults work as they are. If you want to change the database password or the port, copy the example env file and edit it before starting:

```bash
cp .env.example .env
```

Then open:

- Web page: http://localhost:3000
- Adminer: http://localhost:8080 (system: PostgreSQL, server: `db`, user: `postgres`, password: `postgres`, database: `student_records`)

If Docker runs inside a VM, replace `localhost` with the VM's IP address.

## API

| Method | Route | Description |
|---|---|---|
| GET | `/health` | API and database status |
| GET | `/api/students` | List all students |
| GET | `/api/students/:id` | Get one student |
| POST | `/api/students` | Add a student |
| PUT | `/api/students/:id` | Update a student |
| DELETE | `/api/students/:id` | Delete a student |

A student looks like this:

```json
{
  "firstName": "Ange",
  "lastName": "Tuyisenge",
  "email": "ange@example.com",
  "program": "Computer Engineering",
  "yearOfStudy": 4
}
```

Email has to be unique and `yearOfStudy` goes from 1 to 5.

Testing with curl:

```bash
# add
curl -X POST http://localhost:3000/api/students \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Ange","lastName":"Tuyisenge","email":"ange@example.com","program":"Computer Engineering","yearOfStudy":4}'

# list
curl http://localhost:3000/api/students

# update
curl -X PUT http://localhost:3000/api/students/1 \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Ange","lastName":"Tuyisenge","email":"ange@example.com","program":"Software Engineering","yearOfStudy":5}'

# delete
curl -X DELETE http://localhost:3000/api/students/1
```

## Docker commands I used

### Compose

```bash
docker compose up -d --build     # build the api image and start everything
docker compose ps                # see what's running and the health status
docker compose logs -f api       # follow the api logs (Ctrl+C to stop)
docker compose stop              # stop the containers, keep them
docker compose start             # start them again
docker compose restart api       # restart just the api
docker compose down              # remove containers and network, keep the data
docker compose down -v           # same, but also delete the database volume
```

### Images and containers

```bash
docker images                            # list images
docker build -t student-records-api .    # build the api image by hand
docker ps                                # running containers
docker ps -a                             # all containers, stopped ones too
docker logs student-records-api          # logs of one container
docker inspect student-records-api       # full details (network, env, mounts)
docker stats                             # live CPU and memory usage
```

### Getting inside containers

```bash
docker exec -it student-records-api sh
docker exec -it student-records-db psql -U postgres -d student_records
```

Inside `psql` you can run `SELECT * FROM students;` and leave with `\q`.

### Volumes and networks

```bash
docker volume ls
docker volume inspect student-records-docker_pgdata
docker network ls
docker network inspect student-records-docker_student-net
```

## Checking that the data persists

This is the part that shows why the volume matters.

1. Add a couple of students from the web page.
2. Run `docker compose down`. The containers are gone.
3. Run `docker compose up -d`.
4. Refresh the page. The students are still there because they live in the `pgdata` volume, not in the container.

Running `docker compose down -v` instead deletes the volume, and the list starts empty next time.

## Running without Docker

For local development you need a Postgres server running on your machine.

```bash
npm install
DB_HOST=localhost npm run dev
```

## Troubleshooting

- **Port already in use:** something else is on 3000 or 8080. Stop it, or change `PORT` in `.env`.
- **API keeps restarting:** check `docker compose logs api`. It waits for the database for about 30 seconds before giving up.
- **Want a clean start:** `docker compose down -v` then `docker compose up -d --build`.
