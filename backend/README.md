# Backend Java

## Requisitos

- JDK 21
- MySQL 8 con la base `restaurante_ventas_v2`

## Configuracion local

Desde PowerShell, copia el ejemplo de configuracion:

```powershell
Copy-Item application-local.example.properties application-local.properties
```

Edita `application-local.properties` con tu usuario y contrasena de MySQL. Cambia tambien `app.jwt.secret` por una cadena aleatoria de al menos 32 caracteres. El archivo local esta excluido de Git; no subas credenciales.

Si aun no existe la base de datos, ejecuta en orden los scripts descritos en [../database/README.md](../database/README.md).

## Ejecutar

En VS Code, selecciona **BackendApplication** en Run and Debug. La configuracion del workspace compila con Maven Wrapper y usa esta carpeta como directorio de trabajo.

En IntelliJ IDEA, abre `backend/pom.xml` como proyecto Maven, configura un JDK 21 y establece `backend` como Working directory de la configuracion de `jar.BackendApplication`.

Tambien puedes iniciarlo desde PowerShell, ubicado en esta carpeta:

```powershell
.\mvnw.cmd spring-boot:run
```

La API escucha en `http://localhost:8081` para evitar conflictos con servicios locales que ocupen el puerto 8080.
