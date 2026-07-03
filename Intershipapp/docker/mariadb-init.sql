CREATE DATABASE IF NOT EXISTS keycloak CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS camunda CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS alfresco CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON keycloak.* TO 'internshipflow'@'%';
GRANT ALL PRIVILEGES ON camunda.* TO 'internshipflow'@'%';
GRANT ALL PRIVILEGES ON alfresco.* TO 'internshipflow'@'%';
GRANT ALL PRIVILEGES ON internshipflow.* TO 'internshipflow'@'%';
FLUSH PRIVILEGES;
