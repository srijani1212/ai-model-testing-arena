import React from 'react';
import {
  Layers,
  Database,
  Server,
  Cpu,
  Workflow,
} from 'lucide-react';

const services = [
  {
    name: 'React + TypeScript',
    role: 'Frontend',
    port: '3000',
    description:
      'User interface for model selection, benchmark creation, results comparison, and queue monitoring.',
    technologies: 'Vite, Tailwind CSS',
    color: 'blue',
    icon: Layers,
  },
  {
    name: 'Java Spring Boot',
    role: 'Backend',
    port: '8080',
    description:
      'REST APIs, evaluation management, job orchestration, retries, and result persistence.',
    technologies: 'Java 17, Spring Boot 3, Spring Data MongoDB',
    color: 'emerald',
    icon: Server,
  },
  {
    name: 'Python FastAPI',
    role: 'AI Evaluation Engine',
    port: '8000',
    description:
      'Concurrent AI model execution, response evaluation, latency measurement, token usage, and cost calculation.',
    technologies: 'Python, FastAPI, Pydantic',
    color: 'amber',
    icon: Cpu,
  },
  {
    name: 'MongoDB',
    role: 'Database',
    port: '27017',
    description:
      'Stores evaluations, test cases, jobs, model responses, evaluation metrics, and dead-letter records.',
    technologies: 'MongoDB 7, Spring Data MongoDB',
    color: 'teal',
    icon: Database,
  },
  {
    name: 'RabbitMQ',
    role: 'Message Broker',
    port: '5672',
    description:
      'Queues evaluation jobs and delivers them to Spring Boot background workers.',
    technologies: 'RabbitMQ 3',
    color: 'orange',
    icon: Workflow,
  },
];

export const ArchitectureView: React.FC = () => {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">

      {/* Header */}
      <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>

          <div>
            <h2 className="text-xl font-bold">
              Microservices Architecture
            </h2>
            <p className="text-xs text-slate-400">
              React, Spring Boot, FastAPI, MongoDB and RabbitMQ
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-300">
          Spring Boot manages application APIs and evaluation workflows.
          FastAPI handles AI model execution, MongoDB stores application
          data, and RabbitMQ manages background evaluation jobs.
        </p>

        <div className="flex flex-wrap items-center gap-2 mt-5 text-xs font-mono">
          <span className="bg-blue-500/20 text-blue-300 px-3 py-2 rounded-lg">
            React
          </span>
          <span className="text-slate-500">→</span>
          <span className="bg-emerald-500/20 text-emerald-300 px-3 py-2 rounded-lg">
            Spring Boot
          </span>
          <span className="text-slate-500">→</span>
          <span className="bg-amber-500/20 text-amber-300 px-3 py-2 rounded-lg">
            FastAPI
          </span>
        </div>
      </div>

      {/* Services */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map((service) => {
          const Icon = service.icon;

          return (
            <div
              key={service.name}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-slate-700" />
                </div>

                <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-1 rounded">
                  Port {service.port}
                </span>
              </div>

              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {service.role}
              </p>

              <h3 className="text-base font-bold text-slate-900 mt-1">
                {service.name}
              </h3>

              <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                {service.description}
              </p>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <p className="text-xs text-slate-500">
                  {service.technologies}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Evaluation Flow */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <h3 className="text-base font-bold text-slate-900 mb-2">
          Evaluation Workflow
        </h3>

        <p className="text-sm text-slate-500 mb-5">
          How a benchmark evaluation moves through the application.
        </p>

        <ol className="space-y-4">
          {[
            ['1', 'React Frontend', 'User creates an evaluation and submits it.'],
            ['2', 'Spring Boot', 'Validates the request, saves evaluation data in MongoDB, and publishes a job to RabbitMQ.'],
            ['3', 'RabbitMQ', 'Holds the evaluation job until a Spring Boot worker consumes it.'],
            ['4', 'Spring Boot Worker', 'Calls FastAPI for each test case and saves model responses in MongoDB.'],
            ['5', 'FastAPI', 'Queries selected AI models concurrently and calculates evaluation results.'],
            ['6', 'MongoDB', 'Stores responses, metrics, job status, and dead-letter records.'],
            ['7', 'React Frontend', 'Displays evaluation results, metrics, and queue status.'],
          ].map(([number, title, description]) => (
            <li key={number} className="flex gap-4">
              <div className="w-7 h-7 shrink-0 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
                {number}
              </div>

              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  {title}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  {description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Responsibility Matrix */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <h3 className="text-base font-bold text-slate-900 mb-4">
          Architecture Responsibility Matrix
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="p-3">Component</th>
                <th className="p-3">Technology</th>
                <th className="p-3">Responsibility</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="p-3 font-semibold">Frontend</td>
                <td className="p-3">React, TypeScript</td>
                <td className="p-3">User interface and API communication</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold">Backend</td>
                <td className="p-3">Java 17, Spring Boot</td>
                <td className="p-3">REST APIs and job orchestration</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold">AI Engine</td>
                <td className="p-3">Python, FastAPI</td>
                <td className="p-3">AI model execution and evaluation</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold">Database</td>
                <td className="p-3">MongoDB</td>
                <td className="p-3">Persistent application data</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold">Message Broker</td>
                <td className="p-3">RabbitMQ</td>
                <td className="p-3">Background job messaging</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};