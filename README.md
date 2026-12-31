# AI Model Testing Arena

A full-stack platform to test, benchmark, and compare multiple Large Language Models (LLMs) using common prompts.

## Features

- **Multi-Model Testing:** Compare responses from multiple LLMs using the same prompt.
- **Response Evaluation:** Assess model responses against expected answers.
- **Performance Metrics:** Track response latency and token consumption.
- **Cost Estimation:** Display estimated API costs for model requests.
- **Async Processing:** Uses RabbitMQ to manage asynchronous evaluation workflows.
- **Result Storage:** Stores evaluation results using MongoDB.

## Tech Stack

- **Frontend:** React, TypeScript, Vite
- **Backend:** Java, Spring Boot
- **AI Service:** Python, FastAPI
- **Database:** MongoDB
- **Message Broker:** RabbitMQ
- **AI Models:** Gemini, GPT-OSS (via Groq)
- **Deployment:** Vercel, Render

## Architecture

React Frontend → Spring Boot Backend → FastAPI AI Service → LLM Providers

MongoDB stores evaluation results, while RabbitMQ supports asynchronous evaluation workflows.

## Live Demo

https://ai-model-testing-arena.vercel.app/
