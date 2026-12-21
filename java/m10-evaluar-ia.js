// Módulo 10: Evaluar código generado por IA
window.COURSE = window.COURSE || { modules: [] };
COURSE.modules.push({
  id: 'evaluar',
  title: 'Evaluar y corregir código generado por IA',
  short: 'Evaluar código de IA',
  intro: 'Cada vez más trabajo consiste en revisar código escrito por un modelo de IA: comparar dos respuestas, encontrar errores, corregirlos y justificar la evaluación por escrito, muchas veces en inglés. Acá practicás exactamente eso.',
  lessons: [
    {
      id: 'rubrica',
      title: 'Cómo evaluar una respuesta',
      body: `
<p>Revisá cada respuesta en este orden. Lo primero pesa más:</p>
<ol>
<li><b>Instruction following:</b> ¿hace exactamente lo que pide el prompt? Lenguaje, firma del método, restricciones ("sin librerías externas", "en O(n)"), formato de salida.</li>
<li><b>Correctness:</b> ¿compila? ¿da el resultado correcto? Probá mentalmente (o de verdad) entradas típicas y casos borde: vacío, un elemento, duplicados, negativos, null, valores enormes.</li>
<li><b>Seguridad y robustez:</b> SQL injection, recursos sin cerrar, condiciones de carrera, excepciones tragadas.</li>
<li><b>Eficiencia:</b> complejidad razonable. ¿La complejidad que dice la explicación es la real?</li>
<li><b>Calidad:</b> Java idiomático y moderno, nombres claros, sin código muerto.</li>
<li><b>Explicación:</b> ¿lo que dice el texto es verdad? Un modelo puede escribir buen código y explicarlo mal.</li>
</ol>
<p><b>Severidad:</b> <i>crítico</i> = no compila, da resultados incorrectos, se cae, o tiene un problema de seguridad. <i>Mayor</i> = falla en casos borde o no cumple una restricción. <i>Menor</i> = estilo, nombres, comentarios.</p>
<p>Una respuesta corta y correcta le gana a una larga con un error crítico.</p>`,
      code: [],
      en: [
        ['Response A fully follows the instructions, while Response B ignores the O(n) constraint.', 'La respuesta A sigue todas las instrucciones, mientras que la B ignora la restricción de O(n).'],
        ['The code compiles, but it returns the wrong result when the array contains duplicates.', 'El código compila, pero devuelve un resultado incorrecto cuando el array tiene duplicados.']
      ]
    },
    {
      id: 'errores',
      title: 'Errores típicos del código Java generado por IA',
      body: `
<table class="stack"><thead><tr><th>Error</th><th>Ejemplo</th></tr></thead><tbody>
<tr><td>Overflow de enteros</td><td>{{(low + high) / 2}}, sumar ints grandes en un {{int}}, comparators con resta</td></tr>
<tr><td>Off-by-one</td><td>{{i <= arr.length}}, {{substring(0, n)}} con n mal calculado</td></tr>
<tr><td>APIs inventadas</td><td>{{stream.toMap()}}, {{String.isNullOrEmpty()}}, {{list.length}}: no existen en Java</td></tr>
<tr><td>No compila</td><td>falta un import, una excepción checked sin manejar dentro de una lambda, falta un return</td></tr>
<tr><td>Comparar con ==</td><td>{{str == "yes"}}, {{Integer}} con {{==}}</td></tr>
<tr><td>Mutar la entrada</td><td>{{Arrays.sort(nums)}} sobre el array que recibió</td></tr>
<tr><td>Orden no garantizado</td><td>suponer que {{HashMap}} o {{HashSet}} mantienen el orden</td></tr>
<tr><td>Concurrencia ingenua</td><td>{{map.put(k, map.get(k) + 1)}} sobre ConcurrentHashMap no es atómico</td></tr>
<tr><td>Recursos y seguridad</td><td>conexiones sin cerrar, SQL concatenado, secretos en el código</td></tr>
<tr><td>APIs viejas</td><td>{{new Integer(5)}}, {{Date}}/{{SimpleDateFormat}}, {{Vector}}, {{Stack}}</td></tr>
<tr><td>Dinero con double</td><td>{{0.1 + 0.2}} no da 0.3: usá {{BigDecimal}} o centavos en {{long}}</td></tr>
<tr><td>Explicación falsa</td><td>"HashMap is synchronized", "this runs in O(n)" cuando hay un sort</td></tr>
</tbody></table>`,
      code: [
        {
          title: 'El overflow del punto medio (un clásico en búsqueda binaria)',
          run: true,
          code: J`public class Main {
    public static void main(String[] args) {
        int low = 1_500_000_000, high = 2_000_000_000;
        System.out.println((low + high) / 2);       // overflow: negative
        System.out.println(low + (high - low) / 2); // safe
        System.out.println((low + high) >>> 1);     // safe, unsigned shift

        System.out.println(0.1 + 0.2);              // never use double for money
        System.out.println(new java.math.BigDecimal("0.1").add(new java.math.BigDecimal("0.2")));
    }
}`,
          out: `-397483648
1750000000
1750000000
0.30000000000000004
0.3`
        }
      ],
      en: [
        ['The midpoint calculation can overflow for large indices; low plus half the difference avoids it.', 'El cálculo del punto medio puede desbordar con índices grandes; low más la mitad de la diferencia lo evita.'],
        ['The explanation claims the solution is linear, but sorting makes it O(n log n).', 'La explicación dice que la solución es lineal, pero el ordenamiento la hace O(n log n).']
      ]
    },
    {
      id: 'justificar',
      title: 'Escribir la justificación en inglés',
      body: `
<p>Una buena justificación es <b>específica y verificable</b>: dice qué falla, con qué entrada, qué devuelve y qué debería devolver, y qué tan grave es.</p>
<p><b>Plantilla:</b></p>
<pre class="mini">Response [A] is better.
Response [B] [has a critical bug / does not compile / ignores the constraint]:
for input [X] it returns [Y] instead of [Z], because [reason].
It also [secondary issue].
Response [A] handles [edge cases], runs in [complexity], and its explanation is accurate.
Minor: [style issue].</pre>
<p><b>Evitá</b> frases vagas como "A is more complete" o "B is not good". <b>Usá</b> verbos concretos: <i>fails to</i>, <i>throws</i>, <i>returns</i>, <i>mutates</i>, <i>ignores</i>, <i>overflows</i>, <i>leaks</i>.</p>`,
      code: [],
      en: [
        ['For an input like [5, 5, 3], Response A returns 5 instead of 3, because it does not skip duplicates.', 'Para una entrada como [5, 5, 3], la respuesta A devuelve 5 en lugar de 3 porque no salta los duplicados.'],
        ['Both responses are correct, but B is preferable because it does not modify the input array.', 'Las dos son correctas, pero B es preferible porque no modifica el array de entrada.'],
        ['This is a critical issue because it allows SQL injection.', 'Es un problema crítico porque permite inyección SQL.']
      ]
    }
  ],
  quiz: [
    {
      q: 'Una respuesta tiene: (1) un nombre de variable poco claro, (2) un {{Connection}} que nunca se cierra, (3) SQL armado concatenando el input del usuario. ¿Cuál es el más grave?',
      o: ['(1)', '(2)', '(3)', 'Todos pesan igual'],
      keep: true,
      a: 2,
      e: 'La inyección SQL es un problema de seguridad crítico. El recurso sin cerrar es mayor (agota el pool). El nombre es menor.'
    },
    {
      q: '¿Cuál de estos métodos <b>no existe</b> en Java?',
      o: ['{{stream.toList()}}', '{{Collectors.toMap(...)}}', '{{stream.toMap(...)}}', '{{String.isBlank()}}'],
      a: 2,
      e: '{{Stream}} no tiene {{toMap}}: se usa {{collect(Collectors.toMap(...))}}. Las APIs inventadas son un error típico de modelos.'
    },
    {
      q: '¿Cuál es la mejor justificación?',
      o: ['"Response A is better because it is more complete."', '"Response B is wrong."', '"Response B fails for [5, 5, 3]: it returns 5 instead of 3 because it does not skip duplicates. Response A handles duplicates and runs in O(n)."', '"I prefer A."'],
      a: 2,
      e: 'Nombra la entrada, el resultado obtenido, el esperado, la causa y por qué la otra es mejor.'
    },
    {
      q: 'La explicación dice "this solution runs in O(n)", y el código hace {{Arrays.sort(nums)}} y después un loop. ¿Qué marcás?',
      o: ['Nada, es correcto', 'Error en la explicación: es O(n log n) por el sort', 'Error de compilación', 'Solo un problema de estilo'],
      a: 1,
      e: 'El código puede estar bien, pero la afirmación sobre complejidad es falsa, y eso también se evalúa.'
    },
    {
      q: 'Prompt: "Return a new list with the even numbers; do not modify the input." Respuesta: {{list.removeIf(n -> n % 2 != 0); return list;}}. ¿Qué problema tiene?',
      o: ['Ninguno', 'Modifica la lista de entrada, lo que el prompt prohíbe (y falla si la lista es inmodificable)', 'No compila', 'Es O(n²)'],
      a: 1,
      e: 'Viola una instrucción explícita. Además, con {{List.of(...)}} lanza UnsupportedOperationException. Correcto: {{return list.stream().filter(n -> n % 2 == 0).toList();}}.'
    },
    {
      q: '¿Qué tiene de malo este contador "thread-safe"?',
      code: J`private final Map<String, Integer> views = new ConcurrentHashMap<>();

public void hit(String url) {
    views.put(url, views.getOrDefault(url, 0) + 1);
}`,
      o: ['Nada, ConcurrentHashMap lo hace seguro', 'get y put son atómicos por separado, pero la combinación no: se pierden incrementos', 'ConcurrentHashMap no acepta Integer', 'Debería ser HashMap'],
      a: 1,
      e: 'Dos hilos leen el mismo valor y escriben el mismo +1. Correcto: {{views.merge(url, 1, Integer::sum)}}, que es atómico.'
    }
  ],
  ex: [
    {
      t: 'compare',
      title: 'El segundo mayor',
      prompt: '<b>Prompt al modelo:</b> "Write a Java method that returns the second largest <i>distinct</i> value in an int array. Throw IllegalArgumentException if it does not exist." ¿Qué respuesta es mejor y por qué? Escribí tu justificación en inglés antes de ver la del modelo.',
      a: J`public static int secondLargest(int[] nums) {
    Arrays.sort(nums);
    return nums[nums.length - 2];
}
// "This sorts the array and returns the second
//  element from the end. It runs in O(n)."`,
      b: J`public static int secondLargest(int[] nums) {
    if (nums == null) throw new IllegalArgumentException("nums must not be null");
    Integer first = null, second = null;
    for (int n : nums) {
        if (first == null || n > first) {
            second = first;
            first = n;
        } else if (n < first && (second == null || n > second)) {
            second = n;
        }
    }
    if (second == null) throw new IllegalArgumentException("No second distinct value");
    return second;
}
// "Single pass, O(n) time and O(1) space.
//  Duplicates of the maximum are skipped."`,
      better: 'B',
      run: 'sol',
      solCode: J`import java.util.Arrays;

public class Main {
    static int responseA(int[] nums) {
        Arrays.sort(nums);
        return nums[nums.length - 2];
    }

    static int responseB(int[] nums) {
        if (nums == null) throw new IllegalArgumentException("nums must not be null");
        Integer first = null, second = null;
        for (int n : nums) {
            if (first == null || n > first) {
                second = first;
                first = n;
            } else if (n < first && (second == null || n > second)) {
                second = n;
            }
        }
        if (second == null) throw new IllegalArgumentException("No second distinct value");
        return second;
    }

    public static void main(String[] args) {
        int[] input = {5, 5, 3};
        System.out.println("A: " + responseA(input) + ", input now " + Arrays.toString(input));
        System.out.println("B: " + responseB(new int[] {5, 5, 3}));
        System.out.println("B: " + responseB(new int[] {Integer.MIN_VALUE, 0}));
        try {
            responseA(new int[] {7});
        } catch (RuntimeException e) {
            System.out.println("A with one element: " + e.getClass().getSimpleName());
        }
        try {
            responseB(new int[] {7, 7});
        } catch (IllegalArgumentException e) {
            System.out.println("B with [7, 7]: " + e.getMessage());
        }
    }
}`,
      out: `A: 5, input now [3, 5, 5]
B: 3
B: -2147483648
A with one element: ArrayIndexOutOfBoundsException
B with [7, 7]: No second distinct value`,
      sol: '<p class="en">"<b>Response B is better.</b> Response A has a critical correctness bug: it ignores the distinct requirement, so for [5, 5, 3] it returns 5 instead of 3. It also mutates the caller\'s array, never throws the required IllegalArgumentException (it throws ArrayIndexOutOfBoundsException for a single element), and its explanation is wrong: sorting is O(n log n), not O(n). Response B handles duplicates, null input and Integer.MIN_VALUE correctly by using null instead of a sentinel value, runs in a single O(n) pass, and its explanation is accurate. Minor: B could use a boolean flag instead of boxed Integers."</p><p>El programa de abajo es cómo lo comprobé.</p>'
    },
    {
      t: 'compare',
      title: 'Contador de visitas concurrente',
      prompt: '<b>Prompt:</b> "Implement a thread-safe service that counts page views per URL." Compará las dos respuestas.',
      a: J`@Service
public class PageViewCounter {
    private final Map<String, Long> views = new ConcurrentHashMap<>();

    public void hit(String url) {
        views.merge(url, 1L, Long::sum);
    }

    public long count(String url) {
        return views.getOrDefault(url, 0L);
    }
}`,
      b: J`@Service
public class PageViewCounter {
    private final Map<String, Long> views = new ConcurrentHashMap<>();

    public void hit(String url) {
        long current = views.getOrDefault(url, 0L);
        views.put(url, current + 1);
    }

    public long count(String url) {
        return views.get(url);
    }
}
// "ConcurrentHashMap makes every operation
//  thread-safe, so no synchronization is needed."`,
      better: 'A',
      run: 'sol',
      solCode: J`import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

public class Main {
    static final Map<String, Long> views = new ConcurrentHashMap<>();

    static void hitA(String url) { views.merge(url, 1L, Long::sum); }

    public static void main(String[] args) throws InterruptedException {
        ExecutorService pool = Executors.newFixedThreadPool(8);
        for (int i = 0; i < 100_000; i++) pool.submit(() -> hitA("/home"));
        pool.shutdown();
        pool.awaitTermination(10, TimeUnit.SECONDS);
        System.out.println("A counted: " + views.get("/home"));
        System.out.println("B count() for unknown URL: " + (views.get("/unknown") == null ? "null -> NullPointerException when unboxed" : "ok"));
    }
}`,
      out: `A counted: 100000
B count() for unknown URL: null -> NullPointerException when unboxed`,
      sol: '<p class="en">"<b>Response A is better.</b> Response B has a race condition: getOrDefault and put are each atomic, but the read-modify-write sequence is not, so concurrent hits can be lost. Its explanation is therefore incorrect. B\'s count method also throws a NullPointerException for a URL that was never visited, because it unboxes a null Long. Response A uses merge, which is atomic per key, and returns 0 for unknown URLs."</p>'
    },
    {
      t: 'review',
      title: 'Encontrá los errores en la explicación',
      prompt: '<b>Prompt:</b> "Explain the difference between HashMap and Hashtable." Leé la respuesta del modelo, marcá cada afirmación falsa y poné una nota del 1 al 5.',
      code: J`HashMap and Hashtable both store key-value pairs. The main
difference is that HashMap is synchronized, so it is safe to use
from multiple threads, while Hashtable is not. HashMap allows one
null key and multiple null values, and Hashtable allows null
values but not null keys. In modern code you should use Hashtable
for concurrent access because it is faster than ConcurrentHashMap.`,
      sol: '<p>Errores: 1) Es al revés: <b>Hashtable</b> es sincronizado y HashMap no. 2) Hashtable <b>no</b> acepta null ni como clave ni como valor. 3) Para concurrencia se recomienda {{ConcurrentHashMap}}, que escala mejor que Hashtable (que bloquea todo el mapa). Lo único correcto: ambos guardan pares clave-valor y HashMap permite una clave null y valores null. Nota razonable: <b>1 o 2 de 5</b>, porque la idea central es falsa y llevaría a escribir código con errores de concurrencia.</p><p class="en">"The response is mostly incorrect. It reverses the key difference: Hashtable is synchronized and HashMap is not. It also says Hashtable allows null values, but Hashtable rejects both null keys and null values. Finally, recommending Hashtable over ConcurrentHashMap is outdated and misleading, since ConcurrentHashMap provides better concurrency."</p>'
    },
    {
      t: 'compare',
      title: 'Buscar un usuario por email',
      prompt: '<b>Prompt:</b> "Write a JDBC method that checks whether a user with the given email exists." ¿Cuál es mejor?',
      a: J`public boolean exists(String email) throws SQLException {
    String sql = "SELECT COUNT(*) FROM users WHERE email = ?";
    try (Connection c = dataSource.getConnection();
         PreparedStatement ps = c.prepareStatement(sql)) {
        ps.setString(1, email);
        try (ResultSet rs = ps.executeQuery()) {
            rs.next();
            return rs.getLong(1) > 0;
        }
    }
}`,
      b: J`public boolean exists(String email) {
    try {
        Connection c = DriverManager.getConnection(URL, "admin", "admin123");
        ResultSet rs = c.createStatement().executeQuery(
            "SELECT * FROM users WHERE email = '" + email + "'");
        return rs.next();
    } catch (Exception e) {
        return false;
    }
}`,
      better: 'A',
      sol: '<p class="en">"<b>Response A is better.</b> Response B is vulnerable to SQL injection because it concatenates the email into the query, hardcodes database credentials, opens a new connection per call instead of using the pool, never closes the connection, statement or result set, and swallows every exception, returning false even when the database is down. Response A uses a prepared statement, try-with-resources and a pooled DataSource. Minor: A could use SELECT 1 ... LIMIT 1 or EXISTS instead of COUNT(*) to stop at the first match."</p>'
    }
  ]
});
