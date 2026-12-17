
package com.arena.eval.model;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "evaluation_tasks")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EvaluationTask {

    @Id
    private String id;

    private String jobId;
    private String evaluationId;
    private String testCaseId;

    @Builder.Default
    private Status status = Status.QUEUED;

    @Builder.Default
    private Integer retryCount = 0;

    private String workerId;
    private String errorMessage;

    private Instant createdAt;
    private Instant startedAt;
    private Instant completedAt;

    public enum Status {
        QUEUED,
        PROCESSING,
        COMPLETED,
        FAILED,
        DEAD_LETTER
    }
}
