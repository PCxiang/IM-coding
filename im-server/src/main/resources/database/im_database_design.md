# IM即时通讯系统数据库设计文档

## 📋 数据库概述

**数据库名称：** im_db  
**MySQL版本：** 8.0+  
**字符集：** utf8mb4  
**排序规则：** utf8mb4_unicode_ci  
**业务场景：** 物流网点间即时通讯工具

---

## 📊 数据表总览

| 序号 | 表名 | 用途 | 核心说明 |
|------|------|------|----------|
| 1 | im_user | 用户表 | 手机号注册，网点关联 |
| 2 | im_user_platform_account | 平台账号绑定表 | 绑定融辉TMS等平台账号 |
| 3 | im_friend | 好友关系表 | 双向好友关系 |
| 4 | im_friend_group | 好友分组表 | 用户自定义好友分组 |
| 5 | im_group | 群组表 | 群组基本信息 |
| 6 | im_group_member | 群成员表 | 群组成员关系 |
| 7 | im_message_single | 单聊消息表 | 用户间单聊消息历史 |
| 8 | im_message_group | 群聊消息表 | 群组消息历史 |
| 9 | im_message_offline | 离线消息表 | 离线消息存储 |

---

## 🗄️ 详细表结构说明

### 1️⃣ im_user（用户表）

**用途：** 存储IM系统用户的基本信息，采用手机号注册方式。

**核心字段说明：**

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | BIGINT | 用户唯一标识，雪花算法生成 |
| phone | VARCHAR(20) | 手机号，登录账号，唯一索引 |
| nickname | VARCHAR(50) | 用户昵称，用于消息显示 |
| avatar | VARCHAR(255) | 用户头像URL |
| branch_id | BIGINT | 所属网点ID |
| branch_name | VARCHAR(100) | 网点名称（冗余字段） |
| status | TINYINT | 账号状态：0-正常，1-禁用，2-注销 |
| last_login_time | DATETIME | 最后登录时间 |
| last_active_time | DATETIME | 最后活跃时间（判断在线状态） |
| online_status | TINYINT | 在线状态：0-离线，1-在线，2-忙碌 |
| device_token | VARCHAR(255) | 推送设备Token（极光/华为等） |

**索引设计：**
- `uk_phone`：手机号唯一索引
- `idx_branch_id`：网点ID索引
- `idx_status`：状态索引
- `idx_last_active_time`：活跃时间索引（在线状态管理）

---

### 2️⃣ im_user_platform_account（平台账号绑定表）

**用途：** 存储用户绑定的各物流平台账号信息，如融辉物流TMS账号。

**核心字段说明：**

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | BIGINT | 记录ID |
| user_id | BIGINT | IM系统用户ID |
| platform_code | VARCHAR(50) | 平台编码（如：ronghui） |
| platform_name | VARCHAR(100) | 平台名称（如：融辉物流TMS） |
| platform_user_id | VARCHAR(100) | 平台用户ID/账号 |
| encrypted_password | VARCHAR(255) | AES加密后的密码 |
| extra_data | JSON | 扩展数据（平台特定信息） |
| bind_status | TINYINT | 绑定状态：0-待验证，1-已绑定，2-绑定失效 |
| bind_time | DATETIME | 绑定时间 |
| last_sync_time | DATETIME | 最后同步时间 |
| sync_status | TINYINT | 同步状态：0-未同步，1-同步成功，2-同步失败 |

**索引设计：**
- `uk_user_platform`：用户+平台+账号唯一索引
- `idx_user_id`：用户ID索引
- `idx_platform_code`：平台编码索引

**业务说明：**
- 一个用户可以绑定多个平台账号
- 密码使用AES加密存储，不使用MD5等不可逆加密（需要解密传输给第三方平台）

---

### 3️⃣ im_friend（好友关系表）

**用途：** 存储用户间的双向好友关系。

**核心字段说明：**

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | BIGINT | 记录ID |
| user_id | BIGINT | 用户ID |
| friend_id | BIGINT | 好友用户ID |
| friend_nickname | VARCHAR(50) | 好友备注昵称 |
| friend_group_id | BIGINT | 好友所属分组ID |
| status | TINYINT | 好友状态：0-待确认，1-已添加，2-已拒绝，3-已删除 |
| apply_remark | VARCHAR(255) | 申请备注 |
| apply_time | DATETIME | 申请时间 |
| agree_time | DATETIME | 同意时间 |
| is_top | TINYINT | 是否置顶：0-否，1-是 |
| is_dnd | TINYINT | 是否免打扰：0-否，1-是 |
| is_black | TINYINT | 是否拉黑：0-否，1-是 |

