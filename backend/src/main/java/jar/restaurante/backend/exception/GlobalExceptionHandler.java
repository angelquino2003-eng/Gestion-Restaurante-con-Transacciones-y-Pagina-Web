package jar.restaurante.backend.exception;

import jakarta.servlet.http.HttpServletRequest;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.jpa.JpaSystemException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // 1. Todas tus validaciones de negocio (ResponseStatusException en Caja, Pagos, Ventas, etc.)
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiErrorResponse> handleResponseStatus(
            ResponseStatusException ex, HttpServletRequest request) {

        int statusCode = ex.getStatusCode().value();
        HttpStatus resolved = HttpStatus.resolve(statusCode);
        String errorText = resolved != null ? resolved.getReasonPhrase() : "Error";
        String message = (ex.getReason() != null && !ex.getReason().isBlank()) ? ex.getReason() : errorText;

        ApiErrorResponse body = new ApiErrorResponse(statusCode, errorText, message, request.getRequestURI());
        return ResponseEntity.status(statusCode).body(body);
    }

    // 2. Errores de validación con @Valid (si los agregas en DTOs futuros)
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidation(
            MethodArgumentNotValidException ex, HttpServletRequest request) {

        Map<String, String> detalles = new LinkedHashMap<>();
        for (FieldError fieldError : ex.getBindingResult().getFieldErrors()) {
            detalles.put(fieldError.getField(), fieldError.getDefaultMessage());
        }

        ApiErrorResponse body = new ApiErrorResponse(
                HttpStatus.BAD_REQUEST.value(),
                HttpStatus.BAD_REQUEST.getReasonPhrase(),
                "Error de validación en los campos enviados",
                request.getRequestURI(),
                detalles);
        return ResponseEntity.badRequest().body(body);
    }

    // 3. JSON mal formado, cuerpo vacío o tipo de dato incorrecto en el Body (ej: monto = "abc")
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiErrorResponse> handleUnreadableBody(
            HttpMessageNotReadableException ex, HttpServletRequest request) {

        ApiErrorResponse body = new ApiErrorResponse(
                HttpStatus.BAD_REQUEST.value(),
                HttpStatus.BAD_REQUEST.getReasonPhrase(),
                "El cuerpo JSON es inválido, está vacío o contiene un tipo de dato incorrecto",
                request.getRequestURI());
        return ResponseEntity.badRequest().body(body);
    }

    // 4. Parámetro de ruta o query con tipo inválido (ej: GET /api/pagos/abc)
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiErrorResponse> handleTypeMismatch(
            MethodArgumentTypeMismatchException ex, HttpServletRequest request) {

        String mensaje = "El parámetro '" + ex.getName() + "' tiene un formato inválido";
        ApiErrorResponse body = new ApiErrorResponse(
                HttpStatus.BAD_REQUEST.value(),
                HttpStatus.BAD_REQUEST.getReasonPhrase(),
                mensaje,
                request.getRequestURI());
        return ResponseEntity.badRequest().body(body);
    }

    // 5. Falta un @RequestParam obligatorio
    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ApiErrorResponse> handleMissingParam(
            MissingServletRequestParameterException ex, HttpServletRequest request) {

        String mensaje = "Falta el parámetro obligatorio: " + ex.getParameterName();
        ApiErrorResponse body = new ApiErrorResponse(
                HttpStatus.BAD_REQUEST.value(),
                HttpStatus.BAD_REQUEST.getReasonPhrase(),
                mensaje,
                request.getRequestURI());
        return ResponseEntity.badRequest().body(body);
    }

    // 6. Método HTTP no permitido (ej: DELETE donde solo existe GET/POST)
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiErrorResponse> handleMethodNotSupported(
            HttpRequestMethodNotSupportedException ex, HttpServletRequest request) {

        ApiErrorResponse body = new ApiErrorResponse(
                HttpStatus.METHOD_NOT_ALLOWED.value(),
                HttpStatus.METHOD_NOT_ALLOWED.getReasonPhrase(),
                "Método HTTP no permitido para esta ruta: " + ex.getMethod(),
                request.getRequestURI());
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).body(body);
    }

    // 7. Restricciones de MySQL (UNIQUE, FK, CHECK) y SIGNAL SQLSTATE '45000' de triggers/SPs
    @ExceptionHandler({DataIntegrityViolationException.class, JpaSystemException.class})
    public ResponseEntity<ApiErrorResponse> handleDatabaseErrors(
            Exception ex, HttpServletRequest request) {

        SQLException sqlEx = buscarSqlException(ex);
        if (sqlEx != null) {
            // SIGNAL SQLSTATE '45000' lanzado por tus triggers o procedimientos
            if ("45000".equals(sqlEx.getSQLState())) {
                return buildResponse(HttpStatus.BAD_REQUEST, sqlEx.getMessage(), request);
            }
            // Error 1062: Duplicate entry (UNIQUE)
            if (sqlEx.getErrorCode() == 1062) {
                return buildResponse(HttpStatus.CONFLICT, "Ya existe un registro con esos datos únicos", request);
            }
            // Error 1451 / 1452: Foreign key violation
            if (sqlEx.getErrorCode() == 1451 || sqlEx.getErrorCode() == 1452) {
                return buildResponse(
                        HttpStatus.BAD_REQUEST,
                        "Referencia inválida o registro relacionado con otros datos",
                        request);
            }
            // Error 3819: Check constraint violated
            if (sqlEx.getErrorCode() == 3819) {
                return buildResponse(
                        HttpStatus.BAD_REQUEST,
                        "Los datos enviados no cumplen las reglas de validación de la base de datos",
                        request);
            }
        }

        log.warn("Error de integridad/BD en {}: {}", request.getRequestURI(), ex.getMessage());
        return buildResponse(
                HttpStatus.CONFLICT,
                "No se pudo completar la operación por una restricción de base de datos",
                request);
    }

    // 8. Permisos insuficientes a nivel de método (@PreAuthorize)
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiErrorResponse> handleAccessDenied(
            AccessDeniedException ex, HttpServletRequest request) {

        return buildResponse(HttpStatus.FORBIDDEN, "No tienes permisos para realizar esta acción", request);
    }

    // 9. Cualquier otro error inesperado (evita filtrar stack traces al cliente)
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleGeneric(
            Exception ex, HttpServletRequest request) {

        log.error("Error interno no controlado en {}", request.getRequestURI(), ex);
        return buildResponse(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Ocurrió un error interno en el servidor",
                request);
    }

    private ResponseEntity<ApiErrorResponse> buildResponse(
            HttpStatus status, String message, HttpServletRequest request) {

        ApiErrorResponse body = new ApiErrorResponse(
                status.value(), status.getReasonPhrase(), message, request.getRequestURI());
        return ResponseEntity.status(status).body(body);
    }

    private SQLException buscarSqlException(Throwable throwable) {
        Throwable actual = throwable;
        while (actual != null) {
            if (actual instanceof SQLException sqlEx) {
                return sqlEx;
            }
            actual = actual.getCause();
        }
        return null;
    }
}
