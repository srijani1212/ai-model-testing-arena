package com.arena.eval.client;

import com.arena.eval.model.TestCase;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@Component
public class FastApiClient {

    private final RestTemplate restTemplate;
    private final String fastApiBaseUrl;

    public FastApiClient(
            RestTemplateBuilder builder,
            @Value("${arena.fastapi.base-url:http://localhost:8000}") String fastApiBaseUrl,
            @Value("${arena.fastapi.timeout-ms:30000}") long timeoutMs) {
        this.fastApiBaseUrl = fastApiBaseUrl;
        this.restTemplate = builder
                .setConnectTimeout(Duration.ofMillis(5000))
                .setReadTimeout(Duration.ofMillis(timeoutMs))
                .build();
    }

    /**
     * Dispatches a single test case to the Python FastAPI microservice for parallel AI model evaluation.
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> evaluateTestCase(
            String testCaseId,
            String question,
            String expectedAnswer,
            TestCase.MatchType matchType,
            List<String> modelIds) {

        String url = fastApiBaseUrl + "/api/v1/evaluate";

        Map<String, Object> requestPayload = Map.of(
                "test_case_id", testCaseId,
                "question", question,
                "expected_answer", expectedAnswer,
                "match_type", matchType.name(),
                "model_ids", modelIds
        );

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestPayload, headers);

        ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
        return response.getBody();
    }

    /**
     * Checks if the Python FastAPI evaluation microservice is healthy.
     */
    public boolean isHealthy() {
        try {
            ResponseEntity<Map> response = restTemplate.getForEntity(fastApiBaseUrl + "/health", Map.class);
            return response.getStatusCode().is2xxSuccessful();
        } catch (Exception e) {
            return false;
        }
    }
}