**索引设计：**
- `uk_user_friend`：用户+好友唯一索引
- `idx_user_id`：用户ID索引
- `idx_is_top`：置顶索引（好友列表排序）

**设计说明：**
- 双向好友需要两条记录（A->B 和 B->A）
- 好友申请需双方同意后才能成为好友
- 支持拉黑功能，拉黑后对方无法发起聊天

---

### 4️⃣ im_friend_group（好友分组表）

**用途：** 存储用户自定义的好友分组。

**核心字段说明：**

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | BIGINT | 分组ID |
| user_id | BIGINT | 用户ID |
| group_name | VARCHAR(50) | 分组名称 |
| group_order | INT | 排序序号 |

---

### 5️⃣ im_group（群组表）

**用途：** 存储群组基本信息。

**核心字段说明：**

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | BIGINT | 群组ID |
| name | VARCHAR(100) | 群名称 |
| avatar | VARCHAR(255) | 群头像URL |
| owner_id | BIGINT | 群主用户ID |
| description | VARCHAR(500) | 群描述 |
| type | TINYINT | 群类型：0-普通群，1-网点群，2-系统群 |
| branch_id | BIGINT | 所属网点ID（网点群必填） |
| max_member_count | INT | 最大成员数（默认500） |
| member_count | INT | 当前成员数（冗余字段） |
| status | TINYINT | 群状态：0-正常，1-全员禁言，2-已解散 |
| join_type | TINYINT | 加入方式：0-直接加入，1-需要验证，2-禁止加入 |
| history_visible | TINYINT | 历史消息可见性：0-不可见，1-可见 |

**索引设计：**
- `idx_owner_id`：群主ID索引
- `idx_type`：群类型索引
- `idx_branch_id`：网点ID索引（查询网点群）

**业务说明：**
- 网点群：同一网点的用户自动在群内
- 系统群：系统创建的全局通知群
- 群主可以转让、解散群

---

### 6️⃣ im_group_member（群成员表）

**用途：** 存储群组成员关系及成员在群内的信息。

**核心字段说明：**

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | BIGINT | 记录ID |
| group_id | BIGINT | 群组ID |
| user_id | BIGINT | 用户ID |
| nickname | VARCHAR(50) | 群内昵称 |
| role | TINYINT | 成员角色：0-普通成员，1-管理员，2-群主 |
| join_type | TINYINT | 加入方式：0-主动加入，1-被邀请 |
| join_time | DATETIME | 加入时间 |
| inviter_id | BIGINT | 邀请人用户ID |
| mute_until | DATETIME | 禁言截止时间（NULL表示未禁言） |
| is_deleted | TINYINT | 是否退群：0-在群，1-已退出 |

**索引设计：**
- `uk_group_user`：群组+用户唯一索引
- `idx_group_id`：群组ID索引
- `idx_role`：角色索引

**权限说明：**
- 群主：拥有所有权限，可解散群
- 管理员：可禁言用户、审核入群申请
- 普通成员：只能发送消息

---

### 7️⃣ im_message_single（单聊消息表）

**用途：** 存储用户间的单聊消息历史。

**核心字段说明：**

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | BIGINT | 消息ID |
| from_user_id | BIGINT | 发送者用户ID |
| to_user_id | BIGINT | 接收者用户ID |
| content | TEXT | 消息内容 |
| msg_type | TINYINT | 消息类型：1-文本，2-图片，3-语音，4-视频，5-文件，6-位置，7-名片 |
| media_url | VARCHAR(500) | 媒体文件URL |
| media_size | BIGINT | 媒体文件大小（字节） |
| thumbnail_url | VARCHAR(500) | 缩略图URL |
| duration | INT | 音视频时长（秒） |
| latitude | DECIMAL(10,7) | 位置纬度 |
| longitude | DECIMAL(10,7) | 位置经度 |
| location_name | VARCHAR(200) | 位置名称 |
| extra_data | JSON | 扩展数据 |
| status | TINYINT | 消息状态：0-发送中，1-已发送，2-已送达，3-已读 |
| is_revoke | TINYINT | 是否已撤回：0-否，1-是 |
| send_time | DATETIME | 发送时间 |
| read_time | DATETIME | 阅读时间 |

