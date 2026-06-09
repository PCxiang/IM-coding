-- ==================== IM即时通讯系统数据库设计 ====================
-- 数据库版本：MySQL 8.0+
-- 编码：utf8mb4
-- 排序规则：utf8mb4_unicode_ci
-- 业务场景：物流网点间即时通讯工具
-- 设计理念：高性能、易扩展、支持高并发消息场景

-- ==================== 创建数据库 ====================
CREATE DATABASE IF NOT EXISTS `im_db` 
    DEFAULT CHARACTER SET utf8mb4 
    COLLATE utf8mb4_unicode_ci;

USE `im_db`;

-- ==================== 1. 用户表 ====================
-- 用途：存储用户基本信息，采用手机号注册方式
-- 核心字段：
--   - phone：手机号作为登录账号，唯一且必填
--   - nickname：用户昵称，用于消息显示
--   - avatar：用户头像URL
--   - branch_id：所属网点ID，关联网点信息
--   - status：账号状态（正常/禁用）

CREATE TABLE `im_user` (
    `id` BIGINT UNSIGNED NOT NULL COMMENT '用户ID（雪花算法）',
    `phone` VARCHAR(20) NOT NULL COMMENT '手机号（登录账号）',
    `nickname` VARCHAR(50) NOT NULL COMMENT '用户昵称',
    `avatar` VARCHAR(255) DEFAULT NULL COMMENT '头像URL',
    `branch_id` BIGINT UNSIGNED DEFAULT NULL COMMENT '所属网点ID',
    `branch_name` VARCHAR(100) DEFAULT NULL COMMENT '所属网点名称（冗余字段，避免频繁关联查询）',
    `status` TINYINT NOT NULL DEFAULT 0 COMMENT '账号状态（0-正常，1-禁用，2-注销）',
    `last_login_time` DATETIME DEFAULT NULL COMMENT '最后登录时间',
    `last_login_ip` VARCHAR(50) DEFAULT NULL COMMENT '最后登录IP地址',
    `last_active_time` DATETIME DEFAULT NULL COMMENT '最后活跃时间（用于在线状态判断）',
    `online_status` TINYINT DEFAULT 0 COMMENT '在线状态（0-离线，1-在线，2-忙碌）',
    `device_type` VARCHAR(20) DEFAULT NULL COMMENT '设备类型（android/ios/web）',
    `device_token` VARCHAR(255) DEFAULT NULL COMMENT '推送设备Token（极光/华为等）',
    `signature` VARCHAR(255) DEFAULT NULL COMMENT '个性签名',
    `gender` TINYINT DEFAULT 0 COMMENT '性别（0-未知，1-男，2-女）',
    `birthday` DATE DEFAULT NULL COMMENT '生日',
    `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT NOT NULL DEFAULT 0 COMMENT '逻辑删除（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_phone` (`phone`),
    KEY `idx_branch_id` (`branch_id`),
    KEY `idx_status` (`status`),
    KEY `idx_last_active_time` (`last_active_time`),
    KEY `idx_deleted` (`deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- ==================== 2. 用户平台账号绑定表 ====================
-- 用途：存储用户绑定的各物流平台账号信息（如融辉物流TMS账号）
-- 核心字段：
--   - platform_code：平台编码（ronghui/其他）
--   - platform_user_id：平台用户ID
--   - encrypted_password：加密后的平台密码
--   - bind_status：绑定状态

CREATE TABLE `im_user_platform_account` (
    `id` BIGINT UNSIGNED NOT NULL COMMENT '记录ID（雪花算法）',
    `user_id` BIGINT UNSIGNED NOT NULL COMMENT 'IM系统用户ID',
    `platform_code` VARCHAR(50) NOT NULL COMMENT '平台编码（如：ronghui）',
    `platform_name` VARCHAR(100) NOT NULL COMMENT '平台名称（如：融辉物流TMS）',
    `platform_user_id` VARCHAR(100) NOT NULL COMMENT '平台用户ID/账号',
    `encrypted_password` VARCHAR(255) NOT NULL COMMENT '加密后的密码（AES加密）',
    `extra_data` JSON DEFAULT NULL COMMENT '扩展数据（JSON格式，存储平台特定信息）',
    `bind_status` TINYINT NOT NULL DEFAULT 1 COMMENT '绑定状态（0-待验证，1-已绑定，2-绑定失效）',
    `bind_time` DATETIME DEFAULT NULL COMMENT '绑定时间',
    `last_sync_time` DATETIME DEFAULT NULL COMMENT '最后同步时间',
    `sync_status` TINYINT DEFAULT 0 COMMENT '同步状态（0-未同步，1-同步成功，2-同步失败）',
    `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT NOT NULL DEFAULT 0 COMMENT '逻辑删除（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_user_platform` (`user_id`, `platform_code`, `platform_user_id`),
    KEY `idx_user_id` (`user_id`),
    KEY `idx_platform_code` (`platform_code`),
    KEY `idx_bind_status` (`bind_status`),
    KEY `idx_deleted` (`deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户平台账号绑定表';

-- ==================== 3. 好友关系表 ====================
-- 用途：存储用户间的双向好友关系
-- 核心字段：
--   - user_id：用户ID
--   - friend_id：好友用户ID
--   - status：好友状态（待确认/已同意/已拒绝/已删除）
-- 设计说明：双向好友需要两条记录（A->B 和 B->A）

CREATE TABLE `im_friend` (
    `id` BIGINT UNSIGNED NOT NULL COMMENT '记录ID（雪花算法）',
    `user_id` BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
    `friend_id` BIGINT UNSIGNED NOT NULL COMMENT '好友用户ID',
    `friend_nickname` VARCHAR(50) DEFAULT NULL COMMENT '好友备注昵称',
    `friend_group_id` BIGINT UNSIGNED DEFAULT NULL COMMENT '好友所属分组ID',
    `status` TINYINT NOT NULL DEFAULT 0 COMMENT '好友状态（0-待确认，1-已添加，2-已拒绝，3-已删除）',
    `apply_remark` VARCHAR(255) DEFAULT NULL COMMENT '申请备注',
    `apply_time` DATETIME DEFAULT NULL COMMENT '申请时间',
    `agree_time` DATETIME DEFAULT NULL COMMENT '同意时间',
    `is_top` TINYINT DEFAULT 0 COMMENT '是否置顶（0-否，1-是）',
    `is_dnd` TINYINT DEFAULT 0 COMMENT '是否免打扰（0-否，1-是）',
    `is_black` TINYINT DEFAULT 0 COMMENT '是否拉黑（0-否，1-是）',
    `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT NOT NULL DEFAULT 0 COMMENT '逻辑删除（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_user_friend` (`user_id`, `friend_id`),
    KEY `idx_user_id` (`user_id`),
    KEY `idx_friend_id` (`friend_id`),
    KEY `idx_status` (`status`),
    KEY `idx_is_top` (`is_top`),
    KEY `idx_is_dnd` (`is_dnd`),
    KEY `idx_deleted` (`deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='好友关系表';

-- ==================== 好友分组表 ====================
-- 用途：存储用户自定义的好友分组
CREATE TABLE `im_friend_group` (
    `id` BIGINT UNSIGNED NOT NULL COMMENT '分组ID（雪花算法）',
    `user_id` BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
    `group_name` VARCHAR(50) NOT NULL COMMENT '分组名称',
    `group_order` INT DEFAULT 0 COMMENT '排序序号',
    `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT NOT NULL DEFAULT 0 COMMENT '逻辑删除（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    KEY `idx_user_id` (`user_id`),
    KEY `idx_deleted` (`deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='好友分组表';

-- ==================== 4. 群组表 ====================
-- 用途：存储群组基本信息
-- 核心字段：
--   - name：群名称
--   - avatar：群头像
--   - owner_id：群主ID
--   - member_count：成员数量（冗余字段，避免频繁统计）
--   - type：群类型（普通群/网点群）

CREATE TABLE `im_group` (
    `id` BIGINT UNSIGNED NOT NULL COMMENT '群组ID（雪花算法）',
    `name` VARCHAR(100) NOT NULL COMMENT '群名称',
    `avatar` VARCHAR(255) DEFAULT NULL COMMENT '群头像URL',
    `owner_id` BIGINT UNSIGNED NOT NULL COMMENT '群主用户ID',
    `description` VARCHAR(500) DEFAULT NULL COMMENT '群描述',
    `type` TINYINT NOT NULL DEFAULT 0 COMMENT '群类型（0-普通群，1-网点群，2-系统群）',
    `branch_id` BIGINT UNSIGNED DEFAULT NULL COMMENT '所属网点ID（网点群必填）',
    `max_member_count` INT NOT NULL DEFAULT 500 COMMENT '最大成员数',
    `member_count` INT NOT NULL DEFAULT 0 COMMENT '当前成员数（冗余字段）',
    `status` TINYINT NOT NULL DEFAULT 0 COMMENT '群状态（0-正常，1-全员禁言，2-已解散）',
    `join_type` TINYINT NOT NULL DEFAULT 0 COMMENT '加入方式（0-直接加入，1-需要验证，2-禁止加入）',
    `history_visible` TINYINT DEFAULT 1 COMMENT '历史消息可见性（0-不可见，1-可见）',
    `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT NOT NULL DEFAULT 0 COMMENT '逻辑删除（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    KEY `idx_owner_id` (`owner_id`),
    KEY `idx_type` (`type`),
    KEY `idx_branch_id` (`branch_id`),
    KEY `idx_status` (`status`),
    KEY `idx_deleted` (`deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='群组表';

-- ==================== 5. 群成员表 ====================
-- 用途：存储群组成员关系及成员在群内的信息
-- 核心字段：
--   - role：成员角色（群主/管理员/普通成员）
--   - join_type：加入方式（主动加入/被邀请）
--   - mute_until：禁言截止时间（NULL表示未禁言）

CREATE TABLE `im_group_member` (
    `id` BIGINT UNSIGNED NOT NULL COMMENT '记录ID（雪花算法）',
    `group_id` BIGINT UNSIGNED NOT NULL COMMENT '群组ID',
    `user_id` BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
    `nickname` VARCHAR(50) DEFAULT NULL COMMENT '群内昵称',
    `role` TINYINT NOT NULL DEFAULT 0 COMMENT '成员角色（0-普通成员，1-管理员，2-群主）',
    `join_type` TINYINT DEFAULT 0 COMMENT '加入方式（0-主动加入，1-被邀请）',
    `join_time` DATETIME DEFAULT NULL COMMENT '加入时间',
    `inviter_id` BIGINT UNSIGNED DEFAULT NULL COMMENT '邀请人用户ID',
    `mute_until` DATETIME DEFAULT NULL COMMENT '禁言截止时间（NULL-未禁言）',
    `is_deleted` TINYINT DEFAULT 0 COMMENT '是否退群（0-在群，1-已退出）',
    `quit_time` DATETIME DEFAULT NULL COMMENT '退群时间',
    `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT NOT NULL DEFAULT 0 COMMENT '逻辑删除（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_group_user` (`group_id`, `user_id`),
    KEY `idx_group_id` (`group_id`),
    KEY `idx_user_id` (`user_id`),
    KEY `idx_role` (`role`),
    KEY `idx_deleted` (`deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='群成员表';

-- ==================== 6. 单聊消息表 ====================
-- 用途：存储用户间的单聊消息历史
-- 核心字段：
--   - from_user_id：发送者ID
--   - to_user_id：接收者ID
--   - content：消息内容
--   - msg_type：消息类型（文本/图片/语音/视频/文件/位置/名片）
--   - status：消息状态（发送中/已发送/已送达/已读/撤回/删除）
--   - is_revoke：是否已撤回
-- 设计说明：按时间范围分表或分区，提升查询性能

CREATE TABLE `im_message_single` (
    `id` BIGINT UNSIGNED NOT NULL COMMENT '消息ID（雪花算法）',
    `from_user_id` BIGINT UNSIGNED NOT NULL COMMENT '发送者用户ID',
    `to_user_id` BIGINT UNSIGNED NOT NULL COMMENT '接收者用户ID',
    `content` TEXT NOT NULL COMMENT '消息内容',
    `msg_type` TINYINT NOT NULL DEFAULT 1 COMMENT '消息类型（1-文本，2-图片，3-语音，4-视频，5-文件，6-位置，7-名片，8-撤回，9-系统消息）',
    `content_type` VARCHAR(50) DEFAULT NULL COMMENT '内容格式（text/json/custom）',
    `media_url` VARCHAR(500) DEFAULT NULL COMMENT '媒体文件URL',
    `media_size` BIGINT DEFAULT NULL COMMENT '媒体文件大小（字节）',
    `thumbnail_url` VARCHAR(500) DEFAULT NULL COMMENT '缩略图URL',
    `duration` INT DEFAULT NULL COMMENT '音视频时长（秒）',
    `latitude` DECIMAL(10,7) DEFAULT NULL COMMENT '位置纬度',
    `longitude` DECIMAL(10,7) DEFAULT NULL COMMENT '位置经度',
    `location_name` VARCHAR(200) DEFAULT NULL COMMENT '位置名称',
    `extra_data` JSON DEFAULT NULL COMMENT '扩展数据（JSON格式）',
    `status` TINYINT NOT NULL DEFAULT 0 COMMENT '消息状态（0-发送中，1-已发送，2-已送达，3-已读，4-已撤回，5-发送失败）',
    `is_revoke` TINYINT DEFAULT 0 COMMENT '是否已撤回（0-否，1-是）',
    `revoke_time` DATETIME DEFAULT NULL COMMENT '撤回时间',
    `send_time` DATETIME NOT NULL COMMENT '发送时间',
    `read_time` DATETIME DEFAULT NULL COMMENT '阅读时间',
    `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT NOT NULL DEFAULT 0 COMMENT '逻辑删除（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    KEY `idx_from_user_id` (`from_user_id`),
    KEY `idx_to_user_id` (`to_user_id`),
    KEY `idx_from_to` (`from_user_id`, `to_user_id`),
    KEY `idx_to_from` (`to_user_id`, `from_user_id`),
    KEY `idx_send_time` (`send_time`),
    KEY `idx_status` (`status`),
    KEY `idx_deleted` (`deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='单聊消息表';

-- ==================== 7. 群聊消息表 ====================
-- 用途：存储群组内的消息历史
-- 核心字段：
--   - group_id：群组ID
--   - from_user_id：发送者ID
--   - at_user_ids：@的用户ID列表（JSON格式）
-- 设计说明：消息量大，建议按月分表

CREATE TABLE `im_message_group` (
    `id` BIGINT UNSIGNED NOT NULL COMMENT '消息ID（雪花算法）',
    `group_id` BIGINT UNSIGNED NOT NULL COMMENT '群组ID',
    `from_user_id` BIGINT UNSIGNED NOT NULL COMMENT '发送者用户ID',
    `content` TEXT NOT NULL COMMENT '消息内容',
    `msg_type` TINYINT NOT NULL DEFAULT 1 COMMENT '消息类型（1-文本，2-图片，3-语音，4-视频，5-文件，6-位置，7-名片，8-撤回，9-系统消息）',
    `content_type` VARCHAR(50) DEFAULT NULL COMMENT '内容格式',
    `media_url` VARCHAR(500) DEFAULT NULL COMMENT '媒体文件URL',
    `media_size` BIGINT DEFAULT NULL COMMENT '媒体文件大小（字节）',
    `thumbnail_url` VARCHAR(500) DEFAULT NULL COMMENT '缩略图URL',
    `duration` INT DEFAULT NULL COMMENT '音视频时长（秒）',
    `latitude` DECIMAL(10,7) DEFAULT NULL COMMENT '位置纬度',
    `longitude` DECIMAL(10,7) DEFAULT NULL COMMENT '位置经度',
    `location_name` VARCHAR(200) DEFAULT NULL COMMENT '位置名称',
    `at_user_ids` JSON DEFAULT NULL COMMENT '@的用户ID列表',
    `extra_data` JSON DEFAULT NULL COMMENT '扩展数据',
    `status` TINYINT NOT NULL DEFAULT 0 COMMENT '消息状态（0-发送中，1-已发送，2-已送达，3-已读，4-已撤回，5-发送失败）',
    `is_revoke` TINYINT DEFAULT 0 COMMENT '是否已撤回（0-否，1-是）',
    `revoke_time` DATETIME DEFAULT NULL COMMENT '撤回时间',
    `send_time` DATETIME NOT NULL COMMENT '发送时间',
    `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT NOT NULL DEFAULT 0 COMMENT '逻辑删除（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    KEY `idx_group_id` (`group_id`),
    KEY `idx_from_user_id` (`from_user_id`),
    KEY `idx_group_send_time` (`group_id`, `send_time`),
    KEY `idx_send_time` (`send_time`),
    KEY `idx_status` (`status`),
    KEY `idx_deleted` (`deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='群聊消息表';

-- ==================== 8. 离线消息表 ====================
-- 用途：存储用户离线期间收到的消息，用于消息漫游和推送通知
-- 核心字段：
--   - user_id：接收者用户ID
--   - msg_id：原消息ID
--   - msg_type：消息类型（单聊/群聊）
--   - status：推送状态（待推送/已推送/已失效）
-- 设计说明：消息送达或用户上线后应删除离线记录

CREATE TABLE `im_message_offline` (
    `id` BIGINT UNSIGNED NOT NULL COMMENT '记录ID（雪花算法）',
    `user_id` BIGINT UNSIGNED NOT NULL COMMENT '接收者用户ID',
    `msg_id` BIGINT UNSIGNED NOT NULL COMMENT '原消息ID（单聊或群聊消息ID）',
    `msg_type` TINYINT NOT NULL COMMENT '消息类型（1-单聊，2-群聊）',
    `from_user_id` BIGINT UNSIGNED NOT NULL COMMENT '发送者用户ID',
    `group_id` BIGINT UNSIGNED DEFAULT NULL COMMENT '群组ID（群聊时必填）',
    `title` VARCHAR(200) DEFAULT NULL COMMENT '推送标题',
    `content` VARCHAR(500) DEFAULT NULL COMMENT '推送内容摘要',
    `push_status` TINYINT DEFAULT 0 COMMENT '推送状态（0-待推送，1-推送成功，2-推送失败，3-已失效）',
    `push_time` DATETIME DEFAULT NULL COMMENT '推送时间',
    `push_count` INT DEFAULT 0 COMMENT '推送次数',
    `expire_time` DATETIME DEFAULT NULL COMMENT '过期时间（超过此时间不再推送）',
    `read_time` DATETIME DEFAULT NULL COMMENT '阅读时间',
    `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `deleted` TINYINT NOT NULL DEFAULT 0 COMMENT '逻辑删除（0-未删除，1-已删除）',
    PRIMARY KEY (`id`),
    KEY `idx_user_id` (`user_id`),
    KEY `idx_user_unread` (`user_id`, `push_status`, `deleted`),
    KEY `idx_msg_id` (`msg_id`),
    KEY `idx_push_status` (`push_status`),
    KEY `idx_expire_time` (`expire_time`),
    KEY `idx_deleted` (`deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='离线消息表';

-- ==================== 索引优化说明 ====================
/*
1. im_user表索引：
   - uk_phone：手机号唯一索引，用于快速登录
   - idx_branch_id：网点ID索引，用于查询网点用户
   - idx_status：状态索引，用于筛选正常用户
   - idx_last_active_time：活跃时间索引，用于在线状态管理

2. im_friend表索引：
   - uk_user_friend：用户+好友唯一索引，防止重复好友
   - idx_user_id：用户索引，用于查询用户的所有好友
   - idx_is_top：置顶索引，用于好友列表排序

3. im_message_single表索引：
   - idx_from_to：发送者+接收者复合索引，用于查询两人聊天记录
   - idx_to_from：接收者+发送者复合索引，用于反向查询
   - idx_send_time：发送时间索引，用于消息排序和分页

4. im_message_group表索引：
   - idx_group_send_time：群ID+发送时间复合索引，用于查询群消息
   - 高频查询优化：群消息通常按时间倒序

5. im_message_offline表索引：
   - idx_user_unread：用户+状态复合索引，用于查询未读消息
   - 定期清理：已推送的消息应定期清理，避免表过大
*/

-- ==================== 性能优化建议 ====================
/*
1. 消息表分表策略：
   - 按月份分表：im_message_single_YYYYMM
   - 一年前的消息归档到冷存储
   - 使用MySQL分区表简化管理

2. 索引优化：
   - 避免在高频更新的字段上建过多索引
   - 定期分析慢查询，优化索引
   - 使用EXPLAIN分析查询计划

3. 表分区策略：
   - 消息表按时间范围分区
   - 离线消息表按用户ID哈希分区

4. SQL编写规范：
   - 查询时指定需要的列，避免SELECT *
   - 使用LIMIT限制返回数量
   - 避免在WHERE中对索引字段使用函数

5. 数据清理策略：
   - 消息表：保留最近3个月数据，过期归档
   - 离线消息：已读消息立即删除
   - 日志表：定期清理历史数据
*/