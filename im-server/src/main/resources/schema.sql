-- ==================== IM即时通讯系统数据库初始化脚本 ====================
-- 数据库版本：MySQL 8.0+
-- 创建时间：2024-01-01
-- 作者：IM Team

-- 创建数据库
CREATE DATABASE IF NOT EXISTS `im_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE `im_db`;

-- ==================== 用户表 ====================
CREATE TABLE IF NOT EXISTS `t_user` (
    `id` BIGINT NOT NULL COMMENT '主键ID（雪花算法）',
    `username` VARCHAR(50) NOT NULL COMMENT '用户名',
    `password` VARCHAR(100) NOT NULL COMMENT '密码（加密存储）',
    `nickname` VARCHAR(50) DEFAULT NULL COMMENT '昵称',
    `phone` VARCHAR(20) DEFAULT NULL COMMENT '手机号',
    `email` VARCHAR(100) DEFAULT NULL COMMENT '邮箱',
    `avatar` VARCHAR(255) DEFAULT NULL COMMENT '头像URL',
    `branch_id` BIGINT DEFAULT NULL COMMENT '所属网点ID',
    `status` TINYINT DEFAULT 0 COMMENT '用户状态（0-正常，1-禁用）',
    `last_login_time` DATETIME DEFAULT NULL COMMENT '最后登录时间',
    `last_login_ip` VARCHAR(50) DEFAULT NULL COMMENT '最后登录IP',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT DEFAULT 0 COMMENT '逻辑删除标志（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_username` (`username`),
    UNIQUE KEY `uk_phone` (`phone`),
    KEY `idx_branch_id` (`branch_id`),
    KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- ==================== 网点表 ====================
