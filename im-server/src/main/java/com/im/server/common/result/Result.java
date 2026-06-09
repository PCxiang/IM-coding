package com.im.server.common.result;

import lombok.Data;
import java.io.Serializable;

/**
 * 统一返回结果封装类
 * 用于规范API接口的返回格式
 *
 * @param <T> 返回数据类型
 * @author IM Team
 * @since 1.0.0
 */
@Data
public class Result<T> implements Serializable {

    private static final long serialVersionUID = 1L;

    /**
     * 状态码
     */
    private Integer code;

    /**
     * 返回消息
     */
    private String message;

    /**
     * 返回数据
     */
    private T data;

    /**
     * 时间戳
     */
    private Long timestamp;

    /**
     * 成功状态码
     */
    public static final Integer SUCCESS_CODE = 200;

    /**
     * 失败状态码
     */
    public static final Integer FAIL_CODE = 500;

    /**
     * 无权限状态码
     */
    public static final Integer UNAUTHORIZED_CODE = 401;

    /**
     * 资源不存在状态码
     */
    public static final Integer NOT_FOUND_CODE = 404;

    /**
     * 参数错误状态码
     */
    public static final Integer BAD_REQUEST_CODE = 400;

    /**
     * 默认构造方法
     */
    public Result() {
        this.timestamp = System.currentTimeMillis();
    }

    /**
     * 全参数构造方法
     *
     * @param code    状态码
     * @param message 返回消息
     * @param data    返回数据
     */
    public Result(Integer code, String message, T data) {
        this.code = code;
        this.message = message;
        this.data = data;
        this.timestamp = System.currentTimeMillis();
    }

    /**
     * 成功返回（无数据）
     *
     * @return Result对象
     */
    public static <T> Result<T> success() {
        return new Result<>(SUCCESS_CODE, "操作成功", null);
    }

    /**
     * 成功返回（有数据）
     *
     * @param data 返回数据
     * @return Result对象
     */
    public static <T> Result<T> success(T data) {
        return new Result<>(SUCCESS_CODE, "操作成功", data);
    }

    /**
     * 成功返回（自定义消息）
     *
     * @param message 返回消息
     * @param data    返回数据
     * @return Result对象
     */
    public static <T> Result<T> success(String message, T data) {
        return new Result<>(SUCCESS_CODE, message, data);
    }

    /**
     * 失败返回（默认消息）
     *
     * @return Result对象
     */
    public static <T> Result<T> fail() {
        return new Result<>(FAIL_CODE, "操作失败", null);
    }

    /**
     * 失败返回（自定义消息）
     *
     * @param message 返回消息
     * @return Result对象
     */
    public static <T> Result<T> fail(String message) {
        return new Result<>(FAIL_CODE, message, null);
    }

    /**
     * 失败返回（自定义状态码和消息）
     *
     * @param code    状态码
     * @param message 返回消息
     * @return Result对象
     */
    public static <T> Result<T> fail(Integer code, String message) {
        return new Result<>(code, message, null);
    }

    /**
     * 失败返回（自定义状态码、消息和数据）
     *
     * @param code    状态码
     * @param message 返回消息
     * @param data    返回数据
     * @return Result对象
     */
    public static <T> Result<T> fail(Integer code, String message, T data) {
        return new Result<>(code, message, data);
    }

    /**
     * 无权限返回
     *
     * @param message 返回消息
     * @return Result对象
     */
    public static <T> Result<T> unauthorized(String message) {
        return new Result<>(UNAUTHORIZED_CODE, message, null);
    }

    /**
     * 资源不存在返回
     *
     * @param message 返回消息
     * @return Result对象
     */
    public static <T> Result<T> notFound(String message) {
        return new Result<>(NOT_FOUND_CODE, message, null);
    }

    /**
     * 参数错误返回
     *
     * @param message 返回消息
     * @return Result对象
     */
    public static <T> Result<T> badRequest(String message) {
        return new Result<>(BAD_REQUEST_CODE, message, null);
    }

    /**
     * 判断是否成功
     *
     * @return true-成功，false-失败
     */
    public boolean isSuccess() {
        return SUCCESS_CODE.equals(this.code);
    }

    /**
     * 判断是否失败
     *
     * @return true-失败，false-成功
     */
    public boolean isFail() {
        return !isSuccess();
    }
}