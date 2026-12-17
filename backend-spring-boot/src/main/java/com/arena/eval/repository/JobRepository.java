
package com.arena.eval.repository;

import com.arena.eval.model.Job;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface JobRepository extends MongoRepository<Job, String> {

    List<Job> findByStatus(Job.Status status);

    List<Job> findByEvaluationId(String evaluationId);

    long deleteByEvaluationId(String evaluationId);
}
