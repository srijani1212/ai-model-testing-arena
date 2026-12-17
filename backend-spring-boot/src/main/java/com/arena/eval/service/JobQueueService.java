
package com.arena.eval.service;

import com.arena.eval.client.FastApiClient;
import com.arena.eval.model.*;
import com.arena.eval.repository.*;
import lombok.Getter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.core.QueueInformation;
import org.springframework.amqp.rabbit.core.RabbitAdmin;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
public class JobQueueService {

    private final FastApiClient client;
    private final EvaluationRepository evaluationRepository;
    private final MongoTemplate mongoTemplate;
    private final TestCaseRepository testCaseRepository;
    private final JobRepository jobRepository;
    private final EvaluationTaskRepository taskRepository;
    private final ModelResponseRepository responseRepository;
    private final EvaluationMetricRepository metricRepository;
    private final DeadLetterQueueRepository deadLetterRepository;
    private final JobPublisher jobPublisher;
    private final RabbitAdmin rabbitAdmin;

    private final Map<String, WorkerInfo> workers =
            new ConcurrentHashMap<>();

    @Getter
    private volatile int maxRetries;

    @Value("${arena.rabbitmq.queue}")
    private String queueName;

    @Getter
    public static class WorkerInfo {

        private final String id;
        private final String name;

        private volatile String status = "IDLE";
        private volatile String currentJobId;
        private volatile String currentEvaluationTitle;
        private volatile String currentModel;

        private volatile int currentTestCaseIndex;
        private volatile int totalTestCaseCount;
        private volatile int processedTasksCount;

        WorkerInfo(String id, String name) {
            this.id = id;
            this.name = name;
        }

        void start(String jobId, String title, int cases) {
            status = "BUSY";
            currentJobId = jobId;
            currentEvaluationTitle = title;
            totalTestCaseCount = cases;
            currentTestCaseIndex = 0;
        }

        void progress(int index, String model) {
            currentTestCaseIndex = index;
            currentModel = model;
        }

        void finish(boolean completed) {
            status = "IDLE";
            currentJobId = null;
            currentEvaluationTitle = null;
            currentModel = null;
            currentTestCaseIndex = 0;

            if (completed) {
                processedTasksCount++;
            }
        }
    }

    public JobQueueService(
            FastApiClient client,
            EvaluationRepository evaluationRepository,
            MongoTemplate mongoTemplate,
            TestCaseRepository testCaseRepository,
            JobRepository jobRepository,
            EvaluationTaskRepository taskRepository,
            ModelResponseRepository responseRepository,
            EvaluationMetricRepository metricRepository,
            DeadLetterQueueRepository deadLetterRepository,
            JobPublisher jobPublisher,
            RabbitAdmin rabbitAdmin,
            @Value("${arena.worker.max-retries:3}") int maxRetries
    ) {
        this.client = client;
        this.evaluationRepository = evaluationRepository;
        this.mongoTemplate = mongoTemplate;
        this.testCaseRepository = testCaseRepository;
        this.jobRepository = jobRepository;
        this.taskRepository = taskRepository;
        this.responseRepository = responseRepository;
        this.metricRepository = metricRepository;
        this.deadLetterRepository = deadLetterRepository;
        this.jobPublisher = jobPublisher;
        this.rabbitAdmin = rabbitAdmin;
        this.maxRetries = Math.max(1, maxRetries);
    }

