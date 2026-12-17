
package com.arena.eval.model;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "jobs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Job {

    @Id
    private String id;

    private String evaluationId;

    @Builder.Default
    private Status status = Status.QUEUED;

    private String workerId;

     @Builder.Default
    private Integer retryCount = 0;
    
    @Builder.Default
    private Integer maxRetries = 3;

    private String errorMessage;
    private Instant scheduledAt;
    private Instant startedAt;
    private Instant completedAt;

    public enum Status {
        QUEUED, PROCESSING, FINALIZING, COMPLETED, FAILED, RETRYING, DEAD_LETTER
    }
}
