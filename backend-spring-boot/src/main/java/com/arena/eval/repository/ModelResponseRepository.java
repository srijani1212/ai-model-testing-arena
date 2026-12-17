
package com.arena.eval.repository;

import com.arena.eval.model.ModelResponse;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ModelResponseRepository extends MongoRepository<ModelResponse, String> {

    List<ModelResponse> findByEvaluationId(String evaluationId);

    long deleteByEvaluationId(String evaluationId);

    List<ModelResponse> findByEvaluationIdAndModelId(
            String evaluationId,
            String modelId
    );
}
