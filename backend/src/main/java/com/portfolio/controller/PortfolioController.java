package com.portfolio.controller;

import com.portfolio.dto.*;
import com.portfolio.service.PortfolioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/portfolios")
@RequiredArgsConstructor
public class PortfolioController {

    private final PortfolioService portfolioService;

    @GetMapping
    public ResponseEntity<List<PortfolioResponse>> getPortfolios(
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(portfolioService.getUserPortfolios(user.getUsername()));
    }

    @PostMapping
    public ResponseEntity<PortfolioResponse> createPortfolio(
            @AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody PortfolioRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(portfolioService.createPortfolio(user.getUsername(), request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PortfolioResponse> getPortfolio(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        return ResponseEntity.ok(portfolioService.getPortfolio(user.getUsername(), id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PortfolioResponse> updatePortfolio(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id,
            @Valid @RequestBody PortfolioRequest request) {
        return ResponseEntity.ok(portfolioService.updatePortfolio(user.getUsername(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePortfolio(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        portfolioService.deletePortfolio(user.getUsername(), id);
        return ResponseEntity.noContent().build();
    }

    // --- Positions ---

    @GetMapping("/{id}/positions")
    public ResponseEntity<List<PositionResponse>> getPositions(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        return ResponseEntity.ok(portfolioService.getPositions(user.getUsername(), id));
    }

    @PostMapping("/{id}/positions")
    public ResponseEntity<PositionResponse> addPosition(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id,
            @Valid @RequestBody PositionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(portfolioService.addPosition(user.getUsername(), id, request));
    }

    @DeleteMapping("/{id}/positions/{positionId}")
    public ResponseEntity<Void> deletePosition(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id,
            @PathVariable Long positionId) {
        portfolioService.deletePosition(user.getUsername(), id, positionId);
        return ResponseEntity.noContent().build();
    }
}
