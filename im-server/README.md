# IM即时通讯系统后端服务

## 项目简介

这是一个基于Spring Boot 3.x的物流网点即时通讯（IM）系统后端服务，提供用户认证、消息管理、联系人管理、网点管理等功能。

## 技术栈

| 技术 | 版本 | 说明 |
|------|------|------|
| Spring Boot | 3.2.5 | 核心框架 |
| MyBatis-Plus | 3.5.5 | ORM框架 |
| MySQL | 8.0+ | 数据库 |
| Redis | 7.x | 缓存和会话 |
| JWT | 0.12.5 | Token认证 |
| Knife4j | 4.4.0 | 接口文档 |
| Lombok | - | 简化代码 |
| Hutool | 5.8.26 | 工具类库 |

## 项目结构

```
im-server/
├── src/main/java/com/im/server/
│   ├── controller/          # 控制器层
│   ├── service/             # 服务层
│   │   └── impl/            # 服务实现
│   ├── mapper/              # Mapper接口
│   ├── entity/              # 实体类
│   ├── config/              # 配置类
│   ├── common/              # 公共模块
│   │   ├── exception/       # 异常处理
│   │   ├── result/          # 返回结果封装
│   │   ├── utils/           # 工具类
│   │   └── constants/       # 常量定义
│   ├── dto/                 # 数据传输对象
│   └── ImServerApplication.java  # 启动类
├── src/main/resources/
│   ├── application.yml      # 配置文件
│   ├── schema.sql           # 数据库初始化脚本
│   └── mapper/              # Mapper XML文件
└── pom.xml                  # Maven依赖配置
```

## 快速开始

### 1. 环境准备

确保已安装以下环境：
- JDK 17+
- Maven 3.6+
- MySQL 8.0+
- Redis 7.x

### 2. 数据库初始化

```bash
# 创建数据库并导入表结构
mysql -u root -p < src/main/resources/schema.sql
```

### 3. 配置修改

修改 `application.yml` 中的数据库和Redis配置：

```yaml
spring:
  datasource:
    url: jdbc:mysql://localhost:3306/im_db
    username: root
    password: your_password
  data:
    redis:
      host: localhost
      port: 6379
      password: your_redis_password
```

### 4. 启动项目

```bash
# 编译项目
mvn clean install

# 启动服务
mvn spring-boot:run

# 或者直接运行jar包
java -jar target/im-server-1.0.0.jar
```

### 5. 访问接口文档

启动成功后，访问：http://localhost:8080/api/doc.html

## API接口

### 认证模块

| 接口 | 方法 | 说明 | 是否需要认证 |
|------|------|------|-------------|
| /auth/login | POST | 用户登录 | 否 |
| /auth/register | POST | 用户注册 | 否 |
| /auth/send-code | POST | 发送验证码 | 否 |
| /auth/reset-password | POST | 重置密码 | 否 |
| /auth/refresh-token | POST | 刷新Token | 是 |
| /auth/user-info | GET | 获取用户信息 | 是 |
| /auth/logout | POST | 退出登录 | 是 |

## 核心功能

### 1. JWT认证

- 使用JWT Token进行用户认证
- Token存储在Redis中，支持分布式部署
- Token过期时间可配置（默认7天）

### 2. 统一返回格式

```json
{
    "code": 200,
    "message": "操作成功",
    "data": {},
    "timestamp": 1234567890
}
```

### 3. 全局异常处理

自动捕获并处理以下异常：
- 参数校验异常
- 业务异常
- 系统异常

### 4. MyBatis-Plus集成

- 自动分页
- 逻辑删除
- 自动填充创建/更新时间
- 乐观锁支持

### 5. Redis缓存

- Token缓存
- 用户信息缓存
- 在线状态缓存
- 验证码缓存

## 开发指南

### 新增接口示例

1. 创建实体类（继承BaseEntity）
2. 创建Mapper接口
3. 创建Service接口和实现类
4. 创建Controller（使用Swagger注解）

### 代码规范

- 使用Lombok简化代码
- 使用Swagger注解描述接口
- 统一使用Result返回结果
- 异常使用BusinessException抛出

## 部署说明

### Docker部署

```bash
# 构建镜像
docker build -t im-server:1.0.0 .

# 运行容器
docker run -d -p 8080:8080 --name im-server im-server:1.0.0
```

### 生产环境配置

建议修改以下配置：
- JWT密钥（使用随机生成的256位密钥）
- 数据库连接池大小
- Redis连接池配置
- 日志级别

## 许可证

Apache License 2.0

## 联系方式

- 作者：IM Team
- Email：im@example.com
- GitHub：https://github.com/PCxiang/IM-coding