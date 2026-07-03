# Backend multi-stage Dockerfile
# Build jar with Maven then run with a lightweight JRE

FROM maven:3.8.8-eclipse-temurin-17 AS builder
WORKDIR /app
COPY pom.xml ./
COPY src ./src
RUN mvn -B -Dmaven.test.skip=true clean package

FROM eclipse-temurin:17-jre-jammy
WORKDIR /app
# copy the built jar (wildcard in case the final name contains version)
COPY --from=builder /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/app.jar"]
