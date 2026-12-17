
package com.arena.eval.controller;

import com.arena.eval.model.Evaluation;
import com.arena.eval.model.EvaluationMetric;
import com.arena.eval.model.Job;
import com.arena.eval.model.ModelResponse;
import com.arena.eval.model.TestCase;
import com.arena.eval.model.DeadLetterQueueItem;

import lombok.RequiredArgsConstructor;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/db")
@RequiredArgsConstructor
public class DatabaseController {

    private final MongoTemplate mongoTemplate;

    private static final List<String> COLLECTIONS = List.of(
            "evaluations",
            "jobs",
            "dead_letter_queue",
            "test_cases",
            "model_responses",
            "evaluation_metrics"
    );

    @GetMapping("/collections")
    public Map<String, Object> getCollections() {

        List<Map<String, Object>> collections = COLLECTIONS.stream()
                .map(name -> Map.<String, Object>of(
                        "name", name,
                        "count", mongoTemplate.getCollection(name).countDocuments()
                ))
                .toList();

        return Map.of("collections", collections);
    }

    @GetMapping("/collections/{name}")
    public Map<String, Object> getDocuments(@PathVariable String name) {

        if (!COLLECTIONS.contains(name)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Unknown collection: " + name
            );
        }

        List<Map> documents = mongoTemplate.find(
                new Query().limit(100),
                Map.class,
                name
        );

        return Map.of("documents", documents);
    }
}