CREATE TABLE IF NOT EXISTS `t_branch` (
    `id` BIGINT NOT NULL COMMENT '主键ID（雪花算法）',
    `name` VARCHAR(100) NOT NULL COMMENT '网点名称',
    `code` VARCHAR(50) NOT NULL COMMENT '网点编码',
    `address` VARCHAR(255) DEFAULT NULL COMMENT '网点地址',
    `province` VARCHAR(50) DEFAULT NULL COMMENT '省份',
    `city` VARCHAR(50) DEFAULT NULL COMMENT '城市',
    `district` VARCHAR(50) DEFAULT NULL COMMENT '区县',
    `contact_name` VARCHAR(50) DEFAULT NULL COMMENT '联系人姓名',
    `contact_phone` VARCHAR(20) DEFAULT NULL COMMENT '联系人电话',
    `status` TINYINT DEFAULT 0 COMMENT '网点状态（0-正常，1-禁用）',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT DEFAULT 0 COMMENT '逻辑删除标志（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_code` (`code`),
    KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='网点表';

-- ==================== 消息表 ====================
CREATE TABLE IF NOT EXISTS `t_message` (
    `id` BIGINT NOT NULL COMMENT '主键ID（雪花算法）',
    `from_user_id` BIGINT NOT NULL COMMENT '发送者用户ID',
    `to_user_id` BIGINT NOT NULL COMMENT '接收者用户ID',
    `to_type` TINYINT DEFAULT 1 COMMENT '接收者类型（1-用户，2-群组）',
    `content_type` TINYINT DEFAULT 1 COMMENT '消息类型（1-文本，2-图片，3-文件，4-语音，5-视频）',
    `content` TEXT NOT NULL COMMENT '消息内容',
    `media_url` VARCHAR(255) DEFAULT NULL COMMENT '媒体文件URL',
    `status` TINYINT DEFAULT 0 COMMENT '消息状态（0-发送中，1-已发送，2-已送达，3-已读）',
    `send_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '发送时间',
    `read_time` DATETIME DEFAULT NULL COMMENT '阅读时间',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT DEFAULT 0 COMMENT '逻辑删除标志（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    KEY `idx_from_user_id` (`from_user_id`),
    KEY `idx_to_user_id` (`to_user_id`),
    KEY `idx_send_time` (`send_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='消息表';

-- ==================== 联系人表 ====================
CREATE TABLE IF NOT EXISTS `t_contact` (
    `id` BIGINT NOT NULL COMMENT '主键ID（雪花算法）',
    `user_id` BIGINT NOT NULL COMMENT '用户ID',
    `contact_id` BIGINT NOT NULL COMMENT '联系人ID',
    `remark` VARCHAR(50) DEFAULT NULL COMMENT '联系人备注',
    `status` TINYINT DEFAULT 0 COMMENT '联系人状态（0-正常，1-已删除）',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT DEFAULT 0 COMMENT '逻辑删除标志（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_user_contact` (`user_id`, `contact_id`),
    KEY `idx_user_id` (`user_id`),
    KEY `idx_contact_id` (`contact_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='联系人表';

-- ==================== 群组表 ====================
CREATE TABLE IF NOT EXISTS `t_group` (
    `id` BIGINT NOT NULL COMMENT '主键ID（雪花算法）',
    `name` VARCHAR(100) NOT NULL COMMENT '群组名称',
    `avatar` VARCHAR(255) DEFAULT NULL COMMENT '群组头像',
    `owner_id` BIGINT NOT NULL COMMENT '群主用户ID',
    `description` VARCHAR(255) DEFAULT NULL COMMENT '群组描述',
    `max_members` INT DEFAULT 500 COMMENT '最大成员数',
    `member_count` INT DEFAULT 0 COMMENT '当前成员数',
    `status` TINYINT DEFAULT 0 COMMENT '群组状态（0-正常，1-已解散）',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT DEFAULT 0 COMMENT '逻辑删除标志（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    KEY `idx_owner_id` (`owner_id`),
    KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='群组表';

-- ==================== 组成员表 ====================
CREATE TABLE IF NOT EXISTS `t_group_member` (
    `id` BIGINT NOT NULL COMMENT '主键ID（雪花算法）',
    `group_id` BIGINT NOT NULL COMMENT '群组ID',
    `user_id` BIGINT NOT NULL COMMENT '用户ID',
    `role` TINYINT DEFAULT 0 COMMENT '成员角色（0-普通成员，1-管理员，2-群主）',
    `join_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '加入时间',
    `mute_until` DATETIME DEFAULT NULL COMMENT '禁言截止时间',
    `status` TINYINT DEFAULT 0 COMMENT '成员状态（0-正常，1-已退出）',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT DEFAULT 0 COMMENT '逻辑删除标志（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_group_user` (`group_id`, `user_id`),
    KEY `idx_group_id` (`group_id`),
    KEY `idx_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='群组成员表';

-- ==================== 初始化数据 ====================

-- 插入默认管理员用户（密码：admin123，使用BCrypt加密）
INSERT INTO `t_user` (`id`, `username`, `password`, `nickname`, `phone`, `email`, `status`) VALUES
(1, 'admin', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH', '系统管理员', '13800138000', 'admin@example.com', 0);

-- 插入测试网点
INSERT INTO `t_branch` (`id`, `name`, `code`, `address`, `province`, `city`, `district`, `contact_name`, `contact_phone`) VALUES
(1, '佛山物流世界网点', 'FS001', '广东省佛山市顺德区', '广东省', '佛山市', '顺德区', '张经理', '13900139000'),
(2, '广州天河网点', 'GZ001', '广东省广州市天河区', '广东省', '广州市', '天河区', '李经理', '13900139001');

-- ==================== 索引优化建议 ====================
-- 1. 定期清理已删除数据：DELETE FROM t_xxx WHERE deleted = 1 AND update_time < DATE_SUB(NOW(), INTERVAL 30 DAY);
-- 2. 消息表数据量大时，建议按时间分表或使用消息队列异步处理
-- 3. 用户在线状态建议使用Redis缓存，减少数据库查询压力