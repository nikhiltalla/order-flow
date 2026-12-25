package dev.orderflow;

import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.*;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.context.annotation.Bean;

@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class OrderFlow {

  public static void main(String[] args) {
    SpringApplication.run(OrderFlow.class, args);
  }

  @Bean
  ApplicationRunner catalog(Fixtures fixtures) {
    return args -> fixtures.initial();
  }
}
