
package com.arena.eval.model;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "evaluations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Evaluation {

    @Id
    private String id;

    private String title;
    private String description;

    @Builder.Default
    private List<String> modelIds = new ArrayList<>();

    @Builder.Default
    private Status status = Status.DRAFT;

    @Builder.Default
    private Integer totalCases = 0;

    @Builder.Default
    private Integer completedCases = 0;

    private Instant createdAt;
    private Instant updatedAt;

    public enum Status {
        DRAFT, QUEUED, RUNNING, COMPLETED, FAILED, CANCELLED
    }
}
