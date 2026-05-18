package com.portfolio.dto;

import com.portfolio.model.RiskTolerance;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class PortfolioResponse {
    private Long id;
    private String name;
    private String description;
    private RiskTolerance riskTolerance;
    private int positionCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
