// Módulo 7: Persistencia con JPA/Hibernate, transacciones y JDBC
window.COURSE = window.COURSE || { modules: [] };
COURSE.modules.push({
  id: 'jpa',
  title: 'Persistencia: JPA, Hibernate, transacciones y JDBC',
  short: 'JPA y transacciones',
  intro: 'El tema enterprise con más preguntas trampa: relaciones y fetch, el problema N+1, cómo funciona @Transactional (y cuándo no funciona) y JDBC seguro con PreparedStatement.',
  lessons: [
    {
      id: 'entidades',
      title: 'Entidades, relaciones y persistence context',
      body: `
<ul>
<li>{{@Entity}} + {{@Id}}. JPA necesita un constructor sin argumentos (puede ser {{protected}}). {{@GeneratedValue(strategy = IDENTITY)}} usa la columna autoincremental de la base.</li>
<li><b>Relaciones:</b> el lado <b>dueño</b> es el que tiene la clave foránea ({{@ManyToOne}} con {{@JoinColumn}}). El otro lado ({{@OneToMany(mappedBy = "...")}}) es inverso: cambiarlo solo no se guarda.</li>
<li><b>Fetch por defecto:</b> {{@OneToMany}} y {{@ManyToMany}} son LAZY; {{@ManyToOne}} y {{@OneToOne}} son EAGER. Buena práctica: poner LAZY en todos y traer lo necesario con JOIN FETCH.</li>
<li><b>Persistence context:</b> dentro de una transacción, las entidades cargadas están <i>managed</i>. Si cambiás un campo, Hibernate detecta el cambio (<i>dirty checking</i>) y hace el UPDATE al hacer commit, sin llamar a {{save()}}.</li>
<li>Estados: <i>transient</i> (new, sin guardar), <i>managed</i>, <i>detached</i> (fuera del contexto) y <i>removed</i>.</li>
<li>{{@Version}} activa <b>optimistic locking</b>: si dos transacciones modifican la misma fila, la segunda falla con {{OptimisticLockException}} en vez de pisar datos.</li>
<li>Cuidado con {{equals/hashCode}} en entidades: no uses todos los campos ni las relaciones lazy. Y evitá {{@Data}} de Lombok en entidades.</li>
</ul>`,
      code: [
        {
          title: 'Entidades del catálogo y los pedidos',
          chk: 'catalog',
          code: J`// File: Product.java
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Version;

@Entity
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    private long priceCents;
    private int stock;

    @Version
    private Long version; // optimistic locking

    protected Product() {
        // required by JPA
    }

    public Product(String name, long priceCents, int stock) {
        this.name = name;
        this.priceCents = priceCents;
        this.stock = stock;
    }

    public void decreaseStock(int quantity) {
        if (quantity <= 0) throw new IllegalArgumentException("quantity must be positive");
        if (quantity > stock) throw new IllegalStateException("Not enough stock for " + name);
        stock -= quantity;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public long getPriceCents() { return priceCents; }
    public int getStock() { return stock; }
}

// File: Customer.java
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import java.util.ArrayList;
import java.util.List;

@Entity
public class Customer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @OneToMany(mappedBy = "customer") // inverse side, LAZY by default
    private List<PurchaseOrder> orders = new ArrayList<>();

    protected Customer() {}

    public Customer(String name) { this.name = name; }

    public Long getId() { return id; }
    public String getName() { return name; }
    public List<PurchaseOrder> getOrders() { return orders; }
}

// File: PurchaseOrder.java
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "purchase_orders") // "order" is a reserved word in SQL
public class PurchaseOrder {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false) // owning side: holds the FK
    @JoinColumn(name = "customer_id")
    private Customer customer;

    private long totalCents;

    protected PurchaseOrder() {}

    public PurchaseOrder(Customer customer, long totalCents) {
        this.customer = customer;
        this.totalCents = totalCents;
    }

    public Long getId() { return id; }
    public Customer getCustomer() { return customer; }
    public long getTotalCents() { return totalCents; }
}`
        }
      ],
      en: [
        ['The many-to-one side owns the relationship because it holds the foreign key.', 'El lado many-to-one es el dueño de la relación porque tiene la clave foránea.'],
        ['Inside a transaction the entity is managed, so Hibernate flushes the change on commit without an explicit save.', 'Dentro de una transacción la entidad está managed, así que Hibernate guarda el cambio al hacer commit sin un save explícito.']
      ]
    },
    {
      id: 'repos',
      title: 'Spring Data JPA y el problema N+1',
      body: `
<p>Con {{interface ProductRepository extends JpaRepository<Product, Long>}} tenés CRUD, paginación y ordenamiento sin escribir implementación.</p>
<ul>
<li><b>Derived queries:</b> el nombre del método se traduce a consulta: {{findByEmail}}, {{findByStockLessThan}}, {{existsByNameIgnoreCase}}, {{findTop5ByOrderByCreatedAtDesc}}.</li>
<li>{{@Query}} con JPQL (sobre entidades y campos, no tablas y columnas) o {{nativeQuery = true}} para SQL.</li>
<li>Paginación: {{Page<Product> findAll(Pageable pageable)}} con {{PageRequest.of(0, 20, Sort.by("name"))}}.</li>
</ul>
<p><b>N+1:</b> traés 50 pedidos con una consulta y después, en un loop, llamás {{order.getCustomer().getName()}}. Como customer es LAZY, Hibernate hace <b>una consulta más por pedido</b>: 1 + 50. Es el error de rendimiento más común en JPA.</p>
<p>Soluciones: {{JOIN FETCH}} en JPQL, {{@EntityGraph(attributePaths = "customer")}}, o {{@BatchSize}} / {{hibernate.default_batch_fetch_size}}. Para pantallas de solo lectura, una proyección a DTO.</p>
<p><b>LazyInitializationException:</b> acceder a una relación lazy fuera de la transacción (por ejemplo al serializar la entidad en el controlador). Se evita trayendo los datos con fetch join y devolviendo DTOs, no dejando {{open-in-view}} activado.</p>`,
      code: [
        {
          title: 'Repositorios con consultas derivadas, JOIN FETCH y EntityGraph',
          chk: 'catalog',
          code: J`// File: ProductRepository.java
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository extends JpaRepository<Product, Long> {

    boolean existsByNameIgnoreCase(String name);

    List<Product> findByStockLessThanOrderByStockAsc(int threshold);

    @Query("select p from Product p where p.priceCents between :min and :max order by p.priceCents")
    List<Product> findInPriceRange(@Param("min") long min, @Param("max") long max);
}

// File: CustomerRepository.java
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
}

// File: PurchaseOrderRepository.java
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {

    // findAll() + order.getCustomer().getName() in a loop = N+1 queries.
    // One query with a join instead:
    @Query("select o from PurchaseOrder o join fetch o.customer")
    List<PurchaseOrder> findAllWithCustomer();

    // Same idea with an entity graph on a derived query
    @EntityGraph(attributePaths = "customer")
    List<PurchaseOrder> findByTotalCentsGreaterThan(long minTotalCents);
}`
        }
      ],
      en: [
        ['This loop triggers the N+1 problem: one query for the orders and one more for each customer.', 'Este loop provoca el problema N+1: una consulta para los pedidos y una más por cada cliente.'],
        ['I fixed it with a fetch join, so everything is loaded in a single query.', 'Lo arreglé con un fetch join, así se carga todo en una sola consulta.']
      ]
    },
    {
      id: 'tx',
      title: '@Transactional: cómo funciona y cuándo no',
      body: `
<p>Spring crea un <b>proxy</b> alrededor del bean. Al llamar un método {{@Transactional}} desde <b>otro</b> bean, el proxy abre la transacción, ejecuta el método y hace commit o rollback.</p>
<ul>
<li><b>Rollback por defecto:</b> solo con {{RuntimeException}} y {{Error}}. Con una excepción <b>checked</b> hace commit, salvo {{@Transactional(rollbackFor = Exception.class)}}.</li>
<li><b>Auto-invocación:</b> si un método del mismo bean llama a otro método {{@Transactional}} con {{this.metodo()}}, no pasa por el proxy y la anotación se ignora. Solución: moverlo a otro bean.</li>
<li>En métodos {{private}} no tiene efecto (el proxy no los intercepta).</li>
<li><b>Propagation:</b> {{REQUIRED}} (por defecto: se une a la transacción existente o crea una), {{REQUIRES_NEW}} (suspende la actual y abre otra, útil para auditoría que debe guardarse aunque falle lo demás), {{MANDATORY}}, {{SUPPORTS}}, {{NOT_SUPPORTED}}.</li>
<li>{{readOnly = true}} en consultas: le da pistas a Hibernate y al driver.</li>
<li><b>Aislamiento</b> (isolation): READ_COMMITTED evita lecturas sucias; REPEATABLE_READ evita lecturas no repetibles; SERIALIZABLE evita lecturas fantasma, con más bloqueo.</li>
<li>No llames a servicios externos lentos (HTTP) dentro de una transacción larga: mantenés conexiones y locks tomados.</li>
</ul>`,
      code: [
        {
          title: 'Un caso de uso transaccional',
          chk: 'catalog',
          code: J`// File: OrderService.java
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {
    private final ProductRepository products;
    private final CustomerRepository customers;
    private final PurchaseOrderRepository orders;

    public OrderService(ProductRepository products, CustomerRepository customers,
                        PurchaseOrderRepository orders) {
        this.products = products;
        this.customers = customers;
        this.orders = orders;
    }

    @Transactional // all or nothing: stock update and order insert commit together
    public PurchaseOrder placeOrder(Long customerId, Long productId, int quantity) {
        Customer customer = customers.findById(customerId)
                .orElseThrow(() -> new IllegalArgumentException("Unknown customer " + customerId));
        Product product = products.findById(productId)
                .orElseThrow(() -> new ProductNotFoundException(productId));

        product.decreaseStock(quantity); // managed entity: dirty checking, no save() needed
        // if decreaseStock throws IllegalStateException (runtime), everything rolls back

        return orders.save(new PurchaseOrder(customer, product.getPriceCents() * quantity));
    }
}`
        }
      ],
      en: [
        ['By default Spring only rolls back on unchecked exceptions.', 'Por defecto Spring solo hace rollback con excepciones unchecked.'],
        ['The annotation is ignored here because of self-invocation: the call does not go through the proxy.', 'Acá la anotación se ignora por auto-invocación: la llamada no pasa por el proxy.']
      ]
    },
    {
      id: 'jdbc',
      title: 'JDBC y JdbcTemplate',
      body: `
<p>JPA no siempre es la mejor opción: reportes, cargas masivas o SQL muy específico van mejor con JDBC.</p>
<ul>
<li>Siempre {{PreparedStatement}} con parámetros {{?}}. Concatenar input del usuario en el SQL permite <b>SQL injection</b> ({{' OR '1'='1}}).</li>
<li>{{Connection}}, {{PreparedStatement}} y {{ResultSet}} se cierran con try-with-resources. Las conexiones salen de un pool ({{DataSource}}, HikariCP en Spring Boot), no de {{DriverManager}} en cada llamada.</li>
<li>Transacción manual: {{conn.setAutoCommit(false)}}, {{commit()}}, {{rollback()}} en el catch.</li>
<li>{{JdbcTemplate}} de Spring elimina el boilerplate: maneja conexiones, traduce {{SQLException}} a {{DataAccessException}} (unchecked) y participa en las transacciones de {{@Transactional}}.</li>
<li>Para lotes: {{addBatch()}} / {{executeBatch()}} o {{jdbcTemplate.batchUpdate}}.</li>
</ul>`,
      code: [
        {
          title: 'JDBC puro y la versión con JdbcTemplate',
          chk: 'jdbc',
          code: J`// File: CustomerDao.java
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Optional;
import javax.sql.DataSource;

public class CustomerDao {
    private final DataSource dataSource;

    public CustomerDao(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public Optional<String> findNameByEmail(String email) throws SQLException {
        String sql = "SELECT name FROM customers WHERE email = ?"; // never concatenate input
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, email);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? Optional.of(rs.getString("name")) : Optional.empty();
            }
        }
    }
}

// File: CustomerJdbcRepository.java
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;

public class CustomerJdbcRepository {
    private final JdbcTemplate jdbc;

    public CustomerJdbcRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public int insert(String name, String email, String city) {
        return jdbc.update("INSERT INTO customers (name, email, city) VALUES (?, ?, ?)",
                name, email, city);
    }

    public List<String> namesByCity(String city) {
        return jdbc.query("SELECT name FROM customers WHERE city = ? ORDER BY name",
                (rs, rowNum) -> rs.getString("name"), city);
    }
}`
        }
      ],
      en: [
        ['Using a prepared statement with bound parameters prevents SQL injection.', 'Usar un prepared statement con parámetros evita la inyección SQL.'],
        ['The connection comes from a pool and is closed automatically with try-with-resources.', 'La conexión sale de un pool y se cierra sola con try-with-resources.']
      ]
    }
  ],
  quiz: [
    {
      q: 'Un método {{@Transactional}} lanza una {{IOException}} (checked) después de guardar datos. Sin configuración extra:',
      o: ['Hace rollback', 'Hace commit de lo guardado', 'Spring no deja lanzar checked', 'Depende de la base'],
      a: 1,
      e: 'Por defecto solo hay rollback con RuntimeException y Error. Para checked: {{@Transactional(rollbackFor = Exception.class)}}.'
    },
    {
      q: 'En el mismo {{@Service}}, {{processAll()}} (sin anotación) llama a {{this.processOne(id)}} anotado con {{@Transactional(propagation = REQUIRES_NEW)}}. ¿Qué pasa?',
      o: ['Cada processOne abre su propia transacción', 'La anotación no tiene efecto porque la llamada no pasa por el proxy', 'Lanza excepción al arrancar', 'Se usa REQUIRED en lugar de REQUIRES_NEW'],
      a: 1,
      e: 'Es la auto-invocación. Hay que mover processOne a otro bean (o inyectar el propio proxy, que es menos limpio).'
    },
    {
      q: 'Cargás 20 pedidos con {{findAll()}} y en un loop leés {{order.getCustomer().getName()}} (customer es LAZY). ¿Cuántas consultas, en el peor caso?',
      o: ['1', '2', '21', '40'],
      a: 2,
      e: '1 para los pedidos + 1 por cada cliente distinto = hasta 21. Es el problema N+1. Con JOIN FETCH o EntityGraph baja a 1.'
    },
    {
      q: '¿Cuál es el fetch type por defecto de {{@ManyToOne}}?',
      o: ['LAZY', 'EAGER', 'No tiene', 'Depende del proveedor'],
      a: 1,
      e: '@ManyToOne y @OneToOne son EAGER por defecto; @OneToMany y @ManyToMany son LAZY. Se recomienda declarar LAZY explícitamente.'
    },
    {
      q: 'En una relación Customer (1) — (N) PurchaseOrder, ¿cuál es el lado dueño?',
      o: ['Customer, porque tiene la lista', 'PurchaseOrder, porque tiene la clave foránea ({{@ManyToOne}} + {{@JoinColumn}})', 'Los dos', 'Ninguno, lo decide la base'],
      a: 1,
      e: 'El lado con mappedBy es el inverso. Solo los cambios en el lado dueño se reflejan en la columna FK.'
    },
    {
      q: 'Dentro de un método {{@Transactional}} cargás un Product con {{findById}} y hacés {{product.decreaseStock(1)}} sin llamar a {{save}}. ¿Se guarda el cambio?',
      o: ['No, falta save()', 'Sí: la entidad está managed y el dirty checking hace el UPDATE en el commit', 'Solo si el campo es @Column', 'Solo con flush() manual'],
      a: 1,
      e: 'Es una pregunta clásica para ver si entendés el persistence context.'
    },
    {
      q: '¿Para qué sirve {{@Version}}?',
      o: ['Para versionar el esquema', 'Para optimistic locking: detectar modificaciones concurrentes de la misma fila', 'Para auditoría de cambios', 'Para cachear la entidad'],
      a: 1,
      e: 'Hibernate agrega {{WHERE version = ?}} al UPDATE. Si otra transacción ya cambió la fila, no se actualiza nada y lanza OptimisticLockException.'
    },
    {
      q: `¿Por qué {{"SELECT * FROM users WHERE name = '" + name + "'"}} es peligroso?`,
      o: ['Es lento', 'Permite SQL injection si name viene del usuario', 'No compila', 'No cierra la conexión'],
      a: 1,
      e: 'Con name = {{x\' OR \'1\'=\'1}} la consulta devuelve todos los usuarios. Con PreparedStatement el valor se envía como dato, no como SQL.'
    }
  ],
  ex: [
    {
      t: 'bug',
      title: 'Login vulnerable',
      prompt: 'Este método tiene un problema de seguridad grave y otro de recursos. Corregilos.',
      code: J`public boolean userExists(String email) throws SQLException {
    Connection conn = dataSource.getConnection();
    Statement st = conn.createStatement();
    ResultSet rs = st.executeQuery(
        "SELECT 1 FROM users WHERE email = '" + email + "'");
    return rs.next();
}`,
      chk: 'loginfix',
      solCode: J`// File: UserDao.java
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import javax.sql.DataSource;

public class UserDao {
    private final DataSource dataSource;

    public UserDao(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public boolean userExists(String email) throws SQLException {
        String sql = "SELECT 1 FROM users WHERE email = ?";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, email);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }
}`,
      sol: '1) SQL injection: con {{email = "x\' OR \'1\'=\'1"}} siempre devuelve true. Se arregla con {{PreparedStatement}} y {{?}}. 2) Ni la conexión, ni el statement, ni el ResultSet se cerraban: con un pool, a las pocas llamadas te quedás sin conexiones. try-with-resources lo resuelve.'
    },
    {
      t: 'bug',
      title: 'La auditoría no se guarda',
      prompt: 'Se quiere que cada intento de pago quede auditado <b>aunque el pago falle</b>. Pero cuando {{charge}} lanza excepción, el registro de auditoría también desaparece. ¿Por qué? Corregilo.',
      code: J`@Service
public class PaymentService {
    private final AuditRepository audits;
    private final PaymentGateway gateway;
    // constructor omitted

    @Transactional
    public void pay(Long orderId, long amount) {
        saveAudit(orderId, amount);
        gateway.charge(orderId, amount); // may throw a RuntimeException
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void saveAudit(Long orderId, long amount) {
        audits.save(new AuditEntry(orderId, amount));
    }
}`,
      chk: 'audit',
      solCode: J`// File: AuditEntry.java
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;

@Entity
public class AuditEntry {
    @Id
    @GeneratedValue
    private Long id;
    private Long orderId;
    private long amount;

    protected AuditEntry() {}

    public AuditEntry(Long orderId, long amount) {
        this.orderId = orderId;
        this.amount = amount;
    }
}

// File: AuditRepository.java
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditRepository extends JpaRepository<AuditEntry, Long> {}

// File: PaymentGateway.java
public interface PaymentGateway {
    void charge(Long orderId, long amount);
}

// File: AuditService.java
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {
    private final AuditRepository audits;

    public AuditService(AuditRepository audits) {
        this.audits = audits;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW) // own transaction, commits independently
    public void record(Long orderId, long amount) {
        audits.save(new AuditEntry(orderId, amount));
    }
}

// File: PaymentService.java
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentService {
    private final AuditService auditService; // another bean: the call goes through the proxy
    private final PaymentGateway gateway;

    public PaymentService(AuditService auditService, PaymentGateway gateway) {
        this.auditService = auditService;
        this.gateway = gateway;
    }

    @Transactional
    public void pay(Long orderId, long amount) {
        auditService.record(orderId, amount);
        gateway.charge(orderId, amount);
    }
}`,
      sol: '{{saveAudit}} se llama con {{this}}, así que no pasa por el proxy y su {{REQUIRES_NEW}} se ignora: corre dentro de la transacción de {{pay}} y el rollback lo borra. Moviéndolo a otro bean ({{AuditService}}), la llamada pasa por el proxy, se abre una transacción nueva y se confirma aunque después falle el pago.'
    },
    {
      t: 'design',
      title: '¿Cuántas consultas?',
      prompt: 'Con las entidades del módulo, este endpoint lista pedidos. Contá cuántas consultas SQL hace con 100 pedidos de 100 clientes distintos y proponé la corrección.',
      code: J`@Transactional(readOnly = true)
public List<String> orderSummaries() {
    return orders.findAll().stream()
        .map(o -> o.getCustomer().getName() + ": " + o.getTotalCents())
        .toList();
}`,
      sol: '<p>101 consultas: 1 para los pedidos y 1 por cada cliente al llamar {{getCustomer().getName()}} (customer es LAZY). Corrección: usar {{orders.findAllWithCustomer()}} (JOIN FETCH) o el método con {{@EntityGraph}}: 1 sola consulta. Si es solo lectura, otra opción es una proyección directa a DTO:</p><pre class="mini">@Query("select new com.shop.OrderSummary(c.name, o.totalCents) from PurchaseOrder o join o.customer c")</pre>'
    }
  ]
});
