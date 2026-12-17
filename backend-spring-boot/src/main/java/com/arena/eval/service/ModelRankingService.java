package com.arena.eval.service;

import com.arena.eval.model.EvaluationMetric;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ModelRankingService {

    private static final double MIN_ACCURACY_PCT = 70.0;
    private static final double MIN_SUCCESS_RATE_PCT = 95.0;


    public Map<String, Object> rank(List<EvaluationMetric> metrics) {
        if (metrics == null || metrics.isEmpty()) {
            return Map.of(
                    "rankingMethod", "METRICS_V1",
                    "message", "No completed metrics available",
                    "bestQuality", Map.of(),
                    "bestSpeed", Map.of(),
                    "bestValue", Map.of(),
                    "overallRanking", List.of()
            );
        }

        List<EvaluationMetric> eligible = metrics.stream()
                .filter(m -> m.getTotalTests() != null
                        && m.getTotalTests() > 0)
                .filter(m -> m.getSuccessRatePct() != null
                        && m.getSuccessRatePct() >= MIN_SUCCESS_RATE_PCT)
                .filter(m -> m.getAccuracyPct() != null
                        && m.getAccuracyPct() >= MIN_ACCURACY_PCT)
                .toList();

        EvaluationMetric bestQuality = metrics.stream()
                .max(Comparator.comparingDouble(
                        m -> safe(m.getAccuracyPct())))
                .orElse(null);

        EvaluationMetric bestSpeed = eligible.stream()
                .filter(m -> m.getP95LatencyMs() != null
                        && m.getP95LatencyMs() > 0)
                .min(Comparator.comparingInt(
                        EvaluationMetric::getP95LatencyMs))
                .orElse(null);

        EvaluationMetric bestValue = eligible.stream()
                .filter(m -> m.getCostPerCorrectAnswerUsd() != null)
                .min(Comparator.comparing(
                        EvaluationMetric::getCostPerCorrectAnswerUsd))
                .orElse(null);

        List<Map<String, Object>> overall = eligible.stream()
                .map(m -> {
                    double accuracy = safe(m.getAccuracyPct());
                    double reliability = safe(m.getSuccessRatePct());

                    double latencyScore = latencyScore(m.getP95LatencyMs());
                    double costScore = costScore(
                            m.getCostPerCorrectAnswerUsd(), eligible);

                    double score =
                            0.50 * accuracy
                            + 0.20 * latencyScore
                            + 0.20 * costScore
                            + 0.10 * reliability;

                    m.setOverallScore(round2(score));
                    m.setRankingMethod("METRICS_V1");

                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("modelId", m.getModelId());
                    item.put("modelName", m.getModelName());
                    item.put("accuracyPct", accuracy);
                    item.put("successRatePct", reliability);
                    item.put("p95LatencyMs", m.getP95LatencyMs());
                    item.put("costPerCorrectAnswerUsd",
                            m.getCostPerCorrectAnswerUsd());
                    item.put("overallScore", round2(score));
                    return item;
                })
                .sorted((a, b) -> Double.compare(
                        ((Number) b.get("overallScore")).doubleValue(),
                        ((Number) a.get("overallScore")).doubleValue()))
                .toList();

        return Map.of(
                "rankingMethod", "METRICS_V1",
                "minimumAccuracyPct", MIN_ACCURACY_PCT,
                "minimumSuccessRatePct", MIN_SUCCESS_RATE_PCT,
                "weights", Map.of(
                        "accuracy", 0.50,
                        "latency", 0.20,
                        "cost", 0.20,
                        "reliability", 0.10
                ),
                "bestQuality", toMap(bestQuality),
                "bestSpeed", toMap(bestSpeed),
                "bestValue", toMap(bestValue),
                "overallRanking", overall
        );
    }

    private double latencyScore(Integer p95) {
        if (p95 == null || p95 <= 0) {
            return 0.0;
        }
        return 100.0 * 1000.0 / (1000.0 + p95);
    }

    private double costScore(
            java.math.BigDecimal cost,
            List<EvaluationMetric> eligible) {

        if (cost == null || cost.signum() < 0) {
            return 0.0;
        }

        java.math.BigDecimal max = eligible.stream()
                .map(EvaluationMetric::getCostPerCorrectAnswerUsd)
                .filter(v -> v != null && v.signum() >= 0)
                .max(Comparator.naturalOrder())
                .orElse(java.math.BigDecimal.ZERO);

        if (max.signum() == 0) {
            return 100.0;
        }

        return 100.0 * max.subtract(cost).doubleValue() / max.doubleValue();
    }

    private Map<String, Object> toMap(EvaluationMetric m) {
        if (m == null) {
            return Map.of();
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("modelId", m.getModelId());
        result.put("modelName", m.getModelName());
        result.put("accuracyPct", m.getAccuracyPct());
        result.put("successRatePct", m.getSuccessRatePct());
        result.put("p95LatencyMs", m.getP95LatencyMs());
        result.put("costPerCorrectAnswerUsd",
                m.getCostPerCorrectAnswerUsd());
        return result;
    }

    private static double safe(Double value) {
        return value == null ? 0.0 : value;
    }

    private static double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}