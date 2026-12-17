
package com.arena.eval.repository;

import com.arena.eval.model.EvaluationMetric;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface EvaluationMetricRepository extends MongoRepository<EvaluationMetric, String> {

    List<EvaluationMetric> findByEvaluationId(String evaluationId);

    long deleteByEvaluationId(String evaluationId);
}