    public Job enqueue(String evaluationId) {

        Evaluation evaluation = evaluationRepository.findById(evaluationId)
                .orElseThrow(() ->
                        new NoSuchElementException("Evaluation not found"));

        if (evaluation.getStatus() == Evaluation.Status.QUEUED
                || evaluation.getStatus() == Evaluation.Status.RUNNING) {
            throw new IllegalStateException(
                    "Evaluation is already queued or running");
        }

        List<TestCase> cases =
                testCaseRepository.findByEvaluationIdOrderByOrderIndexAsc(
                        evaluationId);

        if (cases.isEmpty()) {
            throw new IllegalStateException(
                    "Evaluation has no test cases");
        }

        responseRepository.deleteByEvaluationId(evaluationId);
        metricRepository.deleteByEvaluationId(evaluationId);

        List<Job> previousJobs =
                jobRepository.findByEvaluationId(evaluationId);

        for (Job previousJob : previousJobs) {
            List<EvaluationTask> oldTasks =
                    taskRepository.findByJobId(previousJob.getId());

            taskRepository.deleteAll(oldTasks);
        }

        Job job = Job.builder()
                .id(id("job"))
                .evaluationId(evaluationId)
                .status(Job.Status.QUEUED)
                .retryCount(0)
                .maxRetries(maxRetries)
                .scheduledAt(Instant.now())
                .build();

        job = jobRepository.save(job);

        evaluation.setStatus(Evaluation.Status.QUEUED);
        evaluation.setCompletedCases(0);
        evaluationRepository.save(evaluation);

        for (TestCase testCase : cases) {

            EvaluationTask task = EvaluationTask.builder()
                    .id(id("task"))
                    .jobId(job.getId())
                    .evaluationId(evaluationId)
                    .testCaseId(testCase.getId())
                    .status(EvaluationTask.Status.QUEUED)
                    .retryCount(0)
                    .createdAt(Instant.now())
                    .build();

            task = taskRepository.save(task);

            jobPublisher.publishTask(task.getId());
        }

        return job;
    }

    @RabbitListener(queues = "${arena.rabbitmq.task-queue}")
    public void consumeTask(String taskId) {

        String workerId = Thread.currentThread().getName();

        WorkerInfo worker = workers.computeIfAbsent(
                workerId,
                id -> new WorkerInfo(id, "RabbitMQ-Worker-" + id)
        );

        processTask(worker, taskId);
    }

