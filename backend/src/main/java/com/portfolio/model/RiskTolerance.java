package com.portfolio.model;

public enum RiskTolerance {
    CONSERVATIVE(0.05, 0.15),
    MODERATE(0.10, 0.25),
    AGGRESSIVE(0.15, 0.40);

    private final double driftThreshold;   // triggers rebalance if drift exceeds this
    private final double maxAllocationPct; // max single-asset allocation

    RiskTolerance(double driftThreshold, double maxAllocationPct) {
        this.driftThreshold = driftThreshold;
        this.maxAllocationPct = maxAllocationPct;
    }

    public double getDriftThreshold() { return driftThreshold; }
    public double getMaxAllocationPct() { return maxAllocationPct; }
}
