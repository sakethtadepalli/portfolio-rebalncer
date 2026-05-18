package com.portfolio.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class RebalanceRecommendation {
    private String ticker;
    private String companyName;
    private String action;          // "BUY" or "SELL"
    private BigDecimal currentWeight;
    private BigDecimal targetWeight;
    private BigDecimal driftPct;
    private BigDecimal tradeAmountUsd;
    private BigDecimal tradeShares;
    private BigDecimal currentPrice;
    private BigDecimal volatility;
    private boolean urgentRebalance; // true if drift > risk threshold
}