    @SuppressWarnings("unchecked")
    
private void processTask(WorkerInfo worker, String taskId) {

    String workerId = worker.getId();

    // Atomically claim the task so only one worker processes it.
    if (!claimTask(taskId, workerId)) {
        log.info("Task {} already claimed or unavailable. Skipping.", taskId);
        return;
    }

    EvaluationTask task =
            taskRepository.findById(taskId).orElse(null);

    if (task == null) {
        log.error("Task {} not found after claiming.", taskId);
        return;
    }

    Job job = jobRepository.findById(task.getJobId()).orElse(null);

    Evaluation evaluation = evaluationRepository
            .findById(task.getEvaluationId()).orElse(null);

    TestCase testCase = testCaseRepository
            .findById(task.getTestCaseId()).orElse(null);

    if (job == null || evaluation == null || testCase == null) {
        task.setStatus(EvaluationTask.Status.FAILED);
        task.setErrorMessage("Job, evaluation or test case not found");
        taskRepository.save(task);
        return;
    }

    List<TestCase> cases =
            testCaseRepository.findByEvaluationIdOrderByOrderIndexAsc(
                    evaluation.getId());

    worker.start(job.getId(), evaluation.getTitle(), cases.size());

    int index = cases.indexOf(testCase) + 1;

    try {
        // Task is already PROCESSING because claimTask() updated it.

        job.setStatus(Job.Status.PROCESSING);
        job.setWorkerId(workerId);
        job.setStartedAt(
                job.getStartedAt() == null
                        ? Instant.now()
                        : job.getStartedAt()
        );
        jobRepository.save(job);

        evaluation.setStatus(Evaluation.Status.RUNNING);
        evaluationRepository.save(evaluation);

        worker.progress(
                index,
                String.join(", ", evaluation.getModelIds())
        );

        Map<String, Object> payload = client.evaluateTestCase(
                testCase.getId(),
                testCase.getQuestion(),
                testCase.getExpectedAnswer(),
                testCase.getMatchType(),
                evaluation.getModelIds()
        );

        if (payload == null
                || !(payload.get("results") instanceof List<?> results)) {
            throw new IllegalStateException(
                    "FastAPI returned an invalid response");
        }

        for (Object item : results) {

            if (!(item instanceof Map<?, ?> rawMap)) {
                continue;
            }

            Map<String, Object> result =
                    (Map<String, Object>) rawMap;

            ModelResponse modelResponse = ModelResponse.builder()
                    .id(id("resp"))
                    .evaluationId(evaluation.getId())
                    .testCaseId(testCase.getId())
                    .modelId(text(result, "model_id"))
                    .modelName(text(result, "model_name"))
                    .provider(text(result, "provider"))
                    .rawResponse(text(result, "raw_response"))
                    .cleanedResponse(text(result, "cleaned_response"))
                    .isPass(Boolean.TRUE.equals(result.get("is_pass")))
                    .matchScore(number(result, "match_score").doubleValue())
                    .latencyMs(number(result, "latency_ms").intValue())
                    .inputTokens(number(result, "input_tokens").intValue())
                    .outputTokens(number(result, "output_tokens").intValue())
                    .totalTokens(number(result, "total_tokens").intValue())
                    .estimatedCostUsd(
                            BigDecimal.valueOf(
                                    number(result, "estimated_cost_usd")
                                            .doubleValue()
                            )
                    )
                    .errorMessage(text(result, "error_message"))
                    .evaluatedAt(Instant.now())
                    .build();

            responseRepository.save(modelResponse);
        }

        task.setStatus(EvaluationTask.Status.COMPLETED);
        task.setCompletedAt(Instant.now());
        task.setErrorMessage(null);
        taskRepository.save(task);

        long completed = taskRepository.countByJobIdAndStatus(
                job.getId(),
                EvaluationTask.Status.COMPLETED
        );

        evaluation.setCompletedCases((int) completed);
        evaluationRepository.save(evaluation);

        long total = taskRepository.findByJobId(job.getId()).size();

        if (completed == total && claimFinalization(job.getId())) {

            aggregate(evaluation, (int) total);

            Job latestJob = jobRepository.findById(job.getId())
                    .orElseThrow();

            latestJob.setStatus(Job.Status.COMPLETED);
            latestJob.setCompletedAt(Instant.now());
            jobRepository.save(latestJob);

            evaluation.setStatus(Evaluation.Status.COMPLETED);
            evaluationRepository.save(evaluation);

            log.info("Evaluation job {} completed", job.getId());
        }

        worker.finish(true);

    } catch (Exception ex) {

        log.error("Task {} failed", taskId, ex);

        int retries = task.getRetryCount() == null
                ? 0 : task.getRetryCount();

        task.setErrorMessage(
                Optional.ofNullable(ex.getMessage())
                        .orElse("Unknown processing error")
        );

        worker.finish(false);

        if (retries < maxRetries) {

            task.setRetryCount(retries + 1);
            task.setStatus(EvaluationTask.Status.QUEUED);
            taskRepository.save(task);

            jobPublisher.publishTask(task.getId());

            log.warn("Task {} scheduled for retry {}/{}",
                    taskId, retries + 1, maxRetries);

        } else {

            task.setStatus(EvaluationTask.Status.DEAD_LETTER);
            task.setCompletedAt(Instant.now());
            taskRepository.save(task);

            job.setStatus(Job.Status.DEAD_LETTER);
            job.setCompletedAt(Instant.now());
            job.setErrorMessage(task.getErrorMessage());
            jobRepository.save(job);

            evaluation.setStatus(Evaluation.Status.FAILED);
            evaluationRepository.save(evaluation);

            deadLetterRepository.save(
                    DeadLetterQueueItem.builder()
                            .id(id("dlq"))
                            .jobId(job.getId())
                            .evaluationId(evaluation.getId())
                            .evaluationTitle(evaluation.getTitle())
                            .retryCount(retries)
                            .errorReason(task.getErrorMessage())
                            .payloadJson(
                                    "{\"taskId\":\"" + taskId + "\"}"
                            )
                            .failedAt(Instant.now())
                            .build()
            );

            log.error("Task {} moved to dead-letter records", taskId);
        }
    }
}

