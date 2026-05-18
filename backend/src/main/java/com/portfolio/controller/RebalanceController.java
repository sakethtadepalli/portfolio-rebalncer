package com.portfolio.controller;

import com.portfolio.dto.DriftReport;
import com.portfolio.dto.RebalanceRecommendation;
import com.portfolio.service.RebalanceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/portfolios")
@RequiredArgsConstructor
public class RebalanceController {

    private final RebalanceService rebalanceService;

    @GetMapping("/{id}/drift")
    public ResponseEntity<DriftReport> getDrift(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        return ResponseEntity.ok(rebalanceService.getDriftReport(user.getUsername(), id));
    }

    @GetMapping("/{id}/rebalance")
    public ResponseEntity<List<RebalanceRecommendation>> getRebalanceRecommendations(
            @AuthenticationPrincipal UserDetails user,
            @PathVariable Long id) {
        return ResponseEntity.ok(rebalanceService.getRebalanceRecommendations(user.getUsername(), id));
    }
}
