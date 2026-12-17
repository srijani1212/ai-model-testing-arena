
package com.arena.eval.model;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;

@Document(collection = "evaluation_metrics")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EvaluationMetric {

    @Id
    private String id;

    private String evaluationId;
    private String modelId;
    private String modelName;
    private String provider;

    @Builder.Default
    private Double accuracyPct = 0.0;

    @Builder.Default
    private Integer avgLatencyMs = 0;

    @Builder.Default
    private Integer p95LatencyMs = 0;

    @Builder.Default
    private BigDecimal totalCostUsd = BigDecimal.ZERO;

    @Builder.Default
    private BigDecimal costPerCorrectAnswerUsd = BigDecimal.ZERO;

    @Builder.Default
    private Double successRatePct = 0.0;

    @Builder.Default
    private Integer totalTests = 0;

    @Builder.Default
    private Integer passedTests = 0;

    @Builder.Default
    private Integer failedTests = 0;

    @Builder.Default
    private Integer errorTests = 0;

    private Double overallScore;

    private String rankingMethod;

    private Instant calculatedAt;
}
