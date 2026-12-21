# Curso de Java

Curso interactivo de Java en español: lecciones con ejemplos de código, cuestionarios con la explicación de cada respuesta, ejercicios (predecir la salida, encontrar el bug, completar el método, comparar respuestas de una IA) y un examen final cronometrado.

## Módulos

1. Programación orientada a objetos
2. Java moderno: generics, records, Optional
3. Colecciones, lambdas y streams
4. Excepciones y manejo de recursos
5. Concurrencia
6. Aplicaciones enterprise con Spring Boot
7. Persistencia: JPA, Hibernate, transacciones y JDBC
8. Integración: HTTP, JSON, mensajería y build
9. Testing: JUnit 5, Mockito y tests de Spring
10. Evaluar y corregir código generado por IA
11. Explicar tu razonamiento en inglés

Más un examen final de 25 preguntas en 30 minutos.

## Cómo funciona

Es una página estática hecha con HTML, CSS y JavaScript, sin frameworks ni build. Abrí `index.html` en el navegador o servila con cualquier servidor estático. El progreso se guarda en el `localStorage` del navegador.

Cada módulo es un archivo `mNN-*.js` con sus lecciones, preguntas y ejercicios; `examen.js` tiene el examen final y `app.js` dibuja la interfaz.

## Código verificado

`tools/verify.mjs` comprueba el código del curso:

- ejecuta con Java 21 cada programa marcado como ejecutable y compara la salida con la que muestra el curso;
- copia los ejemplos de Spring, JPA, Jackson, Kafka, JUnit y Mockito a un proyecto Maven (`tools/pom.xml`, Spring Boot 3.4) para compilarlos y correr los tests.

```bash
mkdir -p /tmp/verify/spring/src/main/java /tmp/verify/spring/src/test/java
cp tools/pom.xml /tmp/verify/spring/
node tools/verify.mjs "$PWD" /tmp/verify
cd /tmp/verify/spring && mvn test
```
