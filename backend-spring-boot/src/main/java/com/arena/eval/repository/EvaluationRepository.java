
package com.arena.eval.repository;

import com.arena.eval.model.Evaluation;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface EvaluationRepository extends MongoRepository<Evaluation, String> {
}
