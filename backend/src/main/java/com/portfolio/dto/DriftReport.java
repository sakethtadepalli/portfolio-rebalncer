package com.portfolio.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class DriftReport {
    private Long portfolioId;
    private String portfolioName;
    private BigDecimal totalValue;
    private BigDecimal overallDriftPct;
    private boolean rebalanceNeeded;
    private String riskTolerance;
    private double driftThreshold;
    private List<PositionDrift> positions;

    @Data
    @Builder
    public static class PositionDrift {
        private String ticker;
        private BigDecimal currentWeight;
        private BigDecimal targetWeight;
        private BigDecimal driftPct;
        private boolean exceedsThreshold;
    }
}
