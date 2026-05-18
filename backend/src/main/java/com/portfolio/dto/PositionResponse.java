package com.portfolio.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class PositionResponse {
    private Long id;
    private String ticker;
    private String companyName;
    private BigDecimal shares;
    private BigDecimal targetWeight;
    private BigDecimal avgCost;
    // Enriched at query time from ML service
    private BigDecimal currentPrice;
    private BigDecimal currentValue;
    private BigDecimal currentWeight;
    private BigDecimal driftPct;
    private BigDecimal volatility;
    private BigDecimal dailyChangePct;
}
