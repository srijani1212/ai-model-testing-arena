
package com.arena.eval.model;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "dead_letter_queue")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeadLetterQueueItem {

    @Id
    private String id;

    private String jobId;
    private String evaluationId;
    private String evaluationTitle;
    private Integer retryCount;
    private String errorReason;
    private String payloadJson;
    private Instant failedAt;
    private Instant requeuedAt;
}
