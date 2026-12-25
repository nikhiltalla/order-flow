FROM maven:3.9-eclipse-temurin-21 AS compile
WORKDIR /project
COPY pom.xml .
COPY src src
RUN mvn -B -ntp -DskipTests package
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=compile /project/target/order-flow-*.jar app.jar
USER 10001:10001
EXPOSE 8282
ENTRYPOINT ["java","-jar","app.jar"]
