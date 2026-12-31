package com.arena.eval.controller;

import com.arena.eval.client.FastApiClient;
import com.arena.eval.model.*;
import com.arena.eval.repository.*;
import com.arena.eval.service.JobQueueService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
public class EvaluationController {

    private final JobQueueService queue;
    private final FastApiClient fastApi;
    private final EvaluationRepository evaluations;
    private final TestCaseRepository testCases;
    private final ModelResponseRepository responses;
    private final EvaluationMetricRepository metrics;
    private final JobRepository jobs;
    private final DeadLetterQueueRepository deadLetters;

    public record CreateCase(
            @NotBlank String question,
            @NotBlank String expectedAnswer,
            TestCase.MatchType matchType,
            String category
    ) {}

    public record CreateEvaluation(
            @NotBlank String title,
            String description,
            @NotEmpty List<String> modelIds,
            @NotEmpty List<@Valid CreateCase> testCases
    ) {}

    public record QueueConfig(
            Integer concurrency,
            Integer maxRetries
    ) {}

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of(
                "status", "ok",
                "fastApiHealthy", fastApi.isHealthy()
        );
    }

@GetMapping("/models")
public Map<String, Object> models() {
    return Map.of("models", List.of(
            spec("gemini-3.5-flash-lite", "Gemini 3.5 Flash-Lite",
                    "google", "Google", 0.000075, 0.00030),
            spec("qwen-openrouter", "Nemotron 3.5 Super VL",
                    "openrouter", "OpenRouter", 0.0, 0.0),
            spec("groq-gpt-oss-120b", "GLM 5.3",
                    "openrouter", "OpenRouter", 0.0, 0.0)
    ));
}

public record QuickTestRequest(
        @NotBlank String question,
        @NotBlank String expectedAnswer,
        TestCase.MatchType matchType,
        @NotEmpty List<String> modelIds
) {}