**索引设计：**
- `idx_from_to`：发送者+接收者复合索引（查询两人聊天记录）
- `idx_to_from`：接收者+发送者复合索引（反向查询）
- `idx_send_time`：发送时间索引（消息排序和分页）

**消息类型说明：**
| 类型值 | 说明 | 额外字段 |
|--------|------|----------|
| 1 | 文本消息 | content |
| 2 | 图片消息 | media_url, thumbnail_url |
| 3 | 语音消息 | media_url, duration |
| 4 | 视频消息 | media_url, thumbnail_url, duration |
| 5 | 文件消息 | media_url, media_size |
| 6 | 位置消息 | latitude, longitude, location_name |
| 7 | 名片消息 | extra_data（包含用户信息） |

**性能优化：**
- 建议按月份分表：im_message_single_YYYYMM
- 一年前的消息归档到冷存储
- 使用Redis缓存最近聊天记录

---

### 8️⃣ im_message_group（群聊消息表）

**用途：** 存储群组内的消息历史。

**核心字段说明：**

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | BIGINT | 消息ID |
| group_id | BIGINT | 群组ID |
| from_user_id | BIGINT | 发送者用户ID |
| content | TEXT | 消息内容 |
| msg_type | TINYINT | 消息类型（同单聊） |
| at_user_ids | JSON | @的用户ID列表 |
| status | TINYINT | 消息状态 |
| is_revoke | TINYINT | 是否已撤回 |
| send_time | DATETIME | 发送时间 |

**索引设计：**
- `idx_group_send_time`：群ID+发送时间复合索引
- 高频查询优化：群消息通常按时间倒序展示

---

### 9️⃣ im_message_offline（离线消息表）

**用途：** 存储用户离线期间收到的消息，用于消息漫游和推送通知。

**核心字段说明：**

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | BIGINT | 记录ID |
| user_id | BIGINT | 接收者用户ID |
| msg_id | BIGINT | 原消息ID |
| msg_type | TINYINT | 消息类型：1-单聊，2-群聊 |
| from_user_id | BIGINT | 发送者用户ID |
| group_id | BIGINT | 群组ID（群聊时必填） |
| title | VARCHAR(200) | 推送标题 |
| content | VARCHAR(500) | 推送内容摘要 |
| push_status | TINYINT | 推送状态：0-待推送，1-推送成功，2-推送失败，3-已失效 |
| push_time | DATETIME | 推送时间 |
| push_count | INT | 推送次数（重试机制） |
| expire_time | DATETIME | 过期时间 |

**索引设计：**
- `idx_user_unread`：用户+状态复合索引（查询未读消息）
- `idx_expire_time`：过期时间索引（清理过期消息）

**业务说明：**
- 用户上线后，删除离线消息记录
- 支持消息漫游：用户可在任意设备查看历史消息
- 推送通知：使用极光、华为等第三方推送服务

---

## 🔧 索引优化策略

### 高频查询优化

1. **用户登录查询**
   ```sql
   -- 使用唯一索引，快速定位用户
   SELECT * FROM im_user WHERE phone = '13800138000';
   ```
   索引：`uk_phone`

2. **聊天记录查询**
   ```sql
   -- 查询两个用户之间的聊天记录（按时间排序）
   SELECT * FROM im_message_single 
   WHERE (from_user_id = 1 AND to_user_id = 2)
      OR (from_user_id = 2 AND to_user_id = 1)
   ORDER BY send_time DESC
   LIMIT 20;
   ```
   索引：`idx_from_to`, `idx_to_from`

3. **群消息查询**
   ```sql
   -- 查询群消息（按时间倒序）
   SELECT * FROM im_message_group 
   WHERE group_id = 1
   ORDER BY send_time DESC
   LIMIT 20;
   ```
   索引：`idx_group_send_time`

4. **离线消息查询**
   ```sql
   -- 查询用户的未读消息
   SELECT * FROM im_message_offline 
   WHERE user_id = 1 AND push_status = 0;
   ```
   索引：`idx_user_unread`

---

## 💾 数据生命周期管理

### 消息数据策略

| 数据类型 | 保留周期 | 处理方式 |
|----------|----------|----------|
| 最近1个月消息 | 实时在线 | 保留在主表 |
| 1-3个月消息 | 在线查询 | 保留在归档表 |
| 3个月前消息 | 历史查询 | 迁移到冷存储 |
| 离线消息 | 即时 | 已读立即删除 |

