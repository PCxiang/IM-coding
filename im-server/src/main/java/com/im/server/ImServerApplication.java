package com.im.server;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * IM即时通讯系统启动类
 *
 * @author IM Team
 * @since 1.0.0
 */
@SpringBootApplication
public class ImServerApplication {

    /**
     * 应用启动入口
     *
     * @param args 启动参数
     */
    public static void main(String[] args) {
        SpringApplication.run(ImServerApplication.class, args);
        System.out.println("====================================");
        System.out.println("    IM即时通讯系统启动成功！");
        System.out.println("    接口文档地址: http://localhost:8080/api/doc.html");
        System.out.println("====================================");
    }
}