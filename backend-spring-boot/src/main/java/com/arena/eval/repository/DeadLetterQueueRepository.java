
package com.arena.eval.repository;

import com.arena.eval.model.DeadLetterQueueItem;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface DeadLetterQueueRepository
        extends MongoRepository<DeadLetterQueueItem, String> {

    List<DeadLetterQueueItem> findByEvaluationId(String evaluationId);

    List<DeadLetterQueueItem> findByJobId(String jobId);

    long deleteByEvaluationId(String evaluationId);
}
