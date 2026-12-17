
package com.arena.eval.model;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.CompoundIndex;

import java.math.BigDecimal;
import java.time.Instant;

@Document(collection = "model_responses")
@CompoundIndex(
    name = "unique_evaluation_testcase_model",
    def = "{'evaluationId': 1, 'testCaseId': 1, 'modelId': 1}",
    unique = true
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder

public class ModelResponse {

    @Id
    private String id;

    private String evaluationId;
    private String testCaseId;
    private String modelId;
    private String modelName;
    private String provider;

    private String rawResponse;
    private String cleanedResponse;

    @Builder.Default
    private Boolean isPass = false;

    @Builder.Default
    private Double matchScore = 0.0;

    @Builder.Default
    private Integer latencyMs = 0;

    @Builder.Default
    private Integer inputTokens = 0;

    @Builder.Default
    private Integer outputTokens = 0;

    @Builder.Default
    private Integer totalTokens = 0;

    @Builder.Default
    private BigDecimal estimatedCostUsd = BigDecimal.ZERO;

    private String errorMessage;
    private Instant evaluatedAt;
}