    private void aggregate(Evaluation evaluation, int total) {

        List<ModelResponse> all =
                responseRepository.findByEvaluationId(evaluation.getId());

        for (String modelId : evaluation.getModelIds()) {

            List<ModelResponse> results = all.stream()
                    .filter(r -> modelId.equals(r.getModelId()))
                    .toList();

            int passed = (int) results.stream()
                    .filter(r -> Boolean.TRUE.equals(r.getIsPass()))
                    .count();

            int errors = (int) results.stream()
                    .filter(r -> r.getErrorMessage() != null
                            && !r.getErrorMessage().isBlank())
                    .count();

            List<Integer> latencies = results.stream()
                    .map(ModelResponse::getLatencyMs)
                    .filter(Objects::nonNull)
                    .sorted()
                    .toList();

            int average = latencies.isEmpty()
                    ? 0
                    : (int) Math.round(
                            latencies.stream()
                                    .mapToInt(Integer::intValue)
                                    .average()
                                    .orElse(0)
                    );

            int p95 = latencies.isEmpty()
                    ? 0
                    : latencies.get(
                            Math.min(
                                    latencies.size() - 1,
                                    (int) Math.ceil(
                                            latencies.size() * 0.95
                                    ) - 1
                            )
                    );

            ModelResponse first = results.isEmpty()
                    ? null
                    : results.get(0);

            BigDecimal totalCost = results.stream()
                    .map(ModelResponse::getEstimatedCostUsd)
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal costPerCorrectAnswer = passed > 0
                    ? totalCost.divide(
                            BigDecimal.valueOf(passed),
                            8,
                            RoundingMode.HALF_UP
                    )
                    : null;

            EvaluationMetric metric = EvaluationMetric.builder()
                    .id(id("metric"))
                    .evaluationId(evaluation.getId())
                    .modelId(modelId)
                    .modelName(first == null
                            ? modelId
                            : first.getModelName())
                    .provider(first == null
                            ? "unknown"
                            : first.getProvider())
                    .accuracyPct(total == 0
                            ? 0
                            : 100.0 * passed / total)
                    .avgLatencyMs(average)
                    .p95LatencyMs(p95)
                    .totalCostUsd(totalCost)
                    .costPerCorrectAnswerUsd(costPerCorrectAnswer)
                    .successRatePct(total == 0
                            ? 100
                            : 100.0 * (total - errors) / total)
                    .totalTests(total)
                    .passedTests(passed)
                    .failedTests(total - passed)
                    .errorTests(errors)
                    .calculatedAt(Instant.now())
                    .build();

            metricRepository.save(metric);
        }
    }

    private static String id(String prefix) {
        return prefix + "-" + UUID.randomUUID();
    }

    private static String text(
            Map<String, Object> map,
            String key
    ) {
        Object value = map.get(key);
        return value == null ? null : String.valueOf(value);
    }

    private static Number number(
            Map<String, Object> map,
            String key
    ) {
        Object value = map.get(key);
        return value instanceof Number n ? n : 0;
    }

    public Map<String, Object> getQueueStats() {

        long active = workers.values().stream()
                .filter(w -> "BUSY".equals(w.getStatus()))
                .count();

        Map<String, Object> stats = new LinkedHashMap<>();

        stats.put("queuedJobs", queuedCount());
        stats.put("activeJobs", active);
        stats.put("activeWorkers", active);
        stats.put("totalWorkers", workers.size());

        stats.put(
                "completedJobs",
                jobRepository.findByStatus(Job.Status.COMPLETED).size()
        );

        stats.put(
                "failedJobs",
                jobRepository.findByStatus(Job.Status.DEAD_LETTER).size()
        );

        stats.put("dlqCount", deadLetterRepository.count());
        stats.put("maxRetries", maxRetries);

        return stats;
    }

