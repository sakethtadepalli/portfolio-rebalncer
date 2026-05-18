package com.portfolio.service;

import com.portfolio.dto.*;
import com.portfolio.model.Portfolio;
import com.portfolio.model.Position;
import com.portfolio.model.User;
import com.portfolio.repository.PortfolioRepository;
import com.portfolio.repository.PositionRepository;
import com.portfolio.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PortfolioService {

    private final PortfolioRepository portfolioRepository;
    private final PositionRepository positionRepository;
    private final UserRepository userRepository;
    private final VolatilityClient volatilityClient;

    public List<PortfolioResponse> getUserPortfolios(String username) {
        User user = getUser(username);
        return portfolioRepository.findByUserId(user.getId())
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public PortfolioResponse createPortfolio(String username, PortfolioRequest request) {
        User user = getUser(username);
        Portfolio portfolio = Portfolio.builder()
                .name(request.getName())
                .description(request.getDescription())
                .riskTolerance(request.getRiskTolerance())
                .user(user)
                .build();
        return toResponse(portfolioRepository.save(portfolio));
    }

    public PortfolioResponse getPortfolio(String username, Long portfolioId) {
        User user = getUser(username);
        Portfolio portfolio = getPortfolioForUser(portfolioId, user.getId());
        return toResponse(portfolio);
    }

    public PortfolioResponse updatePortfolio(String username, Long portfolioId, PortfolioRequest request) {
        User user = getUser(username);
        Portfolio portfolio = getPortfolioForUser(portfolioId, user.getId());
        portfolio.setName(request.getName());
        portfolio.setDescription(request.getDescription());
        portfolio.setRiskTolerance(request.getRiskTolerance());
        return toResponse(portfolioRepository.save(portfolio));
    }

    @Transactional
    public void deletePortfolio(String username, Long portfolioId) {
        User user = getUser(username);
        Portfolio portfolio = getPortfolioForUser(portfolioId, user.getId());
        portfolioRepository.delete(portfolio);
    }

    public List<PositionResponse> getPositions(String username, Long portfolioId) {
        User user = getUser(username);
        getPortfolioForUser(portfolioId, user.getId()); // verify ownership
        List<Position> positions = positionRepository.findByPortfolioId(portfolioId);
        return enrichPositions(positions);
    }

    public PositionResponse addPosition(String username, Long portfolioId, PositionRequest request) {
        User user = getUser(username);
        Portfolio portfolio = getPortfolioForUser(portfolioId, user.getId());

        Position position = Position.builder()
                .ticker(request.getTicker().toUpperCase())
                .companyName(request.getCompanyName())
                .shares(request.getShares())
                .targetWeight(request.getTargetWeight())
                .avgCost(request.getAvgCost())
                .portfolio(portfolio)
                .build();

        position = positionRepository.save(position);

        // Enrich with live data
        List<PositionResponse> enriched = enrichPositions(List.of(position));
        return enriched.isEmpty() ? toBasicPositionResponse(position) : enriched.get(0);
    }

    @Transactional
    public void deletePosition(String username, Long portfolioId, Long positionId) {
        User user = getUser(username);
        getPortfolioForUser(portfolioId, user.getId());
        positionRepository.findByIdAndPortfolioId(positionId, portfolioId)
                .orElseThrow(() -> new IllegalArgumentException("Position not found"));
        positionRepository.deleteByIdAndPortfolioId(positionId, portfolioId);
    }

    private List<PositionResponse> enrichPositions(List<Position> positions) {
        if (positions.isEmpty()) return List.of();

        List<String> tickers = positions.stream().map(Position::getTicker).collect(Collectors.toList());

        Map<String, BigDecimal> prices = volatilityClient.getBatchPrices(tickers);
        Map<String, BigDecimal> volatilities = volatilityClient.getBatchVolatility(tickers);
        Map<String, BigDecimal> dailyChanges = volatilityClient.getBatchDailyChange(tickers);

        // Calculate total portfolio value
        BigDecimal totalValue = positions.stream()
                .map(p -> {
                    BigDecimal price = prices.getOrDefault(p.getTicker(), BigDecimal.ZERO);
                    return p.getShares().multiply(price);
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return positions.stream().map(p -> {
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

            return PositionResponse.builder()
                    .id(p.getId())
                    .ticker(p.getTicker())
                    .companyName(p.getCompanyName())
                    .shares(p.getShares())
                    .targetWeight(p.getTargetWeight())
                    .avgCost(p.getAvgCost())
                    .currentPrice(price)
                    .currentValue(value.setScale(2, RoundingMode.HALF_UP))
                    .currentWeight(currentWeight)
                    .driftPct(driftPct.setScale(2, RoundingMode.HALF_UP))
                    .volatility(volatilities.getOrDefault(p.getTicker(), null))
                    .dailyChangePct(dailyChanges.getOrDefault(p.getTicker(), null))
                    .build();
        }).collect(Collectors.toList());
    }

    private PositionResponse toBasicPositionResponse(Position p) {
        return PositionResponse.builder()
                .id(p.getId())
                .ticker(p.getTicker())
                .companyName(p.getCompanyName())
                .shares(p.getShares())
                .targetWeight(p.getTargetWeight())
                .avgCost(p.getAvgCost())
                .build();
    }

    private PortfolioResponse toResponse(Portfolio p) {
        int count = p.getPositions() != null ? p.getPositions().size() : 0;
        return PortfolioResponse.builder()
                .id(p.getId())
                .name(p.getName())
                .description(p.getDescription())
                .riskTolerance(p.getRiskTolerance())
                .positionCount(count)
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }

    private User getUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));
    }

    private Portfolio getPortfolioForUser(Long portfolioId, Long userId) {
        return portfolioRepository.findByIdAndUserId(portfolioId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Portfolio not found or access denied"));
    }
}
