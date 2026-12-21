// Módulo 9: Testing
window.COURSE = window.COURSE || { modules: [] };
COURSE.modules.push({
  id: 'testing',
  title: 'Testing: JUnit 5, Mockito y tests de Spring',
  short: 'Testing',
  intro: 'En una entrevista o una revisión de código casi siempre suma mostrar cómo lo testearías. JUnit 5, Mockito y los "test slices" de Spring Boot. Todos los tests de este módulo se ejecutaron y pasan.',
  lessons: [
    {
      id: 'junit',
      title: 'JUnit 5 y buenos tests',
      body: `
<ul>
<li>Estructura <b>Arrange – Act – Assert</b> (o given/when/then). Un comportamiento por test, con nombre que lo describa: {{appliesTenPercentDiscountForVipCustomers}}.</li>
<li>Anotaciones: {{@Test}}, {{@BeforeEach}}, {{@AfterEach}}, {{@BeforeAll}} (static), {{@DisplayName}}, {{@Disabled}}, {{@Nested}}.</li>
<li>Aserciones: {{assertEquals(expected, actual)}} (primero el esperado), {{assertThrows}}, {{assertAll}} para agrupar, o AssertJ ({{assertThat(x).isEqualTo(...)}}), más legible.</li>
<li><b>Tests parametrizados:</b> {{@ParameterizedTest}} con {{@CsvSource}}, {{@ValueSource}}, {{@MethodSource}}. Ideales para casos borde.</li>
<li>Qué testear: caso feliz, límites (0, 1, vacío, máximo), null, entradas inválidas, excepciones esperadas.</li>
<li>Los tests no deben depender del orden ni de la hora real: inyectá un {{Clock}}.</li>
<li><b>Pirámide:</b> muchos tests unitarios rápidos, menos de integración, pocos end-to-end.</li>
</ul>`,
      code: [
        {
          title: 'Clase a testear',
          chk: 'testing',
          code: J`// File: PriceCalculator.java
public class PriceCalculator {

    /** Applies a percentage discount and rounds half up to the nearest cent. */
    public long applyDiscount(long priceCents, int percent) {
        if (priceCents < 0) throw new IllegalArgumentException("price must be >= 0");
        if (percent < 0 || percent > 100) throw new IllegalArgumentException("percent must be 0..100");
        return Math.round(priceCents * (100 - percent) / 100.0);
    }
}`
        },
        {
          title: 'Tests con JUnit 5: parametrizado, excepciones y assertAll',
          chk: 'testing',
          test: true,
          code: J`// File: PriceCalculatorTest.java
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class PriceCalculatorTest {
    private PriceCalculator calculator;

    @BeforeEach
    void setUp() {
        calculator = new PriceCalculator();
    }

    @ParameterizedTest(name = "{0} with {1}% off = {2}")
    @CsvSource({
            "1000, 10, 900",
            "1000, 0, 1000",
            "1000, 100, 0",
            "999, 50, 500",   // 499.5 rounds half up
            "0, 30, 0"
    })
    void appliesDiscount(long price, int percent, long expected) {
        assertEquals(expected, calculator.applyDiscount(price, percent));
    }

    @Test
    @DisplayName("rejects invalid input")
    void rejectsInvalidInput() {
        assertAll(
                () -> assertThrows(IllegalArgumentException.class, () -> calculator.applyDiscount(-1, 10)),
                () -> assertThrows(IllegalArgumentException.class, () -> calculator.applyDiscount(100, 101)),
                () -> assertThrows(IllegalArgumentException.class, () -> calculator.applyDiscount(100, -5)));
    }

    @Test
    void exceptionMessageExplainsTheProblem() {
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> calculator.applyDiscount(100, 150));
        assertEquals("percent must be 0..100", ex.getMessage());
    }
}`
        }
      ],
      en: [
        ['I would cover the happy path, the boundaries like zero and one hundred percent, and invalid input.', 'Cubriría el caso feliz, los límites como cero y cien por ciento, y la entrada inválida.'],
        ['A parameterized test keeps all the edge cases in one readable table.', 'Un test parametrizado deja todos los casos borde en una tabla legible.']
      ]
    },
    {
      id: 'mockito',
      title: 'Mockito: aislar dependencias',
      body: `
<ul>
<li>Un <b>mock</b> reemplaza una dependencia (repositorio, cliente HTTP) para testear la clase sola. {{@ExtendWith(MockitoExtension.class)}}, {{@Mock}} para las dependencias y {{@InjectMocks}} para la clase bajo prueba (o {{new}} directamente).</li>
<li><b>Stubbing:</b> {{when(repo.findById(1L)).thenReturn(Optional.of(p))}}, {{thenThrow(...)}}. Matchers: {{any()}}, {{eq()}}, {{anyLong()}}; si usás uno, todos los argumentos tienen que ser matchers.</li>
<li><b>Verificación:</b> {{verify(repo).save(any())}}, {{verify(repo, never()).save(any())}}, {{times(2)}}. Verificá efectos que importan, no cada llamada.</li>
<li>{{ArgumentCaptor}} para inspeccionar qué se pasó a un mock.</li>
<li>Mockito estricto avisa con {{UnnecessaryStubbingException}} si definís un stub que el test nunca usa.</li>
<li>No mockees lo que no es tuyo si podés evitarlo, ni objetos de valor (records, DTOs).</li>
</ul>`,
      code: [
        {
          title: 'Test unitario del servicio de productos',
          chk: 'catalog',
          test: true,
          code: J`// File: ProductServiceTest.java
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    ProductRepository repository;

    @InjectMocks
    ProductService service;

    @Test
    void findByIdReturnsDto() {
        when(repository.findById(1L)).thenReturn(Optional.of(new Product("Mouse", 2500, 10)));

        ProductResponse response = service.findById(1L);

        assertThat(response.name()).isEqualTo("Mouse");
        assertThat(response.priceCents()).isEqualTo(2500);
    }

    @Test
    void findByIdThrowsWhenMissing() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.findById(99L))
                .isInstanceOf(ProductNotFoundException.class)
                .hasMessage("Product 99 not found");
    }

    @Test
    void createRejectsDuplicates() {
        when(repository.existsByNameIgnoreCase("Mouse")).thenReturn(true);

        assertThatThrownBy(() -> service.create(new CreateProductRequest("Mouse", 2500, 1)))
                .isInstanceOf(DuplicateProductException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void createSavesTheProduct() {
        when(repository.existsByNameIgnoreCase("Keyboard")).thenReturn(false);
        when(repository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.create(new CreateProductRequest("Keyboard", 7500, 3));

        ArgumentCaptor<Product> captor = ArgumentCaptor.forClass(Product.class);
        verify(repository).save(captor.capture());
        assertThat(captor.getValue().getStock()).isEqualTo(3);
    }
}`
        }
      ],
      en: [
        ['I mock the repository so the test only exercises the service logic.', 'Mockeo el repositorio para que el test solo ejercite la lógica del servicio.'],
        ['I verify that save is never called when the product already exists.', 'Verifico que nunca se llame a save cuando el producto ya existe.']
      ]
    },
    {
      id: 'springtest',
      title: 'Tests de Spring: @WebMvcTest y @DataJpaTest',
      body: `
<ul>
<li>{{@SpringBootTest}}: levanta todo el contexto. Útil para integración, pero lento.</li>
<li><b>Slices</b> (más rápidos): {{@WebMvcTest(ProductController.class)}} levanta solo la capa web, con {{MockMvc}} para hacer requests sin servidor real; las dependencias se reemplazan con {{@MockitoBean}} (desde Spring Boot 3.4; antes {{@MockBean}}).</li>
<li>{{@DataJpaTest}}: solo JPA y repositorios, con una base en memoria y rollback después de cada test. Ideal para probar consultas.</li>
<li>Para probar contra la base real (PostgreSQL) se usa <b>Testcontainers</b>, que levanta un contenedor Docker en el test.</li>
<li>{{jsonPath("$.name")}} para verificar el JSON de la respuesta.</li>
</ul>`,
      code: [
        {
          title: 'Test de la capa web con MockMvc',
          chk: 'catalog',
          test: true,
          code: J`// File: ProductControllerTest.java
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ProductController.class)
class ProductControllerTest {

    @Autowired
    MockMvc mockMvc;

    @MockitoBean
    ProductService service;

    @Test
    void returnsProduct() throws Exception {
        when(service.findById(1L)).thenReturn(new ProductResponse(1L, "Mouse", 2500, 10));

        mockMvc.perform(get("/api/products/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Mouse"))
                .andExpect(jsonPath("$.priceCents").value(2500));
    }

    @Test
    void returns404WhenMissing() throws Exception {
        when(service.findById(9L)).thenThrow(new ProductNotFoundException(9L));

        mockMvc.perform(get("/api/products/9"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Product 9 not found"));
    }

    @Test
    void createsProduct() throws Exception {
        when(service.create(any())).thenReturn(new ProductResponse(5L, "Keyboard", 7500, 3));

        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "Keyboard", "priceCents": 7500, "stock": 3}
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/products/5"));
    }

    @Test
    void rejectsBlankName() throws Exception {
        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "", "priceCents": 7500, "stock": 3}
                                """))
                .andExpect(status().isBadRequest());
    }
}`
        },
        {
          title: 'Test de repositorio con @DataJpaTest (verifica el fetch join)',
          chk: 'catalog',
          test: true,
          code: J`// File: PurchaseOrderRepositoryTest.java
import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;

@DataJpaTest
class PurchaseOrderRepositoryTest {

    @Autowired
    TestEntityManager em;

    @Autowired
    PurchaseOrderRepository orders;

    @Test
    void fetchJoinLoadsCustomers() {
        Customer ana = em.persist(new Customer("Ana"));
        Customer leo = em.persist(new Customer("Leo"));
        em.persist(new PurchaseOrder(ana, 1500));
        em.persist(new PurchaseOrder(leo, 300));
        em.flush();
        em.clear(); // start from an empty persistence context

        List<PurchaseOrder> result = orders.findAllWithCustomer();
        em.clear(); // detach: lazy proxies would fail now, fetched data will not

        assertThat(result).extracting(o -> o.getCustomer().getName())
                .containsExactlyInAnyOrder("Ana", "Leo");
    }

    @Test
    void entityGraphQueryFiltersByTotal() {
        Customer ana = em.persist(new Customer("Ana"));
        em.persist(new PurchaseOrder(ana, 1500));
        em.persist(new PurchaseOrder(ana, 300));
        em.flush();
        em.clear();

        assertThat(orders.findByTotalCentsGreaterThan(1000))
                .extracting(PurchaseOrder::getTotalCents)
                .containsExactly(1500L);
    }
}`
        }
      ],
      en: [
        ['For the web layer I use a WebMvcTest slice with the service mocked, which is much faster than loading the whole context.', 'Para la capa web uso un slice WebMvcTest con el servicio mockeado, que es mucho más rápido que cargar todo el contexto.'],
        ['For the queries I use DataJpaTest, and Testcontainers when I need the real database.', 'Para las consultas uso DataJpaTest, y Testcontainers cuando necesito la base real.']
      ]
    }
  ],
  quiz: [
    {
      q: '¿Cuál es el orden correcto de argumentos en {{assertEquals}} de JUnit?',
      o: ['{{assertEquals(actual, expected)}}', '{{assertEquals(expected, actual)}}', 'Da igual', '{{assertEquals(message, actual)}}'],
      a: 1,
      e: 'Primero el esperado. Si los invertís, el test funciona pero el mensaje de error confunde ("expected 0 but was 5" al revés).'
    },
    {
      q: '¿Para qué sirve {{@InjectMocks}}?',
      o: ['Crea un mock', 'Crea la instancia de la clase bajo prueba e inyecta en ella los {{@Mock}}', 'Levanta el contexto de Spring', 'Verifica las llamadas'],
      a: 1,
      e: 'Mockito intenta inyección por constructor, después por setter y después por campo.'
    },
    {
      q: '¿Cómo verificás que {{save}} no se llamó nunca?',
      o: ['{{verify(repo).save(null)}}', '{{verify(repo, never()).save(any())}}', '{{assertNull(repo.save())}}', '{{verifyNoInteractions(save)}}'],
      a: 1,
      e: '{{never()}} es lo mismo que {{times(0)}}.'
    },
    {
      q: '¿Qué levanta {{@WebMvcTest(ProductController.class)}}?',
      o: ['Todo el contexto con base de datos', 'Solo la capa web (ese controlador, advice, conversores, validación) con MockMvc', 'Un servidor real en un puerto aleatorio', 'Solo Mockito'],
      a: 1,
      e: 'Los servicios y repositorios no se cargan: hay que mockearlos con {{@MockitoBean}}.'
    },
    {
      q: 'Querés probar una consulta JPQL compleja contra la misma versión de PostgreSQL de producción. ¿Qué usás?',
      o: ['Mockito', '{{@DataJpaTest}} con Testcontainers', 'H2 siempre alcanza', 'Un test manual'],
      a: 1,
      e: 'H2 sirve para muchas cosas, pero tiene diferencias de dialecto. Testcontainers levanta el motor real en Docker.'
    },
    {
      q: 'Este test, ¿qué problema tiene?',
      code: J`@Test
void throwsOnNegative() {
    try {
        calculator.applyDiscount(-1, 10);
    } catch (IllegalArgumentException e) {
        // ok
    }
}`,
      o: ['Ninguno', 'Pasa aunque no se lance la excepción', 'No compila', 'Falla siempre'],
      a: 1,
      e: 'Si el método no lanza nada, el test igual pasa. Lo correcto: {{assertThrows(IllegalArgumentException.class, () -> calculator.applyDiscount(-1, 10))}}.'
    }
  ],
  ex: [
    {
      t: 'complete',
      title: 'Test parametrizado de un palíndromo',
      prompt: 'Escribí {{isPalindrome(String s)}} que ignore mayúsculas, espacios y signos, y un test parametrizado con al menos 5 casos, incluyendo vacío y null (null lanza {{IllegalArgumentException}}).',
      code: J`static boolean isPalindrome(String s) {
    // TODO
}`,
      chk: 'palindrome',
      test: true,
      solCode: J`// File: PalindromeTest.java
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class PalindromeTest {

    static boolean isPalindrome(String s) {
        if (s == null) throw new IllegalArgumentException("input must not be null");
        String clean = s.toLowerCase().chars()
                .filter(Character::isLetterOrDigit)
                .collect(StringBuilder::new, StringBuilder::appendCodePoint, StringBuilder::append)
                .toString();
        int i = 0, j = clean.length() - 1;
        while (i < j) {
            if (clean.charAt(i++) != clean.charAt(j--)) return false;
        }
        return true;
    }

    @ParameterizedTest
    @CsvSource(value = {
            "'', true",
            "a, true",
            "Anita lava la tina, true",
            "'Was it a car or a cat I saw?', true",
            "java, false",
            "ab, false"
    })
    void detectsPalindromes(String input, boolean expected) {
        assertEquals(expected, isPalindrome(input));
    }

    @Test
    void rejectsNull() {
        assertThrows(IllegalArgumentException.class, () -> isPalindrome(null));
    }
}`,
      sol: 'Con {{@CsvSource}}, {{\'\'}} es un string vacío (un campo vacío sin comillas sería null). El algoritmo de dos punteros es O(n) y no crea un string invertido.'
    },
    {
      t: 'bug',
      title: 'Un test que no prueba nada',
      prompt: 'El servicio tiene un bug (no valida stock) y este test igual pasa. ¿Por qué? Reescribilo.',
      code: J`@Test
void placeOrderFailsWithoutStock() {
    Product product = new Product("Mouse", 2500, 1);
    when(products.findById(1L)).thenReturn(Optional.of(product));
    try {
        service.placeOrder(7L, 1L, 5);
    } catch (Exception e) {
        assertTrue(e instanceof IllegalStateException);
    }
}`,
      chk: 'catalog',
      test: true,
      solCode: J`// File: OrderServiceTest.java
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
    @Mock ProductRepository products;
    @Mock CustomerRepository customers;
    @Mock PurchaseOrderRepository orders;
    @InjectMocks OrderService service;

    @Test
    void placeOrderFailsWithoutStock() {
        Product product = new Product("Mouse", 2500, 1);
        when(customers.findById(7L)).thenReturn(Optional.of(new Customer("Ana")));
        when(products.findById(1L)).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> service.placeOrder(7L, 1L, 5))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Not enough stock");

        assertThat(product.getStock()).isEqualTo(1); // unchanged
        verify(orders, never()).save(any());
    }
}`,
      sol: 'Si {{placeOrder}} no lanza nada, el {{catch}} nunca se ejecuta y el test pasa en verde. Además faltaba el stub del cliente. Con {{assertThatThrownBy}} (o {{assertThrows}}) el test falla si no hay excepción, y verificamos también que el stock no cambió y que no se guardó el pedido.'
    }
  ]
});
