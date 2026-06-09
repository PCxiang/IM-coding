package com.im.server.common.constants;

/**
 * 系统常量类
 * 定义系统中使用的常量值
 *
 * @author IM Team
 * @since 1.0.0
 */
public class SystemConstants {

    /**
     * 用户状态：正常
     */
    public static final Integer USER_STATUS_NORMAL = 0;

    /**
     * 用户状态：禁用
     */
    public static final Integer USER_STATUS_DISABLED = 1;

    /**
     * 逻辑删除：未删除
     */
    public static final Integer NOT_DELETED = 0;

    /**
     * 逻辑删除：已删除
     */
    public static final Integer DELETED = 1;

    /**
     * 默认页码
     */
    public static final Integer DEFAULT_PAGE_NUM = 1;

    /**
     * 默认每页大小
     */
    public static final Integer DEFAULT_PAGE_SIZE = 10;

    /**
     * 最大每页大小
     */
    public static final Integer MAX_PAGE_SIZE = 100;

    /**
     * Token缓存Key前缀
     */
    public static final String TOKEN_CACHE_PREFIX = "im:token:";

    /**
     * 用户缓存Key前缀
     */
    public static final String USER_CACHE_PREFIX = "im:user:";

    /**
     * 在线用户缓存Key前缀
     */
    public static final String ONLINE_USER_CACHE_PREFIX = "im:online:";

    /**
     * 消息缓存Key前缀
     */
    public static final String MESSAGE_CACHE_PREFIX = "im:message:";

    /**
     * 验证码缓存Key前缀
     */
    public static final String VERIFY_CODE_CACHE_PREFIX = "im:verify:";

    /**
     * 验证码过期时间（秒）
     */
    public static final Long VERIFY_CODE_EXPIRE_TIME = 300L;

    /**
     * Token过期时间（秒）- 7天
     */
    public static final Long TOKEN_EXPIRE_TIME = 604800L;

    /**
     * 验证码长度
     */
    public static final Integer VERIFY_CODE_LENGTH = 6;

    /**
     * 密码最小长度
     */
    public static final Integer PASSWORD_MIN_LENGTH = 6;

    /**
     * 密码最大长度
     */
    public static final Integer PASSWORD_MAX_LENGTH = 20;

    /**
     * 用户名最小长度
     */
    public static final Integer USERNAME_MIN_LENGTH = 3;

    /**
     * 用户名最大长度
     */
    public static final Integer USERNAME_MAX_LENGTH = 20;
}