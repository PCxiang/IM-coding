package com.im.server.config;

import com.im.server.common.utils.JwtUtils;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * JWT鉴权拦截器
 * 用于拦截请求并验证JWT Token
 *
 * @author IM Team
 * @since 1.0.0
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthInterceptor implements HandlerInterceptor {

    private final JwtUtils jwtUtils;

    /**
     * 预处理请求，验证JWT Token
     *
     * @param request  HTTP请求
     * @param response HTTP响应
     * @param handler  处理器
     * @return true-继续执行，false-拦截请求
     */
    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        // 获取请求头中的Token
        String authHeader = request.getHeader(jwtUtils.getHeader());
        String token = jwtUtils.extractToken(authHeader);

        // Token不存在
        if (!StringUtils.hasText(token)) {
            log.warn("请求缺少Token: {}", request.getRequestURI());
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"code\":401,\"message\":\"未登录或Token已过期\",\"data\":null,\"timestamp\":" + System.currentTimeMillis() + "}");
            return false;
        }

        // Token无效或已过期
        if (!jwtUtils.validateToken(token)) {
            log.warn("Token无效或已过期: {}", request.getRequestURI());
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"code\":401,\"message\":\"Token无效或已过期\",\"data\":null,\"timestamp\":" + System.currentTimeMillis() + "}");
            return false;
        }

        // 从Token中获取用户信息并存入请求属性
        Long userId = jwtUtils.getUserIdFromToken(token);
        String username = jwtUtils.getUsernameFromToken(token);
        request.setAttribute("userId", userId);
        request.setAttribute("username", username);
        request.setAttribute("token", token);

        log.debug("用户认证成功: userId={}, username={}, uri={}", userId, username, request.getRequestURI());
        return true;
    }
}