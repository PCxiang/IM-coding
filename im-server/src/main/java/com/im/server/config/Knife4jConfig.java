package com.im.server.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Knife4j接口文档配置类
 * 配置Swagger OpenAPI文档信息
 *
 * @author IM Team
 * @since 1.0.0
 */
@Configuration
public class Knife4jConfig {

    /**
     * 配置OpenAPI
     *
     * @return OpenAPI对象
     */
    @Bean
    public OpenAPI customOpenAPI() {
        // 创建安全方案（JWT认证）
        SecurityScheme securityScheme = new SecurityScheme()
                .type(SecurityScheme.Type.HTTP)
                .scheme("bearer")
                .bearerFormat("JWT")
                .in(SecurityScheme.In.HEADER)
                .name("Authorization")
                .description("JWT Token认证，格式：Bearer {token}");

        // 创建安全要求
        SecurityRequirement securityRequirement = new SecurityRequirement()
                .addList("BearerToken");

        return new OpenAPI()
                // 接口文档基本信息
                .info(new Info()
                        .title("IM即时通讯系统API文档")
                        .description("物流网点即时通讯系统后端接口文档\n\n" +
                                "## 功能模块\n" +
                                "- 用户认证：登录、注册、密码找回\n" +
                                "- 消息管理：发送消息、消息列表、消息详情\n" +
                                "- 联系人管理：联系人列表、添加联系人\n" +
                                "- 网点管理：网点信息、网点成员\n" +
                                "- 系统管理：用户管理、角色管理、权限管理\n\n" +
                                "## 认证说明\n" +
                                "大部分接口需要JWT认证，请在登录后获取Token并在请求头中携带")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("IM Team")
                                .email("im@example.com")
                                .url("https://github.com/PCxiang/IM-coding"))
                        .license(new License()
                                .name("Apache 2.0")
                                .url("https://www.apache.org/licenses/LICENSE-2.0")))
                // 添加安全方案
                .schemaRequirement("BearerToken", securityScheme)
                // 全局安全要求
                .addSecurityItem(securityRequirement);
    }
}