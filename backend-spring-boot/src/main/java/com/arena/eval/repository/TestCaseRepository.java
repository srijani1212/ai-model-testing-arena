
package com.arena.eval.repository;

import com.arena.eval.model.TestCase;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface TestCaseRepository extends MongoRepository<TestCase, String> {

    List<TestCase> findByEvaluationIdOrderByOrderIndexAsc(String evaluationId);

    List<TestCase> findByEvaluationId(String evaluationId);

    long deleteByEvaluationId(String evaluationId);
}
