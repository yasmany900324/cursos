// Módulo 8: Integración de plataforma
window.COURSE = window.COURSE || { modules: [] };
COURSE.modules.push({
  id: 'integracion',
  title: 'Integración: HTTP, JSON, mensajería y build',
  short: 'Integración',
  intro: '"Platform integration" y "various Java frameworks and APIs": consumir APIs REST con timeouts y manejo de errores, mapear JSON con Jackson, integrar con colas o Kafka, y manejar Maven o Gradle.',
  lessons: [
    {
      id: 'http',
      title: 'Clientes HTTP: HttpClient y RestClient',
      body: `
<ul>
<li>{{java.net.http.HttpClient}} (Java 11+): sin dependencias, síncrono ({{send}}) o asíncrono ({{sendAsync}} → CompletableFuture). Creá <b>uno</b> y reutilizalo: maneja un pool de conexiones.</li>
<li>En Spring: {{RestClient}} (Spring 6.1, API fluida y síncrona, reemplaza a {{RestTemplate}}) o {{WebClient}} (reactivo). Se construyen desde el {{RestClient.Builder}} que configura Spring Boot.</li>
<li><b>Siempre timeouts</b>: de conexión y de lectura. Sin timeout, un servicio lento deja tus hilos colgados para siempre.</li>
<li><b>Revisá el status code.</b> HttpClient no lanza excepción con un 404 o un 500: te devuelve la respuesta. RestClient con {{retrieve()}} sí lanza ({{HttpClientErrorException}}, {{HttpServerErrorException}}) salvo que uses {{onStatus}}.</li>
<li><b>Reintentos</b> solo para errores transitorios (timeouts, 502, 503) y operaciones idempotentes, con <i>backoff</i> exponencial. Para resiliencia más completa: Resilience4j (retry, circuit breaker).</li>
<li>Credenciales de APIs en configuración o variables de entorno, nunca en el código.</li>
</ul>`,
      code: [
        {
          title: 'HttpClient con timeouts y manejo de status (corre sin internet)',
          run: true,
          code: J`import com.sun.net.httpserver.HttpServer;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

public class Main {
    public static void main(String[] args) throws Exception {
        // A tiny local server, only so the example runs without internet
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/api/rates", exchange -> {
            boolean known = "from=USD&to=UYU".equals(exchange.getRequestURI().getQuery());
            String json = known ? "{\"from\":\"USD\",\"to\":\"UYU\",\"rate\":40.5}" : "{\"error\":\"unknown pair\"}";
            byte[] body = json.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(known ? 200 : 404, body.length);
            try (OutputStream out = exchange.getResponseBody()) { out.write(body); }
        });
        server.start();
        String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();

        // Create once and reuse
        HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(2))
                .build();

        for (String pair : new String[] {"from=USD&to=UYU", "from=USD&to=XXX"}) {
            HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + "/api/rates?" + pair))
                    .timeout(Duration.ofSeconds(3)) // read timeout for this request
                    .header("Accept", "application/json")
                    .GET()
                    .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                System.out.println("OK " + response.body());
            } else { // HttpClient does not throw on 4xx/5xx
                System.out.println("HTTP " + response.statusCode() + " " + response.body());
            }
        }
        server.stop(0);
    }
}`,
          out: `OK {"from":"USD","to":"UYU","rate":40.5}
HTTP 404 {"error":"unknown pair"}`
        },
        {
          title: 'RestClient en Spring',
          chk: 'restclient',
          code: J`// File: ExchangeRate.java
import java.math.BigDecimal;

public record ExchangeRate(String from, String to, BigDecimal rate) {}

// File: ExchangeRateClient.java
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class ExchangeRateClient {
    private final RestClient restClient;

    public ExchangeRateClient(RestClient.Builder builder) {
        this.restClient = builder.baseUrl("https://rates.example.com").build();
    }

    public ExchangeRate getRate(String from, String to) {
        return restClient.get()
                .uri("/api/rates?from={from}&to={to}", from, to) // values are encoded for you
                .retrieve()
                .onStatus(HttpStatusCode::is4xxClientError, (request, response) -> {
                    throw new IllegalArgumentException("Unknown currency pair " + from + "/" + to);
                })
                .body(ExchangeRate.class); // Jackson maps JSON to the record
    }
}`
        }
      ],
      en: [
        ['I always set connection and read timeouts so a slow dependency cannot block our threads.', 'Siempre configuro timeouts de conexión y lectura para que una dependencia lenta no bloquee nuestros hilos.'],
        ['I only retry idempotent requests, with exponential backoff.', 'Solo reintento requests idempotentes, con backoff exponencial.']
      ]
    },
    {
      id: 'jackson',
      title: 'JSON con Jackson',
      body: `
<ul>
<li>{{ObjectMapper}}: {{readValue(json, Tipo.class)}} y {{writeValueAsString(objeto)}}. Es thread-safe una vez configurado: creá uno y reutilizalo (en Spring, inyectá el que ya existe).</li>
<li>Records funcionan directo. Para listas genéricas: {{mapper.readValue(json, new TypeReference<List<Item>>() {})}}.</li>
<li>Anotaciones: {{@JsonProperty("invoice_id")}} (nombre distinto), {{@JsonIgnore}}, {{@JsonIgnoreProperties(ignoreUnknown = true)}}, {{@JsonInclude(NON_NULL)}}, {{@JsonFormat}}.</li>
<li>Un {{ObjectMapper}} nuevo <b>falla</b> con propiedades desconocidas ({{UnrecognizedPropertyException}}). El de Spring Boot viene configurado para ignorarlas.</li>
<li>Fechas de {{java.time}}: módulo {{JavaTimeModule}} y desactivar {{WRITE_DATES_AS_TIMESTAMPS}} para obtener {{"2026-12-21"}}. Spring Boot ya lo registra.</li>
<li>Dinero: {{BigDecimal}}, nunca {{double}}.</li>
</ul>
<p>El ejemplo es un test de JUnit: así se prueba el mapeo de un contrato JSON.</p>`,
      code: [
        {
          title: 'Mapear un contrato JSON (test con JUnit 5 y AssertJ)',
          chk: 'json',
          test: true,
          code: J`// File: JsonMappingTest.java
import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.exc.UnrecognizedPropertyException;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class JsonMappingTest {

    record Item(String sku, int quantity) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Invoice(@JsonProperty("invoice_id") String id, LocalDate issuedOn, List<Item> items) {}

    private final ObjectMapper mapper = new ObjectMapper()
            .registerModule(new JavaTimeModule())
            .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);

    @Test
    void readsJsonIntoRecords() throws JsonProcessingException {
        String json = """
                {"invoice_id": "F-001", "issuedOn": "2026-12-21",
                 "items": [{"sku": "A1", "quantity": 2}, {"sku": "B7", "quantity": 3}],
                 "extraField": "ignored"}
                """;
        Invoice invoice = mapper.readValue(json, Invoice.class);

        assertThat(invoice.id()).isEqualTo("F-001");
        assertThat(invoice.issuedOn()).isEqualTo(LocalDate.of(2026, 12, 21));
        assertThat(invoice.items()).extracting(Item::quantity).containsExactly(2, 3);
    }

    @Test
    void readsGenericList() throws JsonProcessingException {
        List<Item> items = mapper.readValue("[{\"sku\":\"A1\",\"quantity\":2}]", new TypeReference<List<Item>>() {});
        assertThat(items).containsExactly(new Item("A1", 2));
    }

    @Test
    void writesJsonAndDates() throws JsonProcessingException {
        assertThat(mapper.writeValueAsString(new Item("A1", 2))).isEqualTo("{\"sku\":\"A1\",\"quantity\":2}");
        assertThat(mapper.writeValueAsString(LocalDate.of(2026, 12, 21))).isEqualTo("\"2026-12-21\"");
    }

    @Test
    void plainObjectMapperFailsOnUnknownProperties() {
        assertThrows(UnrecognizedPropertyException.class,
                () -> new ObjectMapper().readValue("{\"sku\":\"A1\",\"quantity\":2,\"color\":\"red\"}", Item.class));
    }
}`
        }
      ],
      en: [
        ['The ObjectMapper is thread-safe after configuration, so I reuse a single instance.', 'El ObjectMapper es thread-safe una vez configurado, así que reutilizo una sola instancia.'],
        ['I added ignoreUnknown so new fields from the provider do not break our client.', 'Agregué ignoreUnknown para que los campos nuevos del proveedor no rompan nuestro cliente.']
      ]
    },
    {
      id: 'mensajeria',
      title: 'Mensajería: colas, tópicos y Kafka',
      body: `
<p>La integración <b>síncrona</b> (HTTP) acopla en el tiempo: si el otro servicio está caído, fallás. La <b>asíncrona</b> (mensajes) desacopla: publicás un evento y los consumidores lo procesan cuando pueden.</p>
<ul>
<li><b>Cola</b> (punto a punto, JMS, RabbitMQ): cada mensaje lo procesa un solo consumidor. <b>Tópico</b> (pub/sub): cada suscriptor recibe una copia.</li>
<li><b>Kafka</b>: un tópico se divide en <i>particiones</i>; el orden se garantiza dentro de una partición, por eso se usa una <b>clave</b> (por ejemplo el id del pedido) para que los eventos de un mismo pedido vayan juntos. Los consumidores de un mismo <i>group</i> se reparten las particiones.</li>
<li>Entrega típica: <b>at-least-once</b>, o sea que un mensaje puede llegar dos veces. Por eso los consumidores tienen que ser <b>idempotentes</b> (guardar el id del evento procesado y descartar repetidos).</li>
<li>Mensajes que fallan siempre van a una <b>dead letter queue</b> en vez de bloquear la cola.</li>
<li>Para no perder eventos cuando guardás en la base y publicás a la vez: patrón <i>transactional outbox</i>.</li>
</ul>`,
      code: [
        {
          title: 'Productor y consumidor idempotente con Spring Kafka',
          chk: 'kafka',
          code: J`// File: OrderPlacedEvent.java
public record OrderPlacedEvent(String eventId, String orderId, long totalCents) {}

// File: ProcessedEventStore.java
public interface ProcessedEventStore {
    /** Returns false if the event was already processed. */
    boolean markProcessed(String eventId);
}

// File: OrderEventPublisher.java
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Service
public class OrderEventPublisher {
    private final KafkaTemplate<String, OrderPlacedEvent> kafkaTemplate;

    public OrderEventPublisher(KafkaTemplate<String, OrderPlacedEvent> kafkaTemplate) {
        this.kafkaTemplate = kafkaTemplate;
    }

    public void publish(OrderPlacedEvent event) {
        // the key keeps all events of the same order in the same partition (ordering)
        kafkaTemplate.send("orders.placed", event.orderId(), event);
    }
}

// File: BillingListener.java
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class BillingListener {
    private final ProcessedEventStore processedEvents;

    public BillingListener(ProcessedEventStore processedEvents) {
        this.processedEvents = processedEvents;
    }

    @KafkaListener(topics = "orders.placed", groupId = "billing")
    public void onOrderPlaced(OrderPlacedEvent event) {
        if (!processedEvents.markProcessed(event.eventId())) {
            return; // duplicate delivery (at-least-once): ignore safely
        }
        // create the invoice...
    }
}`
        }
      ],
      en: [
        ['Since delivery is at least once, the consumer must be idempotent.', 'Como la entrega es al menos una vez, el consumidor tiene que ser idempotente.'],
        ['I use the order id as the message key so events for the same order stay in order.', 'Uso el id del pedido como clave del mensaje para que los eventos del mismo pedido mantengan el orden.']
      ]
    },
    {
      id: 'build',
      title: 'Maven y Gradle',
      body: `
<ul>
<li><b>Ciclo de vida de Maven</b>: validate → compile → test → package → verify → install (al repositorio local {{~/.m2}}) → deploy (al remoto). Ejecutar una fase corre todas las anteriores.</li>
<li><b>Scopes</b>: {{compile}} (por defecto), {{provided}} (lo da el servidor, por ejemplo la API de Servlet), {{runtime}} (solo al ejecutar, por ejemplo el driver JDBC), {{test}}.</li>
<li>En Gradle: {{implementation}}, {{compileOnly}}, {{runtimeOnly}}, {{testImplementation}}. {{api}} (plugin java-library) expone la dependencia a quien use tu librería.</li>
<li>Versiones administradas por un BOM ({{spring-boot-starter-parent}} o {{dependencyManagement}}): por eso los starters no llevan versión.</li>
<li>Conflictos de versiones transitivas: {{mvn dependency:tree}} o {{gradle dependencies}}, y {{exclusions}} cuando hace falta.</li>
<li>Comandos que conviene saber de memoria: {{mvn clean verify}}, {{mvn spring-boot:run}}, {{./gradlew build}}, {{./gradlew test --tests "*ProductServiceTest"}}. Usá siempre el <i>wrapper</i> ({{mvnw}}, {{gradlew}}) para fijar la versión.</li>
</ul>`,
      code: [
        {
          title: 'pom.xml mínimo de Spring Boot',
          lang: 'xml',
          code: J`<project>
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.4.1</version>
  </parent>
  <groupId>com.shop</groupId>
  <artifactId>catalog</artifactId>
  <version>1.0.0</version>
  <properties>
    <java.version>21</java.version>
  </properties>
  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
      <groupId>org.postgresql</groupId>
      <artifactId>postgresql</artifactId>
      <scope>runtime</scope>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-test</artifactId>
      <scope>test</scope>
    </dependency>
  </dependencies>
</project>`
        },
        {
          title: 'El mismo proyecto en Gradle (build.gradle.kts)',
          lang: 'kotlin',
          code: J`plugins {
    java
    id("org.springframework.boot") version "3.4.1"
    id("io.spring.dependency-management") version "1.1.7"
}

java {
    toolchain { languageVersion = JavaLanguageVersion.of(21) }
}

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-web")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    runtimeOnly("org.postgresql:postgresql")
    testImplementation("org.springframework.boot:spring-boot-starter-test")
}

tasks.test { useJUnitPlatform() }`
        }
      ],
      en: [
        ['The JDBC driver has runtime scope because the code only depends on the JDBC API.', 'El driver JDBC tiene scope runtime porque el código solo depende de la API de JDBC.'],
        ['I would run dependency tree to find which library pulls in the conflicting version.', 'Correría dependency tree para ver qué librería trae la versión en conflicto.']
      ]
    }
  ],
  quiz: [
    {
      q: 'Con {{java.net.http.HttpClient}}, el servidor responde 500. ¿Qué pasa en {{client.send(...)}}?',
      o: ['Lanza {{IOException}}', 'Lanza {{HttpServerErrorException}}', 'Devuelve la respuesta con {{statusCode() == 500}}; tenés que revisarlo vos', 'Reintenta automáticamente'],
      a: 2,
      e: 'HttpClient solo lanza por errores de transporte (timeout, conexión). Los códigos HTTP de error los tenés que manejar. RestClient con retrieve() sí lanza por defecto.'
    },
    {
      q: '¿Cuál es el riesgo de no configurar timeouts en un cliente HTTP?',
      o: ['Ninguno, el default es 30s', 'Un servicio lento puede dejar hilos bloqueados indefinidamente y agotar el pool', 'Se cachean respuestas viejas', 'Se pierden headers'],
      a: 1,
      e: 'El default de HttpClient es sin timeout de lectura. En un servidor, eso termina en que todas las peticiones quedan esperando a la dependencia caída.'
    },
    {
      q: '{{new ObjectMapper().readValue(json, Item.class)}} con un JSON que tiene un campo que {{Item}} no tiene:',
      o: ['Ignora el campo', 'Lanza {{UnrecognizedPropertyException}}', 'Lo guarda en un mapa', 'Devuelve null'],
      a: 1,
      e: 'FAIL_ON_UNKNOWN_PROPERTIES está activado por defecto en un ObjectMapper nuevo. El de Spring Boot lo desactiva.'
    },
    {
      q: 'Para deserializar {{List<Item>}} con Jackson hace falta:',
      o: ['{{readValue(json, List.class)}}', '{{readValue(json, new TypeReference<List<Item>>() {})}}', 'Un for sobre el JSON', 'No se puede'],
      a: 1,
      e: 'Por type erasure, {{List.class}} no lleva el tipo del elemento y obtendrías una lista de LinkedHashMap. TypeReference captura el tipo genérico completo.'
    },
    {
      q: 'Kafka entrega con at-least-once. ¿Qué tiene que garantizar el consumidor?',
      o: ['Nada', 'Ser idempotente: procesar dos veces el mismo mensaje no debe duplicar efectos', 'Ser síncrono', 'Usar una sola partición'],
      a: 1,
      e: 'Típicamente se guarda el id del evento procesado (en la misma transacción que el efecto) y se descartan los repetidos.'
    },
    {
      q: '¿Cómo se garantiza el orden de los eventos de un mismo pedido en Kafka?',
      o: ['Kafka ordena todo el tópico', 'Usando el id del pedido como clave del mensaje, así van a la misma partición', 'Con un timestamp en el mensaje', 'No se puede'],
      a: 1,
      e: 'El orden solo se garantiza dentro de una partición, y la clave determina la partición.'
    },
    {
      q: 'El driver de PostgreSQL en Maven debería tener scope:',
      o: ['compile', 'provided', 'runtime', 'test'],
      a: 2,
      e: 'El código compila contra la API JDBC ({{java.sql}}); el driver solo hace falta al ejecutar. En Gradle: {{runtimeOnly}}.'
    },
    {
      q: '¿Qué hace {{mvn verify}}?',
      o: ['Solo compila', 'Corre las fases hasta verify: compile, test, package e integration checks', 'Publica en el repositorio remoto', 'Verifica la firma de las dependencias'],
      a: 1,
      e: 'Cada fase incluye las anteriores. {{install}} además copia el artefacto a ~/.m2 y {{deploy}} lo publica.'
    }
  ],
  ex: [
    {
      t: 'bug',
      title: 'Cliente HTTP frágil',
      prompt: 'Este cliente se usa en un servidor con muchas peticiones. Encontrá al menos tres problemas y reescribilo.',
      code: J`public String fetchUser(String id) throws Exception {
    HttpClient client = HttpClient.newHttpClient();
    HttpRequest request = HttpRequest.newBuilder(
            URI.create("https://users.example.com/api/users/" + id)).build();
    return client.send(request, HttpResponse.BodyHandlers.ofString()).body();
}`,
      chk: 'httpfix',
      solCode: J`// File: UserApiClient.java
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Optional;

public class UserApiClient {
    private final HttpClient client; // created once, reused
    private final URI baseUri;

    public UserApiClient(URI baseUri) {
        this.baseUri = baseUri;
        this.client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(2))
                .build();
    }

    public Optional<String> fetchUser(String id) throws IOException, InterruptedException {
        String safeId = URLEncoder.encode(id, StandardCharsets.UTF_8);
        HttpRequest request = HttpRequest.newBuilder(baseUri.resolve("/api/users/" + safeId))
                .timeout(Duration.ofSeconds(3))
                .header("Accept", "application/json")
                .GET()
                .build();
        HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
        return switch (response.statusCode()) {
            case 200 -> Optional.of(response.body());
            case 404 -> Optional.empty();
            default -> throw new IOException("Users API returned " + response.statusCode());
        };
    }
}`,
      sol: 'Problemas: 1) crea un {{HttpClient}} por llamada (pierde el pool de conexiones); 2) no hay timeouts; 3) no revisa el status code: un 404 o 500 se devuelve como si fuera el usuario; 4) el id va sin codificar en la URL; 5) {{throws Exception}} es demasiado genérico; 6) URL fija en el código. La versión corregida resuelve todos.'
    },
    {
      t: 'complete',
      title: 'Total de un JSON de pedidos',
      prompt: 'Recibís {{[{"id":"A","totalCents":1500},{"id":"B","totalCents":250}]}}. Con Jackson, escribí {{long sumTotals(String json)}} que devuelva 1750. Escribilo como test de JUnit.',
      code: J`long sumTotals(String json) throws JsonProcessingException {
    // TODO
}`,
      chk: 'jsonex',
      test: true,
      solCode: J`// File: OrderTotalsTest.java
import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import org.junit.jupiter.api.Test;

class OrderTotalsTest {
    record OrderDto(String id, long totalCents) {}

    private static final ObjectMapper MAPPER = new ObjectMapper();

    static long sumTotals(String json) throws JsonProcessingException {
        List<OrderDto> orders = MAPPER.readValue(json, new TypeReference<List<OrderDto>>() {});
        return orders.stream().mapToLong(OrderDto::totalCents).sum();
    }

    @Test
    void sumsAllOrders() throws JsonProcessingException {
        String json = """
                [{"id":"A","totalCents":1500},{"id":"B","totalCents":250}]
                """;
        assertThat(sumTotals(json)).isEqualTo(1750L);
    }

    @Test
    void emptyArrayGivesZero() throws JsonProcessingException {
        assertThat(sumTotals("[]")).isZero();
    }
}`,
      sol: 'Un record como DTO, {{TypeReference}} para la lista genérica y un {{mapToLong(...).sum()}}. El segundo test cubre el caso borde de la lista vacía.'
    },
    {
      t: 'english',
      title: 'Síncrono o asíncrono',
      prompt: 'Explicá en inglés cuándo integrarías dos servicios por HTTP y cuándo con eventos (Kafka o una cola).',
      sol: '<p class="en">"I use a synchronous HTTP call when the caller needs the answer right away to continue, for example to validate a payment before confirming an order. The downside is temporal coupling: if the other service is slow or down, my request fails, so I need timeouts, retries and maybe a circuit breaker. I use events when the other side can react later, like sending an email or updating analytics after an order is placed. It decouples the services and absorbs traffic spikes, but delivery is usually at least once, so consumers have to be idempotent, and the system becomes eventually consistent."</p>'
    }
  ]
});
