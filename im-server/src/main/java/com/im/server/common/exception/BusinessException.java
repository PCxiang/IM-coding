package com.im.server.common.exception;

import lombok.Getter;

/**
 * 业务异常类
 * 用于业务逻辑中抛出的可预期异常
 *
 * @author IM Team
 * @since 1.0.0
 */
@Getter
public class BusinessException extends RuntimeException {

    /**
     * 异常状态码
     */
    private final Integer code;

    /**
     * 异常消息
     */
    private final String message;

    /**
     * 默认构造方法（使用500状态码）
     *
     * @param message 异常消息
     */
    public BusinessException(String message) {
        super(message);
        this.code = 500;
        this.message = message;
    }

    /**
     * 全参数构造方法
     *
     * @param code    异常状态码
     * @param message 异常消息
     */
    public BusinessException(Integer code, String message) {
        super(message);
        this.code = code;
        this.message = message;
    }

    /**
     * 带原因异常的构造方法
     *
     * @param code    异常状态码
     * @param message 异常消息
     * @param cause   原因异常
     */
    public BusinessException(Integer code, String message, Throwable cause) {
        super(message, cause);
        this.code = code;
        this.message = message;
    }

    /**
     * 快速创建业务异常
     *
     * @param message 异常消息
     * @return BusinessException对象
     */
    public static BusinessException of(String message) {
        return new BusinessException(message);
    }

    /**
     * 快速创建业务异常（带状态码）
     *
     * @param code    异常状态码
     * @param message 异常消息
     * @return BusinessException对象
     */
    public static BusinessException of(Integer code, String message) {
        return new BusinessException(code, message);
    }
}