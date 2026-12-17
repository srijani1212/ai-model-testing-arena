
package com.arena.eval.repository;

import com.arena.eval.model.EvaluationTask;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface EvaluationTaskRepository
        extends MongoRepository<EvaluationTask, String> {

    List<EvaluationTask> findByJobId(String jobId);

    long countByJobIdAndStatus(
            String jobId,
            EvaluationTask.Status status
    );
}