    private int queuedCount() {

        try {
            QueueInformation info = rabbitAdmin.getQueueInfo(queueName);
            return info == null ? 0 : info.getMessageCount();

        } catch (Exception ex) {
            log.warn("Could not read RabbitMQ queue depth", ex);
            return 0;
        }
    }

    public Collection<WorkerInfo> getWorkers() {
        return workers.values();
    }

    public List<DeadLetterQueueItem> getDeadLetters() {
        return deadLetterRepository.findAll();
    }

    public void retryDeadLetter(String deadLetterId) {

        DeadLetterQueueItem item = deadLetterRepository.findById(deadLetterId)
                .orElseThrow(() ->
                        new NoSuchElementException("Dead-letter item not found"));

        if (item.getRequeuedAt() != null) {
            throw new IllegalStateException(
                    "This dead-letter item has already been requeued"
            );
        }

        Job job = jobRepository.findById(item.getJobId())
                .orElseThrow(() ->
                        new NoSuchElementException("Original job not found"));

        Evaluation evaluation = evaluationRepository
                .findById(item.getEvaluationId())
                .orElseThrow(() ->
                        new NoSuchElementException("Evaluation not found"));

        String payload = item.getPayloadJson();

        if (payload == null || !payload.contains("\"taskId\"")) {
            throw new IllegalStateException(
                    "Task ID missing from dead-letter payload");
        }

        String taskId = payload.replaceAll(
                ".*\"taskId\"\\s*:\\s*\"([^\"]+)\".*",
                "$1"
        );

        EvaluationTask task = taskRepository.findById(taskId)
                .orElseThrow(() ->
                        new NoSuchElementException("Evaluation task not found"));

        task.setStatus(EvaluationTask.Status.QUEUED);
        task.setRetryCount(0);
        task.setErrorMessage(null);
        task.setCompletedAt(null);
        taskRepository.save(task);

        job.setStatus(Job.Status.QUEUED);
        job.setErrorMessage(null);
        job.setCompletedAt(null);
        job.setScheduledAt(Instant.now());
        jobRepository.save(job);

        evaluation.setStatus(Evaluation.Status.QUEUED);
        evaluationRepository.save(evaluation);

        item.setRequeuedAt(Instant.now());
        deadLetterRepository.save(item);

        jobPublisher.publishTask(task.getId());

        log.info("Dead-letter task {} requeued", task.getId());
    }

    public void clearDeadLetters() {

        deadLetterRepository.deleteAll();

        log.info("Dead-letter records cleared");
    }

    public void updateMaxRetries(int retries) {

        if (retries < 1 || retries > 10) {
            throw new IllegalArgumentException(
                    "Max retries must be between 1 and 10"
            );
        }

        this.maxRetries = retries;

        log.info("Maximum retry count updated to {}", retries);
    }

    private boolean claimFinalization(String jobId) {

        Query query = new Query(
                Criteria.where("_id").is(jobId)
                        .and("status").is(Job.Status.PROCESSING)
        );

        Update update = new Update()
                .set("status", Job.Status.FINALIZING);

        Job updatedJob = mongoTemplate.findAndModify(
                query,
                update,
                FindAndModifyOptions.options().returnNew(true),
                Job.class
        );

        return updatedJob != null;
    }
	private boolean claimTask(String taskId, String workerId) {

    Query query = new Query(
            Criteria.where("_id").is(taskId)
                    .and("status").is(EvaluationTask.Status.QUEUED)
    );

    Update update = new Update()
            .set("status", EvaluationTask.Status.PROCESSING)
            .set("workerId", workerId)
            .set("startedAt", Instant.now());

    EvaluationTask claimedTask = mongoTemplate.findAndModify(
            query,
            update,
            FindAndModifyOptions.options().returnNew(true),
            EvaluationTask.class
    );

    return claimedTask != null;
}
}
