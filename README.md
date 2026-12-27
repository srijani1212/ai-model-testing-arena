# AI Model Testing Arena

AI Model Testing Arena is a platform for comparing and evaluating different LLMs using a common set of test cases.

The application uses Spring Boot to manage evaluations, background jobs, results, and metrics. A separate FastAPI service handles requests to the selected LLM providers, while the React frontend provides the evaluation dashboard and queue monitoring.

## Tech Stack

- **Frontend:** React, TypeScript, Vite
- **Backend:** Java 17, Spring Boot
- **AI Service:** Python, FastAPI
- **Message Broker:** RabbitMQ
- **Database:** MongoDB
- **Containerization:** Docker, Docker Compose

## Getting Started

### Prerequisites

- Docker Desktop
- API key for at least one supported LLM provider

### Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/srijani1212/ai-model-testing-arena.git
   cd ai-model-testing-arena
   ```

2. Create your environment file:

   ```bash
   copy .env.example .env
   ```

3. Add your API keys to `.env`. Configure at least one provider.

4. Start the application:

   ```bash
   docker compose up --build
   ```

5. Open the application:

   **http://localhost:3000**

Docker Compose starts the frontend, Spring Boot backend, FastAPI service, MongoDB, and RabbitMQ.

The frontend communicates with Spring Boot through Nginx, and Spring Boot sends evaluation requests to the FastAPI service.

## Running Services Individually

For local development, the services can also be started separately.

- **Spring Boot:** Requires Java 17+ and Maven. Run `mvn spring-boot:run` from `backend-spring-boot`. MongoDB and RabbitMQ must be available.
- **FastAPI:** Install dependencies using `pip install -r ai-service-fastapi/requirements.txt`, then run `uvicorn main:app --app-dir ai-service-fastapi --reload`.
- **React:** Run `npm install` followed by `npm run dev`.

## Configuration

Provider API keys are managed through environment variables and accessed by the backend services.

Keep API keys and other credentials in `.env`. Never expose them through frontend variables prefixed with `VITE_` or commit them to the repository.