### 清理策略

```sql
-- 清理过期离线消息（每天定时任务）
DELETE FROM im_message_offline 
WHERE push_status IN (1, 3) 
   OR expire_time < NOW();

-- 归档旧消息（每月定时任务）
INSERT INTO im_message_single_history 
SELECT * FROM im_message_single 
WHERE send_time < DATE_SUB(NOW(), INTERVAL 3 MONTH);

DELETE FROM im_message_single 
WHERE send_time < DATE_SUB(NOW(), INTERVAL 3 MONTH);
```

---

## 📈 性能优化建议

### 1. 分表策略

**按月份分表（推荐）：**
```sql
-- 创建按月分表
CREATE TABLE im_message_single_202401 LIKE im_message_single;
CREATE TABLE im_message_single_202402 LIKE im_message_single;
-- ...

-- 使用应用层路由
-- 根据 send_time 或用户ID路由到对应表
```

**MySQL分区表（可选）：**
```sql
ALTER TABLE im_message_single
PARTITION BY RANGE (YEAR(send_time) * 100 + MONTH(send_time)) (
    PARTITION p202401 VALUES LESS THAN (202402),
    PARTITION p202402 VALUES LESS THAN (202403),
    -- ...
);
```

### 2. 缓存策略

| 缓存类型 | 缓存内容 | 过期时间 |
|----------|----------|----------|
| 用户信息 | im_user基本信息 | 30分钟 |
| 好友列表 | im_friend关系数据 | 10分钟 |
| 群信息 | im_group基本信息 | 30分钟 |
| 最近消息 | 最近20条聊天记录 | 5分钟 |
| 在线状态 | 用户在线状态 | 实时更新 |

### 3. 消息队列

**场景：** 发送消息时，异步写入数据库

```java
// 消息发送流程
1. 用户发送消息 → 写入消息队列表 im_message_single
2. 更新发送者本地聊天列表
3. 异步处理：
   - 写入接收者的离线消息表
   - 推送通知
   - 更新消息索引
```

---

## 🔒 安全建议

### 1. 密码加密

```java
// AES加密平台密码
String encryptedPassword = AESUtil.encrypt(password, secretKey);

// 存储加密后的密码
INSERT INTO im_user_platform_account (encrypted_password) VALUES (encryptedPassword);
```

### 2. SQL注入防护

```java
// 使用参数化查询
@Select("SELECT * FROM im_user WHERE phone = #{phone}")
User findByPhone(@Param("phone") String phone);
```

### 3. 数据脱敏

```java
// 手机号脱敏
public String maskPhone(String phone) {
    if (phone == null || phone.length() < 7) {
        return phone;
    }
    return phone.substring(0, 3) + "****" + phone.substring(7);
}
```

---

## 📝 ER关系图

```
┌─────────────┐       ┌─────────────────────────┐
│  im_user    │       │ im_user_platform_account│
│  用户表     │───────│ 平台账号绑定表           │
└─────────────┘       └─────────────────────────┘
      │
      │
      ├──────────────┐
      │              │
      ▼              ▼
┌───────────┐  ┌──────────┐
│ im_friend │  │ im_group │
│ 好友关系表 │  │  群组表   │
└───────────┘  └──────────┘
      │              │
      │              ▼
      │      ┌───────────────┐
      │      │im_group_member│
      │      │  群成员表     │
      │      └───────────────┘
      │
      ▼
┌──────────────────┐
│ im_message_single │
│   单聊消息表      │
└──────────────────┘
      │
      ▼
┌───────────────────┐
│ im_message_offline│
│   离线消息表       │
└───────────────────┘
```

---

## 🚀 快速开始

### 1. 导入数据库

```bash
# 登录MySQL
mysql -u root -p

# 执行建表脚本
source /path/to/im_database.sql
```

### 2. 配置连接

```yaml
# application.yml
spring:
  datasource:
    url: jdbc:mysql://localhost:3306/im_db?useUnicode=true&characterEncoding=utf8
    username: root
    password: your_password
```

### 3. 验证表结构

```sql
-- 查看所有表
SHOW TABLES;

-- 查看表结构
DESC im_user;
DESC im_message_single;
```

---

**文档版本：** 1.0.0  
**更新日期：** 2024-01-01  
**维护团队：** IM Team