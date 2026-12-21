// Módulo 6: Spring Boot (enterprise)
window.COURSE = window.COURSE || { modules: [] };
COURSE.modules.push({
  id: 'spring',
  title: 'Aplicaciones enterprise con Spring Boot',
  short: 'Spring Boot',
  intro: '"Enterprise applications" y "Java frameworks" en la práctica significa Spring Boot: inyección de dependencias, APIs REST, validación, manejo de errores y configuración. El código de este módulo y del siguiente arma una misma app de catálogo y pedidos.',
  lessons: [
    {
      id: 'di',
      title: 'IoC e inyección de dependencias',
      body: `
<p><b>Inversión de control:</b> no creás tus dependencias con {{new}}; el contenedor de Spring crea los objetos (<i>beans</i>) y te los pasa. Así el código depende de interfaces y se testea fácil.</p>
<ul>
<li>Estereotipos que detecta el <i>component scan</i>: {{@Component}}, {{@Service}}, {{@Repository}} (además traduce excepciones de persistencia), {{@Controller}} / {{@RestController}}.</li>
<li>{{@Configuration}} + {{@Bean}}: para registrar objetos de librerías que no podés anotar ({{Clock}}, {{ObjectMapper}}, clientes HTTP).</li>
<li><b>Inyección por constructor</b> (la recomendada): campos {{final}}, dependencias obligatorias y visibles, testeable sin Spring. Con un solo constructor no hace falta {{@Autowired}}. La inyección por campo ({{@Autowired private Foo foo;}}) es la que un revisor va a marcar.</li>
<li>Si hay dos beans del mismo tipo, inyectar por tipo falla con {{NoUniqueBeanDefinitionException}}. Se resuelve con {{@Primary}} (el de por defecto) o {{@Qualifier("nombre")}}.</li>
<li><b>Scopes:</b> {{singleton}} (por defecto, una instancia por contexto, así que tiene que ser sin estado o thread-safe), {{prototype}} (una nueva cada vez), y en web {{request}} y {{session}}.</li>
<li>{{@SpringBootApplication}} = {{@Configuration}} + {{@EnableAutoConfiguration}} + {{@ComponentScan}} del paquete donde está y sus subpaquetes.</li>
</ul>`,
      code: [
        {
          title: 'Dos implementaciones, @Primary y @Qualifier',
          chk: 'di',
          code: J`// File: NotificationSender.java
public interface NotificationSender {
    String send(String to, String message);
}

// File: EmailSender.java
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

@Component
@Primary // used when nobody asks for a specific one
public class EmailSender implements NotificationSender {
    @Override
    public String send(String to, String message) {
        return "EMAIL to " + to + ": " + message;
    }
}

// File: SmsSender.java
import org.springframework.stereotype.Component;

@Component("sms")
public class SmsSender implements NotificationSender {
    @Override
    public String send(String to, String message) {
        return "SMS to " + to + ": " + message;
    }
}

// File: AlertService.java
import java.time.Clock;
import java.time.LocalTime;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

@Service
public class AlertService {
    private final NotificationSender defaultSender;
    private final NotificationSender smsSender;
    private final Clock clock;

    // single constructor: no @Autowired needed
    public AlertService(NotificationSender defaultSender,
                        @Qualifier("sms") NotificationSender smsSender,
                        Clock clock) {
        this.defaultSender = defaultSender;
        this.smsSender = smsSender;
        this.clock = clock;
    }

    public String alert(String user, String message) {
        boolean night = LocalTime.now(clock).getHour() >= 22;
        return night ? smsSender.send(user, message) : defaultSender.send(user, message);
    }
}

// File: AppConfig.java
import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AppConfig {
    @Bean
    public Clock clock() {
        return Clock.systemDefaultZone(); // a test can register a fixed Clock instead
    }
}`
        }
      ],
      en: [
        ['I prefer constructor injection because it makes dependencies explicit and the class easy to unit test.', 'Prefiero inyección por constructor porque hace explícitas las dependencias y la clase es fácil de testear.'],
        ['Since there are two beans of the same type, I mark one as primary and use a qualifier for the other.', 'Como hay dos beans del mismo tipo, marco uno como primary y uso un qualifier para el otro.']
      ]
    },
    {
      id: 'rest',
      title: 'Controladores REST, validación y errores',
      body: `
<ul>
<li>{{@RestController}} = {{@Controller}} + {{@ResponseBody}}: lo que devuelve el método se serializa a JSON con Jackson.</li>
<li>Mapeos: {{@GetMapping}}, {{@PostMapping}}, {{@PutMapping}}, {{@PatchMapping}}, {{@DeleteMapping}}. Datos de entrada: {{@PathVariable}} (parte de la URL), {{@RequestParam}} (query string), {{@RequestBody}} (JSON del cuerpo), {{@RequestHeader}}.</li>
<li>{{ResponseEntity}} para controlar status y headers. Crear un recurso: <b>201 Created</b> con header {{Location}}.</li>
<li><b>Validación:</b> anotaciones de Bean Validation en el DTO ({{@NotBlank}}, {{@Email}}, {{@Positive}}, {{@Size}}) y {{@Valid}} en el parámetro. Si falla, Spring responde <b>400</b>.</li>
<li><b>DTOs, no entidades</b> en la API: evitás exponer campos internos, ciclos de serialización y {{LazyInitializationException}}.</li>
<li><b>Errores centralizados</b> con {{@RestControllerAdvice}} + {{@ExceptionHandler}}, devolviendo {{ProblemDetail}} (formato estándar RFC 9457).</li>
<li>Códigos que tenés que tener claros: 200 OK, 201 Created, 204 No Content, 400 Bad Request, 401 Unauthorized (no autenticado), 403 Forbidden (autenticado sin permiso), 404 Not Found, 409 Conflict, 500 Internal Server Error.</li>
<li>Idempotentes: GET, PUT, DELETE (repetirlos deja el mismo estado). POST no lo es.</li>
</ul>
<p>El repositorio {{ProductRepository}} y la entidad {{Product}} están en el módulo de JPA. Los tests de este controlador están en el módulo de testing.</p>`,
      code: [
        {
          title: 'API de productos: DTOs, servicio, controlador y manejo de errores',
          chk: 'catalog',
          code: J`// File: CreateProductRequest.java
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record CreateProductRequest(
        @NotBlank @Size(max = 100) String name,
        @PositiveOrZero long priceCents,
        @PositiveOrZero int stock) {
}

// File: ProductResponse.java
public record ProductResponse(Long id, String name, long priceCents, int stock) {
    public static ProductResponse from(Product product) {
        return new ProductResponse(product.getId(), product.getName(),
                product.getPriceCents(), product.getStock());
    }
}

// File: ProductNotFoundException.java
public class ProductNotFoundException extends RuntimeException {
    public ProductNotFoundException(Long id) {
        super("Product " + id + " not found");
    }
}

// File: DuplicateProductException.java
public class DuplicateProductException extends RuntimeException {
    public DuplicateProductException(String name) {
        super("Product already exists: " + name);
    }
}

// File: ProductService.java
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductService {
    private final ProductRepository repository;

    public ProductService(ProductRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public ProductResponse findById(Long id) {
        return repository.findById(id)
                .map(ProductResponse::from)
                .orElseThrow(() -> new ProductNotFoundException(id));
    }

    @Transactional
    public ProductResponse create(CreateProductRequest request) {
        if (repository.existsByNameIgnoreCase(request.name())) {
            throw new DuplicateProductException(request.name());
        }
        Product saved = repository.save(
                new Product(request.name(), request.priceCents(), request.stock()));
        return ProductResponse.from(saved);
    }
}

// File: ProductController.java
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/products")
public class ProductController {
    private final ProductService service;

    public ProductController(ProductService service) {
        this.service = service;
    }

    @GetMapping("/{id}")
    public ProductResponse get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    public ResponseEntity<ProductResponse> create(@Valid @RequestBody CreateProductRequest request) {
        ProductResponse created = service.create(request);
        return ResponseEntity.created(URI.create("/api/products/" + created.id())).body(created);
    }
}

// File: ApiExceptionHandler.java
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(ProductNotFoundException.class)
    public ProblemDetail handleNotFound(ProductNotFoundException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(DuplicateProductException.class)
    public ProblemDetail handleDuplicate(DuplicateProductException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }
}`
        }
      ],
      en: [
        ['The controller only maps HTTP to the service; the business rules live in the service layer.', 'El controlador solo traduce HTTP al servicio; las reglas de negocio viven en la capa de servicio.'],
        ['When a resource is created, I return 201 with a Location header pointing to it.', 'Cuando se crea un recurso, devuelvo 201 con un header Location que apunta a él.'],
        ['I return DTOs instead of entities so the API contract does not depend on the database model.', 'Devuelvo DTOs en vez de entidades para que el contrato de la API no dependa del modelo de base de datos.']
      ]
    },
    {
      id: 'config',
      title: 'Configuración, perfiles y autoconfiguración',
      body: `
<ul>
<li><b>Starters</b> ({{spring-boot-starter-web}}, {{-data-jpa}}, {{-validation}}, {{-test}}): traen dependencias compatibles entre sí. La <b>autoconfiguración</b> crea beans según lo que hay en el classpath (si está H2 y JPA, arma un DataSource) y retrocede si definís el tuyo ({{@ConditionalOnMissingBean}}).</li>
<li>Configuración en {{application.yml}} o {{application.properties}}, sobrescribible por variables de entorno ({{SPRING_DATASOURCE_URL}}) y argumentos.</li>
<li>Leer configuración tipada: {{@ConfigurationProperties(prefix = "...")}} sobre un record. Mejor que muchos {{@Value}} sueltos.</li>
<li><b>Perfiles:</b> {{application-dev.yml}}, {{application-prod.yml}} y {{spring.profiles.active}}. {{@Profile("dev")}} activa un bean solo en ese perfil.</li>
<li><b>Actuator</b> ({{/actuator/health}}, {{/metrics}}) para monitoreo. Nunca expongas todos los endpoints en producción sin seguridad.</li>
<li>Los secretos (contraseñas, API keys) van en variables de entorno o un gestor de secretos, nunca en el repositorio.</li>
</ul>`,
      code: [
        {
          title: 'application.yml',
          lang: 'yaml',
          code: J`spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the SPRING_DATASOURCE_PASSWORD environment variable
  jpa:
    open-in-view: false
    hibernate:
      ddl-auto: validate   # schema managed by Flyway/Liquibase, not by Hibernate

payments:
  base-url: https://payments.example.com
  timeout: 3s
  max-retries: 2`
        },
        {
          title: 'Propiedades tipadas con un record',
          chk: 'config',
          code: J`// File: PaymentsProperties.java
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.net.URI;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties(prefix = "payments")
public record PaymentsProperties(
        @NotNull URI baseUrl,
        @NotNull Duration timeout,   // "3s" is converted to a Duration
        @Min(0) int maxRetries) {
}

// File: PaymentsConfig.java
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(PaymentsProperties.class)
public class PaymentsConfig {
}`
        }
      ],
      en: [
        ['Spring Boot auto-configures beans based on the classpath, and backs off when I define my own.', 'Spring Boot autoconfigura beans según el classpath y se hace a un lado cuando defino los míos.'],
        ['Secrets should come from environment variables, never from the repository.', 'Los secretos tienen que venir de variables de entorno, nunca del repositorio.']
      ]
    }
  ],
  quiz: [
    {
      q: '¿Por qué se prefiere la inyección por constructor sobre {{@Autowired}} en campos?',
      o: ['Es más rápida en ejecución', 'Permite campos final, deja explícitas las dependencias y se puede testear sin Spring', 'Es la única que funciona con interfaces', 'Evita que el bean sea singleton'],
      a: 1,
      e: 'Con constructor, un test hace {{new ProductService(fakeRepo)}} sin levantar el contexto. Además el objeto nunca queda a medio construir.'
    },
    {
      q: '¿Cuál es el scope por defecto de un bean de Spring?',
      o: ['prototype', 'request', 'singleton', 'session'],
      a: 2,
      e: 'Singleton por contexto. Por eso un {{@Service}} no debería guardar estado mutable por usuario en sus campos.'
    },
    {
      q: 'Hay dos {{@Component}} que implementan {{PaymentGateway}} y un servicio pide {{PaymentGateway}} en su constructor. Sin más configuración:',
      o: ['Spring elige el primero alfabéticamente', 'Falla al arrancar con {{NoUniqueBeanDefinitionException}}', 'Inyecta una lista', 'Inyecta null'],
      a: 1,
      e: 'Se resuelve con {{@Primary}}, {{@Qualifier}}, o pidiendo {{List<PaymentGateway>}} si querés todas.'
    },
    {
      q: '{{@RestController}} equivale a:',
      o: ['{{@Component}} + {{@Bean}}', '{{@Controller}} + {{@ResponseBody}}', '{{@Service}} + {{@RequestMapping}}', '{{@Controller}} + {{@Valid}}'],
      a: 1,
      e: 'Cada método devuelve el cuerpo de la respuesta (serializado por Jackson) en vez del nombre de una vista.'
    },
    {
      q: 'Un {{POST /api/products}} crea el producto correctamente. ¿Qué respuesta es la más correcta?',
      o: ['200 OK sin cuerpo', '201 Created con header Location', '204 No Content', '202 Accepted'],
      a: 1,
      e: '201 indica que se creó un recurso y Location dice dónde está. 202 es para procesamiento asíncrono.'
    },
    {
      q: 'Un request con {{@Valid @RequestBody}} no cumple {{@NotBlank}}. Sin handler propio, Spring responde:',
      o: ['500', '400 Bad Request', '422 siempre', '200 con errores en el cuerpo'],
      a: 1,
      e: 'Se lanza {{MethodArgumentNotValidException}} y el manejo por defecto devuelve 400. Podés personalizar el cuerpo en el {{@RestControllerAdvice}}.'
    },
    {
      q: '¿Qué agrupa {{@SpringBootApplication}}?',
      o: ['{{@Configuration}}, {{@EnableAutoConfiguration}} y {{@ComponentScan}}', '{{@Component}} y {{@Bean}}', '{{@EnableWebMvc}} y {{@EnableJpaRepositories}} solamente', 'Solo {{@ComponentScan}}'],
      a: 0,
      e: 'Por el ComponentScan, la clase principal va en el paquete raíz: lo que esté fuera de ese paquete no se detecta.'
    },
    {
      q: '¿Cuál de estos métodos HTTP <b>no</b> es idempotente?',
      o: ['GET', 'PUT', 'DELETE', 'POST'],
      a: 3,
      e: 'Repetir un POST puede crear dos recursos. Para reintentos seguros se usa una <i>idempotency key</i> o se diseña con PUT.'
    }
  ],
  ex: [
    {
      t: 'bug',
      title: 'El servicio no arranca',
      prompt: 'Al iniciar la app aparece {{NoUniqueBeanDefinitionException: expected single matching bean but found 2: stripeGateway,mercadoPagoGateway}}. Corregilo para que por defecto se use Mercado Pago, y que un servicio pueda pedir Stripe explícitamente.',
      code: J`@Component
public class StripeGateway implements PaymentGateway { ... }

@Component
public class MercadoPagoGateway implements PaymentGateway { ... }

@Service
public class CheckoutService {
    @Autowired
    private PaymentGateway gateway;
}`,
      chk: 'gateway',
      solCode: J`// File: PaymentGateway.java
public interface PaymentGateway {
    String charge(long amountCents);
}

// File: StripeGateway.java
import org.springframework.stereotype.Component;

@Component("stripe")
public class StripeGateway implements PaymentGateway {
    @Override
    public String charge(long amountCents) { return "stripe:" + amountCents; }
}

// File: MercadoPagoGateway.java
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

@Component
@Primary
public class MercadoPagoGateway implements PaymentGateway {
    @Override
    public String charge(long amountCents) { return "mercadopago:" + amountCents; }
}

// File: CheckoutService.java
import org.springframework.stereotype.Service;

@Service
public class CheckoutService {
    private final PaymentGateway gateway; // constructor injection, final field

    public CheckoutService(PaymentGateway gateway) { // gets the @Primary one
        this.gateway = gateway;
    }

    public String pay(long amountCents) { return gateway.charge(amountCents); }
}

// File: InternationalCheckoutService.java
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

@Service
public class InternationalCheckoutService {
    private final PaymentGateway gateway;

    public InternationalCheckoutService(@Qualifier("stripe") PaymentGateway gateway) {
        this.gateway = gateway;
    }

    public String pay(long amountCents) { return gateway.charge(amountCents); }
}`,
      sol: '{{@Primary}} define el bean por defecto y {{@Qualifier}} elige otro explícitamente. De paso cambiamos la inyección por campo a inyección por constructor con campo {{final}}: es lo que cualquier revisor marcaría.'
    },
    {
      t: 'complete',
      title: 'Endpoint de búsqueda con 404',
      prompt: 'Agregá a un controlador {{GET /api/customers/{id}}} que devuelva 200 con el cliente o 404 si no existe, <b>sin</b> lanzar excepción. El servicio tiene {{Optional<CustomerDto> findById(Long id)}}.',
      code: J`@GetMapping("/{id}")
public ResponseEntity<CustomerDto> get(@PathVariable Long id) {
    // TODO
}`,
      chk: 'customers',
      solCode: J`// File: CustomerDto.java
public record CustomerDto(Long id, String name, String email) {}

// File: CustomerQueryService.java
import java.util.Optional;

public interface CustomerQueryService {
    Optional<CustomerDto> findById(Long id);
}

// File: CustomerController.java
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {
    private final CustomerQueryService service;

    public CustomerController(CustomerQueryService service) {
        this.service = service;
    }

    @GetMapping("/{id}")
    public ResponseEntity<CustomerDto> get(@PathVariable Long id) {
        return ResponseEntity.of(service.findById(id)); // 200 with body, or 404
    }
}`,
      sol: '{{ResponseEntity.of(optional)}} devuelve 200 con el cuerpo si hay valor y 404 si está vacío. Equivale a {{service.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build())}}.'
    },
    {
      t: 'english',
      title: 'Contá el viaje de un request',
      prompt: 'Explicá en inglés, en menos de un minuto, qué pasa desde que llega {{POST /api/products}} hasta que el cliente recibe la respuesta.',
      sol: '<p class="en">"The request first hits the embedded Tomcat server, and Spring\'s <b>DispatcherServlet</b> routes it to the controller method mapped to POST /api/products. Jackson deserializes the JSON body into the request DTO, and because of <b>@Valid</b>, Bean Validation checks it; if it fails, the client gets a 400. The controller calls the service, which runs inside a <b>transaction</b>, applies the business rules, and saves the entity through the repository. The service maps the entity to a response DTO, and the controller returns <b>201 Created</b> with a Location header. If an exception is thrown, the controller advice turns it into a ProblemDetail with the right status code."</p>'
    }
  ]
});
