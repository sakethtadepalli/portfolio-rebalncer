package com.portfolio.service;

import com.portfolio.dto.DriftReport;
import com.portfolio.dto.RebalanceRecommendation;
import com.portfolio.model.Portfolio;
import com.portfolio.model.Position;
import com.portfolio.model.RiskTolerance;
import com.portfolio.repository.PortfolioRepository;
import com.portfolio.repository.PositionRepository;
import com.portfolio.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class RebalanceService {

    private final PortfolioRepository portfolioRepository;
    private final PositionRepository positionRepository;
    private final UserRepository userRepository;
    private final VolatilityClient volatilityClient;

    public DriftReport getDriftReport(String username, Long portfolioId) {
        Portfolio portfolio = getPortfolioForUser(username, portfolioId);
        List<Position> positions = positionRepository.findByPortfolioId(portfolioId);

        if (positions.isEmpty()) {
            return DriftReport.builder()
                    .portfolioId(portfolioId)
                    .portfolioName(portfolio.getName())
                    .totalValue(BigDecimal.ZERO)
                    .overallDriftPct(BigDecimal.ZERO)
                    .rebalanceNeeded(false)
                    .riskTolerance(portfolio.getRiskTolerance().name())
                    .driftThreshold(portfolio.getRiskTolerance().getDriftThreshold() * 100)
                    .positions(List.of())
                    .build();
        }

        List<String> tickers = positions.stream().map(Position::getTicker).collect(Collectors.toList());
        Map<String, BigDecimal> prices = volatilityClient.getBatchPrices(tickers);

        BigDecimal totalValue = computeTotalValue(positions, prices);
        RiskTolerance risk = portfolio.getRiskTolerance();
        double thresholdPct = risk.getDriftThreshold() * 100;

        List<DriftReport.PositionDrift> driftList = new ArrayList<>();
        BigDecimal totalDrift = BigDecimal.ZERO;
        boolean anyExceedsThreshold = false;

        for (Position p : positions) {
            BigDecimal price = prices.getOrDefault(p.getTicker(), BigDecimal.ZERO);
            BigDecimal value = p.getShares().multiply(price);
            BigDecimal currentWeight = totalValue.compareTo(BigDecimal.ZERO) > 0
                    ? value.divide(totalValue, 6, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            BigDecimal targetWeight = p.getTargetWeight();
            BigDecimal driftPct = targetWeight.compareTo(BigDecimal.ZERO) > 0
                    ? currentWeight.subtract(targetWeight)
                            .abs()
                            .divide(targetWeight, 4, RoundingMode.HALF_UP)
                            .multiply(BigDecimal.valueOf(100))
                    : BigDecimal.ZERO;

            boolean exceeds = driftPct.doubleValue() > thresholdPct;
            if (exceeds) anyExceedsThreshold = true;

            totalDrift = totalDrift.add(driftPct);

            driftList.add(DriftReport.PositionDrift.builder()
                    .ticker(p.getTicker())
                    .currentWeight(currentWeight)
                    .targetWeight(targetWeight)
                    .driftPct(driftPct.setScale(2, RoundingMode.HALF_UP))
                    .exceedsThreshold(exceeds)
                    .build());
        }

        BigDecimal avgDrift = positions.isEmpty() ? BigDecimal.ZERO
                : totalDrift.divide(BigDecimal.valueOf(positions.size()), 2, RoundingMode.HALF_UP);

        return DriftReport.builder()
                .portfolioId(portfolioId)
                .portfolioName(portfolio.getName())
                .totalValue(totalValue.setScale(2, RoundingMode.HALF_UP))
                .overallDriftPct(avgDrift)
                .rebalanceNeeded(anyExceedsThreshold)
                .riskTolerance(risk.name())
                .driftThreshold(thresholdPct)
                .positions(driftList)
                .build();
    }

    public List<RebalanceRecommendation> getRebalanceRecommendations(String username, Long portfolioId) {
        Portfolio portfolio = getPortfolioForUser(username, portfolioId);
        List<Position> positions = positionRepository.findByPortfolioId(portfolioId);

        if (positions.isEmpty()) return List.of();

        List<String> tickers = positions.stream().map(Position::getTicker).collect(Collectors.toList());
        Map<String, BigDecimal> prices = volatilityClient.getBatchPrices(tickers);
        Map<String, BigDecimal> volatilities = volatilityClient.getBatchVolatility(tickers);

        BigDecimal totalValue = computeTotalValue(positions, prices);
        RiskTolerance risk = portfolio.getRiskTolerance();
        double thresholdPct = risk.getDriftThreshold() * 100;

        List<RebalanceRecommendation> recommendations = new ArrayList<>();

        for (Position p : positions) {
            BigDecimal price = prices.getOrDefault(p.getTicker(), BigDecimal.ZERO);
            BigDecimal value = p.getShares().multiply(price);
            BigDecimal currentWeight = totalValue.compareTo(BigDecimal.ZERO) > 0
                    ? value.divide(totalValue, 6, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            BigDecimal targetWeight = p.getTargetWeight();
            BigDecimal weightDiff = targetWeight.subtract(currentWeight); // positive = need to buy
            BigDecimal tradeAmount = weightDiff.multiply(totalValue);     // USD to trade

            BigDecimal driftPct = targetWeight.compareTo(BigDecimal.ZERO) > 0
                    ? currentWeight.subtract(targetWeight)
                            .abs()
                            .divide(targetWeight, 4, RoundingMode.HALF_UP)
                            .multiply(BigDecimal.valueOf(100))
                    : BigDecimal.ZERO;

            String action = weightDiff.compareTo(BigDecimal.ZERO) >= 0 ? "BUY" : "SELL";
            BigDecimal tradeShares = price.compareTo(BigDecimal.ZERO) > 0
                    ? tradeAmount.abs().divide(price, 4, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            recommendations.add(RebalanceRecommendation.builder()
                    .ticker(p.getTicker())
                    .companyName(p.getCompanyName())
                    .action(action)
                    .currentWeight(currentWeight)
                    .targetWeight(targetWeight)
                    .driftPct(driftPct.setScale(2, RoundingMode.HALF_UP))
                    .tradeAmountUsd(tradeAmount.abs().setScale(2, RoundingMode.HALF_UP))
                    .tradeShares(tradeShares)
                    .currentPrice(price)
                    .volatility(volatilities.getOrDefault(p.getTicker(), null))
                    .urgentRebalance(driftPct.doubleValue() > thresholdPct)
                    .build());
        }

        // Sort: urgent first, then by drift descending
        recommendations.sort((a, b) -> {
            if (a.isUrgentRebalance() != b.isUrgentRebalance()) {
                return a.isUrgentRebalance() ? -1 : 1;
            }
            return b.getDriftPct().compareTo(a.getDriftPct());
        });

        return recommendations;
    }

    private BigDecimal computeTotalValue(List<Position> positions, Map<String, BigDecimal> prices) {
        return positions.stream()
                .map(p -> {
                    BigDecimal price = prices.getOrDefault(p.getTicker(), BigDecimal.ZERO);
                    return p.getShares().multiply(price);
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private Portfolio getPortfolioForUser(String username, Long portfolioId) {
        var user = userRepository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
        return portfolioRepository.findByIdAndUserId(portfolioId, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Portfolio not found or access denied"));
    }
}
