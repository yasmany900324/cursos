// Módulo 3: Colecciones, lambdas y streams
window.COURSE = window.COURSE || { modules: [] };
COURSE.modules.push({
  id: 'colecciones',
  title: 'Colecciones, lambdas y streams',
  short: 'Colecciones y streams',
  intro: 'Saber qué colección elegir y por qué, y escribir streams claros y correctos. Es uno de los temas donde más errores hay en código generado por IA: órdenes que no se garantizan, claves duplicadas en toMap, listas inmodificables.',
  lessons: [
    {
      id: 'colecciones',
      title: 'Elegir la colección correcta',
      body: `
<table class="stack"><thead><tr><th>Necesitás</th><th>Usá</th><th>Costo típico</th></tr></thead><tbody>
<tr><td>Lista con acceso por índice</td><td>{{ArrayList}}</td><td>get O(1), add al final O(1) amortizado, insertar al medio O(n)</td></tr>
<tr><td>Cola o pila</td><td>{{ArrayDeque}} (no {{Stack}} ni {{LinkedList}})</td><td>push/pop/offer/poll O(1)</td></tr>
<tr><td>Sin duplicados, sin orden</td><td>{{HashSet}}</td><td>add/contains O(1) promedio</td></tr>
<tr><td>Sin duplicados, orden de inserción</td><td>{{LinkedHashSet}}</td><td>O(1)</td></tr>
<tr><td>Ordenado</td><td>{{TreeSet}} / {{TreeMap}}</td><td>O(log n)</td></tr>
<tr><td>Clave → valor</td><td>{{HashMap}} / {{LinkedHashMap}} / {{TreeMap}}</td><td>O(1) / O(1) / O(log n)</td></tr>
<tr><td>Prioridad</td><td>{{PriorityQueue}}</td><td>offer/poll O(log n), peek O(1)</td></tr>
</tbody></table>
<ul>
<li>{{HashMap}} <b>no garantiza orden</b> de iteración. Si el resultado se imprime o compara, usá {{LinkedHashMap}} o {{TreeMap}}.</li>
<li>{{List.of}}, {{Set.of}}, {{Map.of}} son <b>inmodificables</b> y no aceptan {{null}}. {{Arrays.asList}} es de tamaño fijo: permite {{set}} pero no {{add}}/{{remove}}.</li>
<li>Borrar dentro de un for-each lanza {{ConcurrentModificationException}}: usá {{removeIf}} o un {{Iterator}} con {{it.remove()}}.</li>
<li>Métodos útiles de {{Map}}: {{getOrDefault}}, {{putIfAbsent}}, {{computeIfAbsent}}, {{merge}}.</li>
</ul>`,
      code: [
        {
          title: 'Contar palabras con merge y ordenar con TreeMap',
          run: true,
          code: J`import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        String text = "the cat and the dog and the bird";
        Map<String, Integer> counts = new TreeMap<>(); // sorted by key
        for (String word : text.split(" ")) {
            counts.merge(word, 1, Integer::sum);
        }
        System.out.println(counts);

        List<Integer> numbers = new ArrayList<>(List.of(1, 2, 3, 4, 5, 6));
        numbers.removeIf(n -> n % 2 == 0); // safe removal
        System.out.println(numbers);

        Deque<String> stack = new ArrayDeque<>();
        stack.push("a");
        stack.push("b");
        System.out.println(stack.pop() + stack.pop());
    }
}`,
          out: `{and=2, bird=1, cat=1, dog=1, the=3}
[1, 3, 5]
ba`
        }
      ],
      en: [
        ['I chose a HashMap because lookups are constant time on average.', 'Elegí un HashMap porque las búsquedas son de tiempo constante en promedio.'],
        ['HashMap does not guarantee iteration order, so I use a LinkedHashMap to keep insertion order.', 'HashMap no garantiza el orden de iteración, así que uso LinkedHashMap para mantener el orden de inserción.']
      ]
    },
    {
      id: 'lambdas',
      title: 'Lambdas, interfaces funcionales y Comparator',
      body: `
<p>Una lambda implementa una interfaz funcional. Las de {{java.util.function}} que tenés que reconocer:</p>
<table class="stack"><thead><tr><th>Interfaz</th><th>Firma</th><th>Ejemplo</th></tr></thead><tbody>
<tr><td>{{Function<T, R>}}</td><td>T → R</td><td>{{String::length}}</td></tr>
<tr><td>{{Predicate<T>}}</td><td>T → boolean</td><td>{{s -> s.isBlank()}}</td></tr>
<tr><td>{{Supplier<T>}}</td><td>() → T</td><td>{{ArrayList::new}}</td></tr>
<tr><td>{{Consumer<T>}}</td><td>T → void</td><td>{{System.out::println}}</td></tr>
<tr><td>{{BiFunction<T, U, R>}}</td><td>(T, U) → R</td><td>{{Integer::sum}}</td></tr>
<tr><td>{{UnaryOperator<T>}}</td><td>T → T</td><td>{{String::trim}}</td></tr>
</tbody></table>
<p>Una lambda solo puede usar variables locales <b>efectivamente finales</b> (que no se reasignan). Las <i>method references</i> ({{Clase::metodo}}) son una forma corta de lambda.</p>
<p>Para ordenar: {{Comparator.comparing(Person::age).thenComparing(Person::name)}}, {{.reversed()}}, {{Comparator.nullsLast(...)}}. Evitá comparators con resta ({{(a, b) -> a - b}}): con números grandes hay overflow. Usá {{Integer.compare}}.</p>`,
      code: [
        {
          title: 'Ordenar por varios criterios',
          run: true,
          code: J`import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.function.Function;
import java.util.function.Predicate;

public class Main {
    record Person(String name, int age) {}

    public static void main(String[] args) {
        List<Person> people = new ArrayList<>(List.of(
            new Person("Luis", 30), new Person("Ana", 25),
            new Person("Bea", 30), new Person("Carlos", 25)));

        people.sort(Comparator.comparingInt(Person::age).reversed()
                              .thenComparing(Person::name));
        people.forEach(p -> System.out.println(p.name() + " " + p.age()));

        Predicate<String> longName = s -> s.length() > 3;
        Function<String, String> shout = s -> s.toUpperCase() + "!";
        System.out.println(longName.test("Ana") + " " + shout.andThen(s -> s + "?").apply("hi"));
    }
}`,
          out: `Bea 30
Luis 30
Ana 25
Carlos 25
false HI!?`
        }
      ],
      en: [
        ['The lambda captures a local variable, so it must be effectively final.', 'La lambda captura una variable local, así que debe ser efectivamente final.'],
        ['I sort by age in descending order and then by name to break ties.', 'Ordeno por edad descendente y después por nombre para desempatar.']
      ]
    },
    {
      id: 'streams',
      title: 'Streams y Collectors',
      body: `
<p>Un stream es un <b>pipeline</b>: fuente → operaciones intermedias ({{filter}}, {{map}}, {{flatMap}}, {{sorted}}, {{distinct}}, {{limit}}, {{peek}}) → <b>una</b> operación terminal ({{collect}}, {{toList}}, {{forEach}}, {{reduce}}, {{count}}, {{findFirst}}, {{anyMatch}}).</p>
<ul>
<li><b>Lazy:</b> sin operación terminal no se ejecuta nada. Y se procesa elemento por elemento, no etapa por etapa: {{findFirst}} corta apenas encuentra uno.</li>
<li>Un stream <b>no se puede reutilizar</b>: la segunda operación terminal lanza {{IllegalStateException}}.</li>
<li>{{stream.toList()}} (Java 16) devuelve lista inmodificable; {{Collectors.toList()}} hoy devuelve ArrayList pero no está garantizado.</li>
<li>{{Collectors.toMap}} lanza {{IllegalStateException}} con claves duplicadas, salvo que pases una función de merge.</li>
<li>{{groupingBy}} devuelve un {{HashMap}}: si el orden importa, pasá {{TreeMap::new}}. Colectores de abajo: {{counting()}}, {{summingInt}}, {{averagingDouble}}, {{mapping}}.</li>
<li>Los streams primitivos ({{IntStream}}, {{mapToInt}}) evitan boxing y tienen {{sum}}, {{average}}, {{max}}.</li>
<li>Las lambdas de un stream no deberían modificar estado externo (efectos secundarios). Y {{parallelStream}} no es gratis: solo conviene con mucho trabajo por elemento.</li>
</ul>`,
      code: [
        {
          title: 'Agrupar pedidos por cliente',
          run: true,
          code: J`import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

public class Main {
    record Order(String customer, String product, int amount) {}

    public static void main(String[] args) {
        List<Order> orders = List.of(
            new Order("ana", "laptop", 1200),
            new Order("leo", "mouse", 25),
            new Order("ana", "monitor", 300),
            new Order("leo", "keyboard", 75),
            new Order("sol", "mouse", 25));

        Map<String, Integer> totalByCustomer = orders.stream()
            .collect(Collectors.groupingBy(Order::customer, TreeMap::new,
                     Collectors.summingInt(Order::amount)));
        System.out.println(totalByCustomer);

        List<String> bigSpenders = totalByCustomer.entrySet().stream()
            .filter(e -> e.getValue() > 100)
            .map(Map.Entry::getKey)
            .toList();
        System.out.println(bigSpenders);

        Map<String, Long> productCount = orders.stream()
            .collect(Collectors.groupingBy(Order::product, TreeMap::new, Collectors.counting()));
        System.out.println(productCount);

        String products = orders.stream().map(Order::product).distinct().sorted()
            .collect(Collectors.joining(", ", "[", "]"));
        System.out.println(products);
    }
}`,
          out: `{ana=1500, leo=100, sol=25}
[ana]
{keyboard=1, laptop=1, monitor=1, mouse=2}
[keyboard, laptop, monitor, mouse]`
        }
      ],
      en: [
        ['Streams are lazy: intermediate operations run only when a terminal operation is invoked.', 'Los streams son perezosos: las operaciones intermedias corren solo cuando se invoca una terminal.'],
        ['toMap throws an exception on duplicate keys, so I pass a merge function.', 'toMap lanza una excepción con claves duplicadas, así que paso una función de merge.']
      ]
    }
  ],
  quiz: [
    {
      q: '¿Qué pasa al ejecutar este código?',
      code: J`List<Integer> list = new ArrayList<>(List.of(1, 2, 3, 4));
for (Integer n : list) {
    if (n == 2) list.remove(n);
}`,
      o: ['Queda {{[1, 3, 4]}}', 'Lanza {{ConcurrentModificationException}}', 'Lanza {{IndexOutOfBoundsException}}', 'No compila'],
      a: 1,
      e: 'Modificar la lista estructuralmente mientras la recorre un iterador hace que el siguiente {{next()}} lance ConcurrentModificationException. Solución: {{list.removeIf(n -> n == 2)}}.'
    },
    {
      q: '¿Qué imprime esta línea?',
      code: J`Stream.of(1, 2, 3).peek(System.out::print).map(x -> x * 2);`,
      o: ['{{123}}', '{{246}}', 'Nada', '{{123246}}'],
      a: 2,
      e: 'No hay operación terminal, así que el pipeline nunca se ejecuta. peek y map son intermedias.'
    },
    {
      q: '{{List<Integer> nums = List.of(1, 2); nums.add(3);}}',
      o: ['nums queda {{[1, 2, 3]}}', '{{UnsupportedOperationException}}', '{{IllegalStateException}}', 'Error de compilación'],
      a: 1,
      e: 'List.of crea una lista inmodificable. Compila porque el tipo es List, pero falla en ejecución.'
    },
    {
      q: '¿Qué Map mantiene el orden de inserción?',
      o: ['{{HashMap}}', '{{TreeMap}}', '{{LinkedHashMap}}', '{{Hashtable}}'],
      a: 2,
      e: 'LinkedHashMap mantiene una lista doblemente enlazada de entradas. TreeMap ordena por clave; HashMap no garantiza orden.'
    },
    {
      q: '{{people.stream().collect(Collectors.toMap(Person::city, Person::name))}} con dos personas de la misma ciudad:',
      o: ['Se queda con el último', 'Se queda con el primero', 'Lanza {{IllegalStateException}} (Duplicate key)', 'Junta los nombres en una lista'],
      a: 2,
      e: 'Para resolverlo: {{toMap(Person::city, Person::name, (a, b) -> a + ", " + b)}}, o {{groupingBy(Person::city, mapping(Person::name, toList()))}}.'
    },
    {
      q: '¿Qué pasa si llamás dos operaciones terminales sobre el mismo objeto Stream?',
      o: ['La segunda devuelve vacío', 'La segunda lanza {{IllegalStateException}}', 'Funciona igual', 'No compila'],
      a: 1,
      e: '"stream has already been operated upon or closed". Si necesitás recorrer dos veces, creá otro stream desde la fuente o usá un {{Supplier<Stream<T>>}}.'
    },
    {
      q: '¿Por qué no compila esto?',
      code: J`int count = 0;
list.forEach(x -> count++);`,
      o: ['forEach no acepta lambdas', 'Una lambda no puede modificar una variable local capturada (debe ser efectivamente final)', 'count debería ser Integer', 'Falta un return'],
      a: 1,
      e: 'Para contar, usá {{list.size()}}, {{stream().count()}} o un {{AtomicInteger}} si de verdad hace falta.'
    },
    {
      q: '¿Cuál es el costo promedio de {{get}} en un HashMap y en un TreeMap?',
      o: ['O(1) y O(1)', 'O(1) y O(log n)', 'O(log n) y O(1)', 'O(n) y O(log n)'],
      a: 1,
      e: 'HashMap es O(1) promedio (peor caso O(log n) desde Java 8 gracias a los buckets en árbol). TreeMap es un árbol rojo-negro: O(log n).'
    }
  ],
  ex: [
    {
      t: 'output',
      title: 'Laziness y cortocircuito',
      prompt: '¿Qué imprime? Fijate en el orden y en cuántos elementos se procesan.',
      code: J`import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        String result = Stream.of("a", "b", "c")
            .filter(s -> { System.out.print("f" + s + " "); return !s.equals("a"); })
            .map(s -> { System.out.print("m" + s + " "); return s.toUpperCase(); })
            .findFirst()
            .orElse("none");
        System.out.println();
        System.out.println(result);
    }
}`,
      run: 'code',
      out: `fa fb mb
B`,
      sol: 'Cada elemento atraviesa todo el pipeline antes del siguiente. "a" no pasa el filtro; "b" pasa, se mapea y {{findFirst}} corta, así que "c" nunca se procesa.'
    },
    {
      t: 'bug',
      title: 'Borrar mientras se recorre',
      prompt: 'Este método debería quitar los pedidos cancelados, pero explota. Corregilo.',
      code: J`static void removeCancelled(List<String> statuses) {
    for (String status : statuses) {
        if (status.equals("CANCELLED")) {
            statuses.remove(status);
        }
    }
}`,
      run: 'sol',
      solCode: J`import java.util.ArrayList;
import java.util.List;

public class Main {
    static void removeCancelled(List<String> statuses) {
        statuses.removeIf("CANCELLED"::equals);
    }

    public static void main(String[] args) {
        List<String> statuses = new ArrayList<>(List.of("PAID", "CANCELLED", "SHIPPED", "CANCELLED"));
        removeCancelled(statuses);
        System.out.println(statuses);
    }
}`,
      out: '[PAID, SHIPPED]',
      sol: '{{removeIf}} borra de forma segura. Detalle extra: {{"CANCELLED"::equals}} (o {{"CANCELLED".equals(status)}}) evita NullPointerException si algún elemento es null, cosa que {{status.equals("CANCELLED")}} no evita.'
    },
    {
      t: 'complete',
      title: 'Las palabras más frecuentes',
      prompt: 'Escribí {{topWords(String text, int n)}}: devuelve las {{n}} palabras más frecuentes (en minúsculas), ordenadas por frecuencia descendente y, si empatan, alfabéticamente. Para {{"To be or not to be that is the question", 3}} debe dar {{[be, to, is]}}.',
      code: J`static List<String> topWords(String text, int n) {
    // TODO: usá streams
}`,
      run: 'sol',
      solCode: J`import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

public class Main {
    static List<String> topWords(String text, int n) {
        Map<String, Long> counts = Arrays.stream(text.toLowerCase().split(" "))
            .filter(w -> !w.isBlank())
            .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));

        return counts.entrySet().stream()
            .sorted(Map.Entry.<String, Long>comparingByValue().reversed()
                    .thenComparing(Map.Entry.comparingByKey()))
            .limit(n)
            .map(Map.Entry::getKey)
            .toList();
    }

    public static void main(String[] args) {
        System.out.println(topWords("To be or not to be that is the question", 3));
    }
}`,
      out: '[be, to, is]',
      sol: 'Pasos: normalizar a minúsculas, contar con {{groupingBy + counting}}, ordenar por valor descendente y por clave ascendente, {{limit}}. Notá el <i>type witness</i> {{Map.Entry.<String, Long>comparingByValue()}}: sin él, {{reversed()}} no puede inferir los tipos.'
    },
    {
      t: 'complete',
      title: 'Separar pares e impares',
      prompt: 'Con un solo {{collect}}, separá {{List.of(1, 2, 3, 4, 5, 6)}} en pares e impares y obtené la suma de cada grupo. Debe imprimir {{{false=9, true=12}}}.',
      code: J`Map<Boolean, Integer> sums = numbers.stream()
    .collect(/* TODO */);`,
      run: 'sol',
      solCode: J`import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public class Main {
    public static void main(String[] args) {
        List<Integer> numbers = List.of(1, 2, 3, 4, 5, 6);
        Map<Boolean, Integer> sums = numbers.stream()
            .collect(Collectors.partitioningBy(n -> n % 2 == 0,
                     Collectors.summingInt(Integer::intValue)));
        System.out.println(sums);
    }
}`,
      out: '{false=9, true=12}',
      sol: '{{partitioningBy}} siempre devuelve un mapa con las dos claves ({{false}} y {{true}}), aunque una quede vacía. Con un colector de abajo ({{summingInt}}) agregás cada grupo.'
    }
  ]
});
