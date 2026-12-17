<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# AI Model Testing Arena

Spring Boot owns evaluations, jobs, persisted results, and metrics. FastAPI calls the selected real LLM provider. React displays the live queue and evaluation dashboard.

View your app in AI Studio: https://ai.studio/apps/239de642-5f9b-4f5e-b306-1923393de14d

## Run all services

Copy `.env.example` to `.env` and set at least one provider key. Docker Desktop is required.


`docker compose up --build`

Open `http://localhost:3000`. The frontend proxies `/api` to Spring Boot, which calls FastAPI at `http://ai-eval-service:8000`.

## Local development

- Backend: use Java 17+, then run `mvn spring-boot:run` from `backend-spring-boot`. It defaults to an in-memory H2 database, so PostgreSQL is not required for a quick run.
- FastAPI: `pip install -r ai-service-fastapi/requirements.txt`; then `uvicorn main:app --app-dir ai-service-fastapi --reload`.
- React: `npm install`; then `npm run dev`. Set `VITE_BACKEND_URL` if Spring Boot is not on port 8080.

Provider keys are server-side environment variables only; never put them in `VITE_*` variables.
