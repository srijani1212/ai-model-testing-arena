# AI Model Testing Arena

A web-based platform to evaluate and compare AI models based on response accuracy, latency, token usage, and estimated API cost.

## Features

- **Multi-Model Testing:** Compare Gemini 3.5 Flash-Lite, GLM 5.3, and Nemotron 3.5 Super VL.
- **Response Evaluation:** Supports Exact, Case-Insensitive, Contains, and Semantic matching.
- **Performance Metrics:** Measures response time, token usage, and estimated API cost.
- **Quick Test:** Evaluate model responses against an expected answer.
- **Benchmark Testing:** Run evaluation test cases across multiple models.
- **Async Processing:** Uses RabbitMQ for asynchronous evaluation workflows.

## Tech Stack

| Component | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Java, Spring Boot |
| AI Service | Python, FastAPI |
| AI Integration | Google Gemini API, OpenRouter |
| Database | MongoDB Atlas |
| Messaging | RabbitMQ |
| Deployment | Vercel, Render |

## Architecture

- **Frontend:** Provides the interface for submitting questions and viewing evaluation results.
- **Spring Boot Backend:** Handles API requests and coordinates evaluation workflows.
- **FastAPI Service:** Integrates with AI providers, processes responses, and evaluates model outputs.
- **MongoDB:** Stores evaluation-related data.
- **RabbitMQ:** Supports asynchronous task processing.

## Live Demo

[AI Model Testing Arena](https://ai-model-testing-arena.vercel.app/)

## Configuration

Configure the following environment variables before running the application:

- `GEMINI_API_KEY`
- `OPENROUTER_API_KEY`

---

Built to explore LLM evaluation, multi-model comparison, and AI application development.
