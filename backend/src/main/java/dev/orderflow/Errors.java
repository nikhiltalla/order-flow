package dev.orderflow;

import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

class Problem extends RuntimeException {

  final int status;

  Problem(int status, String message) {
    super(message);
    this.status = status;
  }
}

@RestControllerAdvice
class Errors {

  @ExceptionHandler(Problem.class)
  ResponseEntity<?> domain(Problem e) {
    return ResponseEntity.status(e.status).body(
      Map.of("message", e.getMessage())
    );
  }

  @ExceptionHandler({
    MethodArgumentNotValidException.class,
    HttpMessageNotReadableException.class,
    org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class,
  })
  ResponseEntity<?> invalid(Exception e) {
    return ResponseEntity.badRequest().body(
      Map.of("message", "Check the required fields, quantities and prices.")
    );
  }

  @ExceptionHandler({
    DataIntegrityViolationException.class,
    org.springframework.dao.OptimisticLockingFailureException.class,
  })
  ResponseEntity<?> conflict() {
    return ResponseEntity.status(409).body(
      Map.of(
        "message",
        "This record already exists or conflicts with an earlier request."
      )
    );
  }
}