@PostMapping("/quick-test")
public Map<String, Object> quickTest(
        @Valid @RequestBody QuickTestRequest request
) {
    Map<String, Object> payload = fastApi.evaluateTestCase(
            id("quick"),
            request.question(),
            request.expectedAnswer(),
            request.matchType() == null
                    ? TestCase.MatchType.EXACT
                    : request.matchType(),
            request.modelIds()
    );

    List<Map<String, Object>> results = new ArrayList<>();

    Object rawResults = payload.get("results");

    if (rawResults instanceof List<?> items) {
        for (Object item : items) {
            if (!(item instanceof Map<?, ?> raw)) {
                continue;
            }

            Map<String, Object> result = new LinkedHashMap<>();

            result.put("modelId", raw.get("model_id"));
            result.put("modelName", raw.get("model_name"));
            result.put("provider", raw.get("provider"));

            Map<String, Object> details = new LinkedHashMap<>();
            details.put("isPass", raw.get("is_pass"));
            details.put("cleanedResponse", raw.get("cleaned_response"));
            details.put("rawResponse", raw.get("raw_response"));
            details.put("errorMessage", raw.get("error_message"));
            details.put("latencyMs", raw.get("latency_ms"));
            details.put("totalTokens", raw.get("total_tokens"));
            details.put("estimatedCostUsd", raw.get("estimated_cost_usd"));

            result.put("result", details);
            results.add(result);
        }
    }

    return Map.of("results", results);
}
    private Map<String, Object> spec(
            String id,
            String name,
            String provider,
            String label,
            double inputCost,
            double outputCost
    ) {
        return Map.of(
                "id", id,
                "name", name,
                "provider", provider,
                "providerLabel", label,
                "costPer1kInputTokens", inputCost,
                "costPer1kOutputTokens", outputCost,
                "description", "Live provider model",
                "isLiveSupported", true
        );
    }

    @GetMapping("/benchmarks/presets")
    public Map<String, Object> presets() {
        return Map.of("presets", List.of(
                Map.of(
                        "id", "geography-capitals",
                        "title", "Capitals & Geography Arena",
                        "description", "Factual recall benchmark.",
                        "modelIds", List.of(
                                "gemini-3.5-flash-lite",
                                "qwen-openrouter"
                        ),
                        "cases", List.of(
                                Map.of(
                                        "question",
                                        "What is the capital of France?",
                                        "expectedAnswer", "Paris",
                                        "matchType", "EXACT",
                                        "category", "Geography"
                                ),
                                Map.of(
                                        "question",
                                        "What is the capital of Japan?",
                                        "expectedAnswer", "Tokyo",
                                        "matchType", "EXACT",
                                        "category", "Geography"
                                )
                        )
                )
        ));
    }

    @PostMapping("/evaluations")
    public ResponseEntity<Map<String, Object>> create(
            @Valid @RequestBody CreateEvaluation request
    ) {
        Instant now = Instant.now();

        Evaluation evaluation = Evaluation.builder()
                .id(id("eval"))
                .title(request.title().trim())
                .description(
                        request.description() == null
                                ? ""
                                : request.description().trim()
                )
                .modelIds(request.modelIds())
                .status(Evaluation.Status.DRAFT)
                .totalCases(request.testCases().size())
                .completedCases(0)
                .createdAt(now)
                .updatedAt(now)
                .build();

        evaluations.save(evaluation);

        List<TestCase> savedCases = new ArrayList<>();

        for (int i = 0; i < request.testCases().size(); i++) {

            CreateCase requestCase = request.testCases().get(i);

            TestCase testCase = TestCase.builder()
                    .id(id("tc"))
                    .evaluationId(evaluation.getId())
                    .question(requestCase.question().trim())
                    .expectedAnswer(requestCase.expectedAnswer().trim())
                    .matchType(
                            requestCase.matchType() == null
                                    ? TestCase.MatchType.EXACT
                                    : requestCase.matchType()
                    )
                    .category(
                            requestCase.category() == null
                                    || requestCase.category().isBlank()
                                    ? "General"
                                    : requestCase.category().trim()
                    )
                    .orderIndex(i)
                    .createdAt(now)
                    .build();

            savedCases.add(testCases.save(testCase));
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("evaluation", evaluation);
        response.put("testCases", savedCases);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping("/evaluations")
    public Map<String, Object> list() {
        return Map.of("evaluations", evaluations.findAll());
    }

    @PostMapping("/evaluations/{id}/submit")
    public ResponseEntity<Map<String, Object>> submit(
            @PathVariable String id
    ) {
        Job job = queue.enqueue(id);

        return ResponseEntity.accepted().body(Map.of(
                "message", "Evaluation submitted to background job queue",
                "jobId", job.getId(),
                "jobStatus", job.getStatus(),
                "evaluationId", id,
                "queueDepth", queue.getQueueStats().get("queuedJobs")
        ));
    }

    @GetMapping("/evaluations/{id}")
    public Map<String, Object> get(@PathVariable String id) {

        Evaluation evaluation = required(id);

        return Map.of(
                "evaluation", evaluation,
                "testCasesCount",
                testCases.findByEvaluationIdOrderByOrderIndexAsc(id).size(),
                "metrics", metrics.findByEvaluationId(id)
        );
    }

    @GetMapping("/evaluations/{id}/results")
    public Map<String, Object> results(@PathVariable String id) {

        Evaluation evaluation = required(id);

        List<ModelResponse> allResponses =
                responses.findByEvaluationId(id);

        List<TestCase> cases =
                testCases.findByEvaluationIdOrderByOrderIndexAsc(id);

        List<Map<String, Object>> matrix = new ArrayList<>();

        for (TestCase testCase : cases) {

            Map<String, Object> answers = new LinkedHashMap<>();

            for (ModelResponse response : allResponses) {

                if (testCase.getId().equals(response.getTestCaseId())) {

                    Map<String, Object> answer = new LinkedHashMap<>();

                    answer.put("modelName", response.getModelName());
                    answer.put(
                            "rawResponse",
                            Objects.toString(response.getRawResponse(), "")
                    );
                    answer.put(
                            "cleanedResponse",
                            Objects.toString(response.getCleanedResponse(), "")
                    );
                    answer.put("isPass", response.getIsPass());
                    answer.put("latencyMs", response.getLatencyMs());
                    answer.put("tokens", response.getTotalTokens());
                    answer.put(
                            "estimatedCostUsd",
                            response.getEstimatedCostUsd()
                    );
                    answer.put(
                            "errorMessage",
                            Objects.toString(response.getErrorMessage(), "")
                    );

                    answers.put(response.getModelId(), answer);
                }
            }

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("testCase", testCase);
            row.put("modelAnswers", answers);

            matrix.add(row);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("evaluation", evaluation);
        result.put("matrix", matrix);
        result.put("metrics", metrics.findByEvaluationId(id));

        return result;
    }

    @GetMapping("/evaluations/{id}/metrics")
    public Map<String, Object> metric(@PathVariable String id) {

        Evaluation evaluation = required(id);

        return Map.of(
                "evaluationId", id,
                "title", evaluation.getTitle(),
                "status", evaluation.getStatus(),
                "metrics", metrics.findByEvaluationId(id)
        );
    }

    @DeleteMapping("/evaluations/{id}")
    public Map<String, Object> delete(@PathVariable String id) {

        required(id);

        // Delete dependent records before deleting the evaluation.
        testCases.deleteByEvaluationId(id);
        responses.deleteByEvaluationId(id);
        metrics.deleteByEvaluationId(id);
        jobs.deleteByEvaluationId(id);
        deadLetters.deleteByEvaluationId(id);

        evaluations.deleteById(id);

        return Map.of("success", true);
    }

    @GetMapping("/queue/status")
    public Map<String, Object> status() {
        return Map.of(
                "stats", queue.getQueueStats(),
                "workers", queue.getWorkers()
        );
    }

@PostMapping("/queue/config")
public ResponseEntity<Map<String, Object>> updateQueueConfig(
        @RequestBody QueueConfig config
) {
    if (config.maxRetries() == null) {
        return ResponseEntity.badRequest().body(Map.of(
                "success", false,
                "message", "maxRetries is required"
        ));
    }

    try {
        queue.updateMaxRetries(config.maxRetries());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("maxRetries", queue.getMaxRetries());
        response.put("concurrencyUpdated", false);
        response.put(
                "message",
                "Maximum retries updated. Worker concurrency has not been changed."
        );

        return ResponseEntity.ok(response);

    } catch (IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of(
                "success", false,
                "message", ex.getMessage()
        ));
    }
}

@GetMapping("/queue/dlq")
public Map<String, Object> getDeadLetters() {
    return Map.of("dlq", queue.getDeadLetters());
}

@PostMapping("/queue/dlq/{id}/retry")
public ResponseEntity<Map<String, Object>> retryDeadLetter(
        @PathVariable String id
) {
    queue.retryDeadLetter(id);

    return ResponseEntity.accepted().body(Map.of(
            "success", true,
            "message", "Dead-letter job submitted for retry",
            "deadLetterId", id
    ));
}

@DeleteMapping("/queue/dlq")
public Map<String, Object> clearDeadLetters() {
    queue.clearDeadLetters();

    return Map.of(
            "success", true,
            "message", "Dead-letter records cleared"
    );
}

    private Evaluation required(String id) {
        return evaluations.findById(id)
                .orElseThrow(() ->
                        new NoSuchElementException("Evaluation not found"));
    }

    private static String id(String prefix) {
        return prefix + "-" + UUID.randomUUID();
    }
}
