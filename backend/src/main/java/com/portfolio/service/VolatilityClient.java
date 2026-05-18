package com.portfolio.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Service
@Slf4j
@RequiredArgsConstructor
public class VolatilityClient {

    private final WebClient mlServiceWebClient;

    @SuppressWarnings("unchecked")
    public Map<String, BigDecimal> getBatchPrices(List<String> symbols) {
        try {
            Map<String, Object> result = mlServiceWebClient.post()
                    .uri("/prices/batch")
                    .bodyValue(Map.of("symbols", symbols))
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            if (result == null) return Map.of();

            return result.entrySet().stream()
                    .filter(e -> e.getValue() != null)
                    .collect(java.util.stream.Collectors.toMap(
                            e -> e.getKey().toString(),
                            e -> new BigDecimal(e.getValue().toString())
                    ));
        } catch (Exception ex) {
            log.warn("Failed to fetch batch prices from ML service: {}", ex.getMessage());
            return Map.of();
        }
    }

    @SuppressWarnings("unchecked")
    public Map<String, BigDecimal> getBatchVolatility(List<String> symbols) {
        try {
            Map<String, Object> result = mlServiceWebClient.post()
                    .uri("/volatility/batch")
                    .bodyValue(Map.of("symbols", symbols))
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            if (result == null) return Map.of();

            return result.entrySet().stream()
                    .filter(e -> e.getValue() != null)
                    .collect(java.util.stream.Collectors.toMap(
                            e -> e.getKey().toString(),
                            e -> new BigDecimal(e.getValue().toString())
                    ));
        } catch (Exception ex) {
            log.warn("Failed to fetch batch volatility from ML service: {}", ex.getMessage());
            return Map.of();
        }
    }

    @SuppressWarnings("unchecked")
    public Map<String, BigDecimal> getBatchDailyChange(List<String> symbols) {
        try {
            Map<String, Object> result = mlServiceWebClient.post()
                    .uri("/daily-change/batch")
                    .bodyValue(Map.of("symbols", symbols))
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            if (result == null) return Map.of();

            return result.entrySet().stream()
                    .filter(e -> e.getValue() != null)
                    .collect(java.util.stream.Collectors.toMap(
                            e -> e.getKey().toString(),
                            e -> new BigDecimal(e.getValue().toString())
                    ));
        } catch (Exception ex) {
            log.warn("Failed to fetch daily change from ML service: {}", ex.getMessage());
            return Map.of();
        }
    }
}
