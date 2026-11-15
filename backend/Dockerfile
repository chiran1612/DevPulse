FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn -B package -DskipTests
FROM eclipse-temurin:21-jre
RUN useradd --create-home devpulse
WORKDIR /app
COPY --from=build /app/target/devpulse-backend-1.0.0.jar app.jar
USER devpulse
EXPOSE 8090
ENTRYPOINT ["java","-jar","app.jar"]
