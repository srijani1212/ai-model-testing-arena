
package com.arena.eval.model;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "test_cases")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestCase {

    @Id
    private String id;

    private String evaluationId;
    private String question;
    private String expectedAnswer;

    @Builder.Default
    private MatchType matchType = MatchType.EXACT;

    @Builder.Default
    private String category = "General";

    @Builder.Default
    private Integer orderIndex = 0;

    private Instant createdAt;

    public enum MatchType {
        EXACT, CASE_INSENSITIVE, CONTAINS, SEMANTIC
    }
}
