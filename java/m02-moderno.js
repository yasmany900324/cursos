// Módulo 2: Java moderno (generics, records, sealed, Optional, equals/hashCode)
window.COURSE = window.COURSE || { modules: [] };
COURSE.modules.push({
  id: 'moderno',
  title: 'Java moderno: generics, records, Optional',
  short: 'Java moderno',
  intro: 'Lo que se espera de alguien con "strong command of Java" hoy: Java 17 y 21, no Java 6. Generics bien usados, records, sealed types, pattern matching, Optional y el contrato equals/hashCode.',
  lessons: [
    {
      id: 'generics',
      title: 'Generics, wildcards y type erasure',
      body: `
<p>Los generics dan seguridad de tipos en compilación: {{List<String>}} no acepta un {{Integer}} y no hace falta castear al leer.</p>
<ul>
<li><b>Método genérico:</b> {{static <T> T first(List<T> list)}}.</li>
<li><b>Bounded type:</b> {{<T extends Comparable<? super T>>}} permite llamar a {{compareTo}}.</li>
<li><b>PECS — Producer Extends, Consumer Super:</b> si de la colección solo <i>leés</i> (produce valores), usá {{? extends T}}; si solo <i>escribís</i> (consume valores), usá {{? super T}}. {{Collections.copy(List<? super T> dest, List<? extends T> src)}} es el ejemplo de la JDK.</li>
<li>A una {{List<? extends Number>}} no le podés agregar nada (salvo {{null}}): el compilador no sabe si es una lista de Integer o de Double.</li>
<li><b>Invarianza:</b> {{List<Integer>}} NO es subtipo de {{List<Number>}}, aunque {{Integer}} sí lo sea de {{Number}}.</li>
<li><b>Type erasure:</b> en ejecución los tipos genéricos se borran. Por eso no existe {{new T()}}, ni {{new T[10]}}, ni {{obj instanceof List<String>}}, y no podés sobrecargar {{m(List<String>)}} y {{m(List<Integer>)}}.</li>
</ul>`,
      code: [
        {
          title: 'Método genérico acotado y PECS',
          run: true,
          code: J`import java.util.ArrayList;
import java.util.List;

public class Main {
    static <T extends Comparable<? super T>> T max(List<? extends T> items) {
        if (items.isEmpty()) throw new IllegalArgumentException("empty list");
        T best = items.get(0);
        for (T item : items) {
            if (item.compareTo(best) > 0) best = item;
        }
        return best;
    }

    // src produces T (extends), dest consumes T (super)
    static <T> void copyAll(List<? extends T> src, List<? super T> dest) {
        for (T item : src) dest.add(item);
    }

    public static void main(String[] args) {
        System.out.println(max(List.of(3, 9, 4)));
        System.out.println(max(List.of("pear", "apple", "kiwi")));

        List<Integer> ints = List.of(1, 2);
        List<Number> numbers = new ArrayList<>();
        copyAll(ints, numbers);
        numbers.add(3.5);
        System.out.println(numbers);
    }
}`,
          out: `9
pear
[1, 2, 3.5]`
        }
      ],
      en: [
        ['I use a bounded wildcard so the method accepts a list of any subtype.', 'Uso un wildcard acotado para que el método acepte una lista de cualquier subtipo.'],
        ['Because of type erasure, the generic type is not available at runtime.', 'Por el type erasure, el tipo genérico no está disponible en tiempo de ejecución.']
      ]
    },
    {
      id: 'records',
      title: 'Records, sealed, switch y pattern matching',
      body: `
<p><b>Records</b> (Java 16): clases inmutables de datos. {{record Point(int x, int y)}} genera constructor, accessors {{x()}} y {{y()}}, {{equals}}, {{hashCode}} y {{toString}} (formato {{Point[x=1, y=2]}}). Los campos son {{private final}}. Podés agregar un <i>compact constructor</i> para validar. Un record no puede extender otra clase (ya extiende {{java.lang.Record}}), pero sí implementar interfaces.</p>
<p><b>Sealed</b> (Java 17): {{sealed interface Shape permits Circle, Square}} limita quién puede implementar. Junto con records modela "una de estas opciones" y el compilador verifica que un {{switch}} cubra todos los casos sin {{default}}.</p>
<p><b>Pattern matching</b>: {{if (obj instanceof String s)}} (Java 16) y {{switch}} con patrones de tipo y de record (Java 21): {{case Circle c ->}}, {{case Square(double side) ->}}, con guardas {{when}}.</p>
<p><b>Switch expressions</b> (Java 14): devuelven valor, usan {{->}} y no tienen fall-through. Para un bloque con varias líneas se usa {{yield}}.</p>
<p>Otros: {{var}} para variables locales con tipo obvio (Java 10), <i>text blocks</i> con tres comillas (Java 15), <i>virtual threads</i> (Java 21, módulo de concurrencia).</p>`,
      code: [
        {
          title: 'Sealed + records + switch con patrones (Java 21)',
          run: true,
          code: J`public class Main {
    sealed interface Shape permits Circle, Square, Rectangle {}
    record Circle(double radius) implements Shape {}
    record Square(double side) implements Shape {}
    record Rectangle(double width, double height) implements Shape {
        Rectangle { // compact constructor: validates before fields are assigned
            if (width <= 0 || height <= 0) throw new IllegalArgumentException("sides must be positive");
        }
    }

    static String describe(Shape shape) {
        return switch (shape) { // exhaustive: no default needed
            case Circle c when c.radius() > 10 -> "big circle";
            case Circle c -> "circle r=" + c.radius();
            case Square(double side) -> "square side=" + side;
            case Rectangle r -> "rectangle " + r.width() + "x" + r.height();
        };
    }

    public static void main(String[] args) {
        System.out.println(describe(new Circle(20)));
        System.out.println(describe(new Circle(1.5)));
        System.out.println(describe(new Square(2)));
        System.out.println(new Rectangle(2, 3));
        System.out.println(new Square(2).equals(new Square(2)));
        try {
            new Rectangle(-1, 3);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}`,
          out: `big circle
circle r=1.5
square side=2.0
Rectangle[width=2.0, height=3.0]
true
sides must be positive`
        }
      ],
      en: [
        ['A record is an immutable data carrier; the compiler generates equals, hashCode and toString.', 'Un record es un contenedor de datos inmutable; el compilador genera equals, hashCode y toString.'],
        ['Since the interface is sealed, the switch is exhaustive and I do not need a default branch.', 'Como la interfaz es sealed, el switch es exhaustivo y no necesito una rama default.']
      ]
    },
    {
      id: 'optional',
      title: 'Optional sin malas prácticas',
      body: `
<p>{{Optional<T>}} expresa "puede no haber valor" en el <b>tipo de retorno</b> de un método, por ejemplo {{findByEmail}}. Evita devolver {{null}} y obliga a quien llama a decidir qué hacer.</p>
<ul>
<li>Crear: {{Optional.of(x)}} (falla con NPE si x es null), {{Optional.ofNullable(x)}}, {{Optional.empty()}}.</li>
<li>Transformar: {{map}}, {{flatMap}} (cuando la función ya devuelve Optional), {{filter}}.</li>
<li>Salir: {{orElse(valor)}}, {{orElseGet(() -> ...)}} (perezoso: solo se evalúa si está vacío), {{orElseThrow()}}, {{ifPresent}}, {{ifPresentOrElse}}.</li>
<li><b>Malas prácticas</b> que un revisor de código va a marcar: llamar {{get()}} sin comprobar, {{if (opt.isPresent()) return opt.get();}} en vez de {{map/orElse}}, usar Optional como campo o parámetro, devolver {{null}} desde un método que devuelve Optional, {{Optional<List<T>>}} (devolvé lista vacía).</li>
<li>{{orElse(expensiveCall())}} ejecuta la llamada <b>siempre</b>, aunque haya valor. Para algo costoso, {{orElseGet}}.</li>
</ul>`,
      code: [
        {
          title: 'Encadenar en vez de preguntar isPresent',
          run: true,
          code: J`import java.util.Map;
import java.util.Optional;

public class Main {
    record User(String email, String city) {}

    static final Map<String, User> USERS = Map.of(
        "ana@mail.com", new User("ana@mail.com", "Montevideo"),
        "leo@mail.com", new User("leo@mail.com", null));

    static Optional<User> findByEmail(String email) {
        return Optional.ofNullable(USERS.get(email));
    }

    static String cityOf(String email) {
        return findByEmail(email)
                .map(User::city)           // empty if city is null
                .map(String::toUpperCase)
                .orElse("UNKNOWN");
    }

    public static void main(String[] args) {
        System.out.println(cityOf("ana@mail.com"));
        System.out.println(cityOf("leo@mail.com"));
        System.out.println(cityOf("nobody@mail.com"));
        try {
            findByEmail("nobody@mail.com").orElseThrow(() -> new IllegalArgumentException("User not found"));
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}`,
          out: `MONTEVIDEO
UNKNOWN
UNKNOWN
User not found`
        }
      ],
      en: [
        ['Optional is meant for return types, not for fields or method parameters.', 'Optional está pensado para tipos de retorno, no para campos ni parámetros.'],
        ['orElse evaluates its argument eagerly, so for an expensive default I would use orElseGet.', 'orElse evalúa su argumento siempre; para un valor por defecto costoso usaría orElseGet.']
      ]
    },
    {
      id: 'equals',
      title: 'equals, hashCode, == e inmutabilidad',
      body: `
<p>{{==}} compara <b>referencias</b> (para objetos) y {{equals}} compara <b>contenido</b> (si la clase lo implementa). Con {{String}}, los literales se reutilizan desde el <i>string pool</i>, por eso {{"hi" == "hi"}} da true, pero {{new String("hi") == "hi"}} da false.</p>
<p><b>Contrato:</b> si {{a.equals(b)}} es true, entonces {{a.hashCode() == b.hashCode()}}. Si sobrescribís {{equals}} y no {{hashCode}}, {{HashSet}} y {{HashMap}} buscan en el "bucket" equivocado y no encuentran objetos iguales. equals tiene que ser reflexivo, simétrico, transitivo, consistente y {{x.equals(null)}} debe dar false.</p>
<p><b>Integer cache:</b> el autoboxing reutiliza objetos {{Integer}} entre -128 y 127. {{Integer a = 127, b = 127; a == b}} es true; con 128 es false. Siempre compará wrappers con {{equals}}.</p>
<p><b>Inmutabilidad:</b> clase {{final}}, campos {{private final}}, sin setters, copias defensivas de colecciones mutables. Los objetos inmutables son thread-safe y buenas claves de {{HashMap}}. Nunca uses como clave un objeto cuyo hashCode cambie después de insertarlo.</p>`,
      code: [
        {
          title: 'Por qué hashCode importa',
          run: true,
          code: J`import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

public class Main {
    static class BadPoint {
        final int x, y;
        BadPoint(int x, int y) { this.x = x; this.y = y; }
        @Override public boolean equals(Object o) {
            return o instanceof BadPoint p && p.x == x && p.y == y;
        }
        // hashCode NOT overridden: breaks the contract
    }

    static final class GoodPoint {
        private final int x, y;
        GoodPoint(int x, int y) { this.x = x; this.y = y; }
        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof GoodPoint p)) return false;
            return x == p.x && y == p.y;
        }
        @Override public int hashCode() { return Objects.hash(x, y); }
    }

    record RecordPoint(int x, int y) {} // equals + hashCode generated

    public static void main(String[] args) {
        Set<BadPoint> bad = new HashSet<>();
        bad.add(new BadPoint(1, 2));
        System.out.println("bad contains: " + bad.contains(new BadPoint(1, 2)));

        Set<GoodPoint> good = new HashSet<>();
        good.add(new GoodPoint(1, 2));
        System.out.println("good contains: " + good.contains(new GoodPoint(1, 2)));

        System.out.println("record contains: " + Set.of(new RecordPoint(1, 2)).contains(new RecordPoint(1, 2)));

        Integer a = 127, b = 127, c = 128, d = 128;
        System.out.println((a == b) + " " + (c == d) + " " + c.equals(d));
    }
}`,
          out: `bad contains: false
good contains: true
record contains: true
true false true`
        }
      ],
      en: [
        ['If two objects are equal according to equals, they must have the same hash code.', 'Si dos objetos son iguales según equals, tienen que tener el mismo hash code.'],
        ['Comparing Integer objects with double equals compares references, so I would use equals instead.', 'Comparar objetos Integer con == compara referencias, así que usaría equals.']
      ]
    }
  ],
  quiz: [
    {
      q: '¿Qué imprime {{System.out.println(new Point(1, 2));}} si {{record Point(int x, int y) {}}}?',
      o: ['{{Point@1b6d3586}}', '{{Point(x=1, y=2)}}', '{{Point[x=1, y=2]}}', '{{{x:1, y:2}}}'],
      a: 2,
      e: 'El toString generado de un record usa el formato {{Nombre[campo=valor, ...]}}.'
    },
    {
      q: '¿Qué imprime?',
      code: J`Integer a = 128, b = 128;
System.out.println(a == b);
System.out.println(a.equals(b));`,
      o: ['{{true}} y {{true}}', '{{false}} y {{true}}', '{{true}} y {{false}}', '{{false}} y {{false}}'],
      a: 1,
      e: 'El cache de Integer va de -128 a 127. 128 crea dos objetos distintos, así que {{==}} (referencias) da false y {{equals}} (valor) da true.'
    },
    {
      q: 'Tenés {{List<? extends Number> nums}}. ¿Qué podés hacer?',
      o: ['{{nums.add(1)}}', '{{nums.add(1.5)}}', '{{Number n = nums.get(0);}}', '{{Integer i = nums.get(0);}} sin cast'],
      a: 2,
      e: 'Con {{? extends Number}} solo podés leer como {{Number}}. No podés agregar porque el compilador no sabe el tipo exacto de la lista (PECS: producer extends).'
    },
    {
      q: '¿Qué devuelve {{Optional.ofNullable((String) null).map(String::length).orElse(0)}}?',
      o: ['Lanza NullPointerException', '{{0}}', '{{null}}', '{{Optional.empty}}'],
      a: 1,
      e: 'ofNullable(null) da un Optional vacío; map no se ejecuta y orElse devuelve 0. Con {{Optional.of(null)}} sí habría NPE.'
    },
    {
      q: '¿Cuál de estas líneas NO compila por type erasure, dentro de {{class Box<T>}}?',
      o: ['{{private T value;}}', '{{T get() { return value; }}}', '{{T create() { return new T(); }}}', '{{List<T> list = new ArrayList<>();}}'],
      a: 2,
      e: 'En ejecución T no existe, así que la JVM no sabe qué constructor llamar. La alternativa es recibir un {{Supplier<T>}} o un {{Class<T>}}.'
    },
    {
      q: 'Una clase sobrescribe {{equals}} pero no {{hashCode}}. ¿Cuál es la consecuencia típica?',
      o: ['Error de compilación', 'HashSet puede contener duplicados "iguales" y {{contains}} puede devolver false para un objeto igual', 'equals deja de funcionar', 'Ninguna, hashCode solo importa para TreeMap'],
      a: 1,
      e: 'Las colecciones hash usan primero hashCode para elegir el bucket. Con el hashCode de Object, dos objetos iguales caen en buckets distintos.'
    },
    {
      q: 'Con {{sealed interface Shape permits Circle, Square}}, un {{switch}} expression que cubre {{case Circle c}} y {{case Square s}}:',
      o: ['Necesita {{default}} igual', 'Es exhaustivo y compila sin default', 'Solo compila con {{yield}}', 'No se puede usar switch con interfaces'],
      a: 1,
      e: 'El compilador conoce todas las implementaciones permitidas, así que puede verificar que el switch las cubre todas.'
    },
    {
      q: '¿Cuál es el problema de {{repository.findById(id).orElse(createDefaultUser())}} si {{createDefaultUser()}} inserta en la base?',
      o: ['Ninguno', 'createDefaultUser() se ejecuta siempre, aunque el usuario exista', 'No compila', 'Lanza excepción si el usuario existe'],
      a: 1,
      e: 'El argumento de orElse se evalúa antes de llamar al método. Con {{orElseGet(this::createDefaultUser)}} solo se ejecuta si está vacío.'
    }
  ],
  ex: [
    {
      t: 'output',
      title: 'Strings, pool e intern',
      prompt: '¿Qué imprimen las tres líneas?',
      code: J`public class Main {
    public static void main(String[] args) {
        String s1 = "java";
        String s2 = new String("java");
        String s3 = "ja" + "va";
        System.out.println(s1 == s2);
        System.out.println(s1 == s3);
        System.out.println(s1 == s2.intern());
    }
}`,
      run: 'code',
      out: `false
true
true`,
      sol: '{{new String}} crea un objeto nuevo fuera del pool → false. {{"ja" + "va"}} son constantes, el compilador las une en {{"java"}} y usa el literal del pool → true. {{intern()}} devuelve la instancia del pool → true. En código real: siempre {{equals}}.'
    },
    {
      t: 'bug',
      title: 'El empleado "desaparece" del mapa',
      prompt: 'El {{HashMap}} no encuentra al empleado aunque es igual. Encontrá el error y corregilo de la forma más corta posible.',
      code: J`import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<Employee, String> roles = new HashMap<>();
        roles.put(new Employee("E-1", "Ana"), "Tech Lead");
        System.out.println(roles.get(new Employee("E-1", "Ana")));
    }
}

class Employee {
    private final String id;
    private final String name;
    Employee(String id, String name) { this.id = id; this.name = name; }

    @Override
    public boolean equals(Object o) {
        if (!(o instanceof Employee e)) return false;
        return id.equals(e.id) && name.equals(e.name);
    }
}`,
      run: 'sol',
      solCode: J`import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<Employee, String> roles = new HashMap<>();
        roles.put(new Employee("E-1", "Ana"), "Tech Lead");
        System.out.println(roles.get(new Employee("E-1", "Ana")));
    }
}

record Employee(String id, String name) {}`,
      out: 'Tech Lead',
      sol: 'Faltaba {{hashCode}} (el original imprime {{null}}). La forma más corta es convertir la clase en un {{record}}, que genera equals y hashCode consistentes. Si tiene que seguir siendo clase: {{@Override public int hashCode() { return Objects.hash(id, name); }}}.'
    },
    {
      t: 'complete',
      title: 'Área con switch y pattern matching',
      prompt: 'Completá {{area}} con un switch expression sobre la interfaz sellada. Debe imprimir {{6}}, {{16}} y {{Total: 22}}.',
      code: J`sealed interface Shape permits Rect, Sq {}
record Rect(int w, int h) implements Shape {}
record Sq(int side) implements Shape {}

static int area(Shape shape) {
    // TODO: switch expression, no default
}`,
      run: 'sol',
      solCode: J`import java.util.List;

public class Main {
    sealed interface Shape permits Rect, Sq {}
    record Rect(int w, int h) implements Shape {}
    record Sq(int side) implements Shape {}

    static int area(Shape shape) {
        return switch (shape) {
            case Rect(int w, int h) -> w * h;
            case Sq(int side) -> side * side;
        };
    }

    public static void main(String[] args) {
        List<Shape> shapes = List.of(new Rect(2, 3), new Sq(4));
        shapes.forEach(s -> System.out.println(area(s)));
        System.out.println("Total: " + shapes.stream().mapToInt(Main::area).sum());
    }
}`,
      out: `6
16
Total: 22`,
      sol: 'Los <i>record patterns</i> ({{case Rect(int w, int h)}}) descomponen el record directamente. Si mañana agregás {{Circle}} a {{permits}}, el switch deja de compilar hasta que lo cubras: eso es lo bueno de sealed.'
    },
    {
      t: 'complete',
      title: 'Método genérico seguro',
      prompt: 'Escribí {{static <T> List<T> lastN(List<T> list, int n)}} que devuelva los últimos {{n}} elementos (o toda la lista si tiene menos). Si {{n < 0}}, {{IllegalArgumentException}}. El resultado no debe permitir modificaciones.',
      code: J`static <T> List<T> lastN(List<T> list, int n) {
    // TODO
}`,
      run: 'sol',
      solCode: J`import java.util.List;

public class Main {
    static <T> List<T> lastN(List<T> list, int n) {
        if (n < 0) throw new IllegalArgumentException("n must be >= 0");
        int from = Math.max(0, list.size() - n);
        return List.copyOf(list.subList(from, list.size()));
    }

    public static void main(String[] args) {
        System.out.println(lastN(List.of(1, 2, 3, 4, 5), 2));
        System.out.println(lastN(List.of("a", "b"), 5));
        System.out.println(lastN(List.of("a", "b"), 0));
    }
}`,
      out: `[4, 5]
[a, b]
[]`,
      sol: '{{subList}} es una vista de la lista original; {{List.copyOf}} la convierte en una copia independiente e inmodificable. Casos borde que un revisor mira: n mayor que el tamaño, n = 0, n negativo y lista vacía.'
    }
  ]
});
