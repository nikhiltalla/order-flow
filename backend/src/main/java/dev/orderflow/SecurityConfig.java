package dev.orderflow;

import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;

@Configuration
class SecurityConfig {

  @Bean
  PasswordEncoder encoder() {
    return new BCryptPasswordEncoder(11);
  }

  @Bean
  HttpSessionSecurityContextRepository sessions() {
    return new HttpSessionSecurityContextRepository();
  }

  @Bean
  SecurityFilterChain security(
    HttpSecurity http,
    HttpSessionSecurityContextRepository sessions
  ) throws Exception {
    return http
      .securityContext(c -> c.securityContextRepository(sessions))
      .authorizeHttpRequests(a ->
        a
          .requestMatchers(
            "/",
            "/index.html",
            "/assets/**",
            "/images/**",
            "/api/session",
            "/api/login",
            "/api/register",
            "/api/demo",
            "/api/shop",
            "/error"
          )
          .permitAll()
          .requestMatchers("/api/admin/**")
          .hasRole("ADMIN")
          .requestMatchers("/api/ops/**")
          .hasAnyRole("ADMIN", "STAFF")
          .requestMatchers("/api/checkout")
          .hasRole("CUSTOMER")
          .anyRequest()
          .authenticated()
      )
      .exceptionHandling(e ->
        e.authenticationEntryPoint((req, res, ex) -> res.setStatus(401))
      )
      .logout(l ->
        l
          .logoutUrl("/api/logout")
          .logoutSuccessHandler((req, res, a) -> res.setStatus(204))
      )
      .requestCache(c -> c.disable())
      .build();
  }
}
