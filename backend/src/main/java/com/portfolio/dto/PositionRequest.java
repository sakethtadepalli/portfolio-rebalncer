package com.portfolio.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class PositionRequest {
    @NotBlank
    private String ticker;

    private String companyName;

    @NotNull
    @Positive
    private BigDecimal shares;

    @NotNull
    @DecimalMin("0.0")
    @DecimalMax("1.0")
    private BigDecimal targetWeight;

    @Positive
    private BigDecimal avgCost;
}
