package com.siga.internshipflow.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;
import java.util.Properties;

@Configuration
public class DataSourceConfig {

    @Value("${spring.datasource.url}")
    private String jdbcUrl;

    @Value("${spring.datasource.username}")
    private String username;

    @Value("${spring.datasource.password}")
    private String password;

    @Bean
    @Primary
    public DataSource dataSource() {
        HikariConfig config = new HikariConfig();
        config.setJdbcUrl(jdbcUrl);
        config.setUsername(username);
        config.setPassword(password);
        
        // Détection automatique du driver (support H2 vs MariaDB)
        if (jdbcUrl.contains("h2")) {
            config.setDriverClassName("org.h2.Driver");
        } else {
            config.setDriverClassName("org.mariadb.jdbc.Driver");
            
            // Propriétés spécifiques MariaDB uniquement si on utilise MariaDB
            Properties dataSourceProperties = new Properties();
            dataSourceProperties.setProperty("useGssapiAuth", "false");
            dataSourceProperties.setProperty("useSSL", "false");
            dataSourceProperties.setProperty("allowPublicKeyRetrieval", "true");
            dataSourceProperties.setProperty("trustServerCertificate", "true");
            dataSourceProperties.setProperty("allowMultiQueries", "true");
            dataSourceProperties.setProperty("disableSslHostnameVerification", "true");
            dataSourceProperties.setProperty("sessionVariables", "sql_mode='STRICT_TRANS_TABLES'");
            config.setDataSourceProperties(dataSourceProperties);
        }
        
        // Configuration HikariCP
        config.setMaximumPoolSize(10);
        config.setMinimumIdle(2);
        config.setConnectionTimeout(30000);
        config.setIdleTimeout(600000);
        config.setMaxLifetime(1800000);
        config.setAutoCommit(true);
        config.setTransactionIsolation("TRANSACTION_READ_COMMITTED");
        config.setConnectionTestQuery("SELECT 1");
        config.setPoolName("InternshipFlowPool");
        
        return new HikariDataSource(config);
    }
}
