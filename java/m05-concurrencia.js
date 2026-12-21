// Módulo 5: Concurrencia
window.COURSE = window.COURSE || { modules: [] };
COURSE.modules.push({
  id: 'concurrencia',
  title: 'Concurrencia',
  short: 'Concurrencia',
  intro: 'Lo básico que se espera en aplicaciones enterprise: executors, condiciones de carrera, tipos atómicos, colecciones concurrentes, CompletableFuture y virtual threads de Java 21.',
  lessons: [
    {
      id: 'hilos',
      title: 'Threads, executors y futures',
      body: `
<ul>
<li>{{Runnable}}: {{void run()}}, no devuelve nada ni lanza checked. {{Callable<V>}}: {{V call() throws Exception}}.</li>
<li>{{thread.start()}} crea un hilo nuevo. {{thread.run()}} ejecuta el código en el hilo actual (error clásico).</li>
<li>En vez de crear hilos a mano, usá un {{ExecutorService}}: {{Executors.newFixedThreadPool(n)}}. {{submit}} devuelve un {{Future}}; {{future.get()}} bloquea hasta el resultado.</li>
<li>Siempre cerrá el executor ({{shutdown()}} + {{awaitTermination}}) o usá try-with-resources (ExecutorService es AutoCloseable desde Java 19). Si no, los hilos no-daemon pueden impedir que la JVM termine.</li>
<li><b>Virtual threads</b> (Java 21): {{Executors.newVirtualThreadPerTaskExecutor()}}. Hilos livianos ideales para tareas que bloquean esperando I/O (HTTP, base de datos). No aceleran cálculos de CPU.</li>
</ul>`,
      code: [
        {
          title: 'Executor con virtual threads y Futures',
          run: true,
          code: J`import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class Main {
    static int slowSquare(int n) throws InterruptedException {
        Thread.sleep(100); // simulates I/O
        return n * n;
    }

    public static void main(String[] args) throws Exception {
        long start = System.currentTimeMillis();
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<Integer>> futures = new ArrayList<>();
            for (int i = 1; i <= 5; i++) {
                int n = i; // effectively final copy for the lambda
                futures.add(executor.submit(() -> slowSquare(n)));
            }
            int sum = 0;
            for (Future<Integer> f : futures) sum += f.get();
            System.out.println("Sum: " + sum);
        } // close() waits for all tasks to finish
        long elapsed = System.currentTimeMillis() - start;
        System.out.println(elapsed < 450 ? "ran concurrently" : "ran sequentially");
    }
}`,
          out: `Sum: 55
ran concurrently`
        }
      ],
      en: [
        ['Calling run directly executes the task on the current thread; start creates a new thread.', 'Llamar a run ejecuta la tarea en el hilo actual; start crea un hilo nuevo.'],
        ['Virtual threads are a good fit for I/O-bound work, not for CPU-bound work.', 'Los virtual threads sirven para trabajo limitado por I/O, no por CPU.']
      ]
    },
    {
      id: 'carreras',
      title: 'Condiciones de carrera y sincronización',
      body: `
<p>{{count++}} no es atómico: es leer, sumar y escribir. Dos hilos pueden leer el mismo valor y perder un incremento (<i>race condition</i>).</p>
<ul>
<li>{{synchronized}} (método o bloque): exclusión mutua + visibilidad. Simple, pero bloquea.</li>
<li>{{AtomicInteger}}, {{AtomicLong}}, {{LongAdder}}: operaciones atómicas sin locks ({{incrementAndGet}}, {{compareAndSet}}).</li>
<li>{{volatile}}: garantiza <b>visibilidad</b> entre hilos (sirve para un flag de "parar"), pero <b>no atomicidad</b>. {{volatile int count; count++}} sigue teniendo carreras.</li>
<li>Colecciones: {{HashMap}} no es thread-safe. Usá {{ConcurrentHashMap}} (y sus métodos atómicos {{merge}}, {{computeIfAbsent}}), {{CopyOnWriteArrayList}} para muchas lecturas y pocas escrituras, {{BlockingQueue}} para productor/consumidor.</li>
<li><b>Deadlock:</b> dos hilos esperando el lock que tiene el otro. Se evita tomando los locks siempre en el mismo orden.</li>
<li>Los objetos inmutables son thread-safe sin hacer nada más.</li>
</ul>`,
      code: [
        {
          title: 'Contador correcto con AtomicInteger y ConcurrentHashMap',
          run: true,
          code: J`import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        AtomicInteger counter = new AtomicInteger();
        Map<String, Integer> hitsByPage = new ConcurrentHashMap<>();
        String[] pages = {"home", "cart", "home", "checkout"};

        ExecutorService pool = Executors.newFixedThreadPool(4);
        for (int i = 0; i < 1000; i++) {
            String page = pages[i % pages.length];
            pool.submit(() -> {
                counter.incrementAndGet();
                hitsByPage.merge(page, 1, Integer::sum); // atomic per key
            });
        }
        pool.shutdown();
        pool.awaitTermination(5, TimeUnit.SECONDS);

        System.out.println("Total: " + counter.get());
        System.out.println("home=" + hitsByPage.get("home") + " cart=" + hitsByPage.get("cart")
                + " checkout=" + hitsByPage.get("checkout"));
    }
}`,
          out: `Total: 1000
home=500 cart=250 checkout=250`
        }
      ],
      en: [
        ['The increment is not atomic, so two threads can overwrite each other\u2019s update.', 'El incremento no es atómico, así que dos hilos pueden pisarse la actualización.'],
        ['volatile guarantees visibility but not atomicity.', 'volatile garantiza visibilidad pero no atomicidad.']
      ]
    },
    {
      id: 'completable',
      title: 'CompletableFuture',
      body: `
<p>{{CompletableFuture}} permite componer tareas asíncronas sin bloquear en cada paso:</p>
<ul>
<li>{{supplyAsync(supplier, executor)}} arranca una tarea que devuelve valor. Pasale un executor propio para no depender del {{ForkJoinPool.commonPool()}}.</li>
<li>{{thenApply}} transforma el resultado, {{thenCompose}} encadena otra tarea asíncrona (como flatMap), {{thenCombine}} junta dos resultados independientes.</li>
<li>{{allOf(...)}} espera a varias. {{exceptionally}} y {{handle}} manejan errores.</li>
<li>{{join()}} espera el resultado y lanza excepciones unchecked ({{CompletionException}}); {{get()}} lanza checked.</li>
<li>{{orTimeout(2, SECONDS)}} y {{completeOnTimeout(valor, ...)}} evitan esperar para siempre.</li>
</ul>`,
      code: [
        {
          title: 'Dos llamadas en paralelo y combinar',
          run: true,
          code: J`import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class Main {
    static int fetchPrice(String product) { sleep(100); return 200; }
    static int fetchShipping(String zip) { sleep(100); return 15; }
    static void sleep(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }

    public static void main(String[] args) {
        try (ExecutorService io = Executors.newVirtualThreadPerTaskExecutor()) {
            CompletableFuture<Integer> price = CompletableFuture.supplyAsync(() -> fetchPrice("laptop"), io);
            CompletableFuture<Integer> shipping = CompletableFuture.supplyAsync(() -> fetchShipping("11000"), io);

            int total = price.thenCombine(shipping, Integer::sum)
                             .thenApply(t -> t * 2) // e.g. two units
                             .join();
            System.out.println("Total: " + total);

            String result = CompletableFuture.<String>supplyAsync(() -> { throw new IllegalStateException("service down"); }, io)
                .exceptionally(ex -> "fallback (" + ex.getCause().getMessage() + ")")
                .join();
            System.out.println(result);
        }
    }
}`,
          out: `Total: 430
fallback (service down)`
        }
      ],
      en: [
        ['I fire both requests in parallel and combine the results with thenCombine.', 'Lanzo las dos llamadas en paralelo y combino los resultados con thenCombine.'],
        ['I pass a dedicated executor instead of relying on the common pool.', 'Paso un executor propio en vez de depender del pool común.']
      ]
    }
  ],
  quiz: [
    {
      q: '¿{{count++}} sobre un {{int}} compartido es seguro entre hilos?',
      o: ['Sí, es una sola instrucción', 'Sí, si el campo es volatile', 'No: es leer-sumar-escribir y se pueden perder incrementos', 'Solo en Java 21'],
      a: 2,
      e: 'Hace falta {{AtomicInteger}}, {{synchronized}} o un lock. volatile no alcanza.'
    },
    {
      q: '¿Qué garantiza {{volatile}}?',
      o: ['Atomicidad de cualquier operación', 'Que todos los hilos vean el último valor escrito (visibilidad)', 'Exclusión mutua', 'Que no haya deadlocks'],
      a: 1,
      e: 'volatile evita que un hilo trabaje con una copia vieja en caché, pero no hace atómicos los read-modify-write.'
    },
    {
      q: 'Varios hilos escriben en un {{HashMap}} compartido. ¿Qué conviene?',
      o: ['Está bien así', '{{ConcurrentHashMap}}', '{{TreeMap}}', '{{LinkedHashMap}}'],
      a: 1,
      e: 'HashMap no es thread-safe: se pueden perder escrituras o corromper la estructura. ConcurrentHashMap además ofrece operaciones atómicas por clave.'
    },
    {
      q: 'Diferencia entre {{Runnable}} y {{Callable}}:',
      o: ['No hay diferencia', 'Callable devuelve un valor y puede lanzar excepciones checked', 'Runnable devuelve un Future', 'Callable solo funciona con virtual threads'],
      a: 1,
      e: '{{Runnable.run()}} es void; {{Callable.call()}} devuelve V y declara {{throws Exception}}.'
    },
    {
      q: '¿Qué imprime?',
      code: J`Thread t = new Thread(() -> System.out.println(Thread.currentThread().getName()), "worker");
t.run();`,
      o: ['{{worker}}', '{{main}}', '{{Thread-0}}', 'Nada'],
      a: 1,
      e: 'run() no crea un hilo: ejecuta la lambda en el hilo actual, que es main. Con {{t.start()}} imprimiría "worker".'
    },
    {
      q: '¿Para qué tipo de tareas convienen los virtual threads?',
      o: ['Cálculos intensivos de CPU', 'Tareas que pasan mucho tiempo bloqueadas esperando I/O', 'Código con mucho {{synchronized}} largo', 'Solo para tests'],
      a: 1,
      e: 'Mientras un virtual thread espera I/O, libera el hilo de plataforma. Para CPU no ganás nada respecto de un pool del tamaño de los núcleos.'
    },
    {
      q: 'Dos hilos: el 1 toma el lock A y espera B; el 2 toma B y espera A. Esto es:',
      o: ['Race condition', 'Deadlock', 'Starvation', 'Livelock'],
      a: 1,
      e: 'Se espera mutuamente para siempre. Se previene adquiriendo los locks siempre en el mismo orden o con {{tryLock}} y timeout.'
    }
  ],
  ex: [
    {
      t: 'bug',
      title: 'El contador pierde incrementos',
      prompt: 'Debería imprimir 20000 y casi nunca lo hace. Corregilo.',
      code: J`public class Main {
    private static int counter = 0;

    public static void main(String[] args) throws InterruptedException {
        Runnable task = () -> {
            for (int i = 0; i < 10_000; i++) counter++;
        };
        Thread t1 = new Thread(task);
        Thread t2 = new Thread(task);
        t1.start(); t2.start();
        t1.join(); t2.join();
        System.out.println("Total: " + counter);
    }
}`,
      run: 'sol',
      solCode: J`import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    private static final AtomicInteger counter = new AtomicInteger();

    public static void main(String[] args) throws InterruptedException {
        Runnable task = () -> {
            for (int i = 0; i < 10_000; i++) counter.incrementAndGet();
        };
        Thread t1 = new Thread(task);
        Thread t2 = new Thread(task);
        t1.start(); t2.start();
        t1.join(); t2.join();
        System.out.println("Total: " + counter.get());
    }
}`,
      out: 'Total: 20000',
      sol: '{{AtomicInteger.incrementAndGet()}} hace el incremento de forma atómica. Alternativa: un método {{synchronized}} para incrementar. Los {{join()}} ya estaban bien: esperan a que terminen ambos hilos antes de leer.'
    },
    {
      t: 'output',
      title: 'start vs run',
      prompt: '¿Qué imprime?',
      code: J`public class Main {
    public static void main(String[] args) throws InterruptedException {
        Thread t = new Thread(() -> System.out.println("in " + Thread.currentThread().getName()), "worker");
        t.run();
        t.start();
        t.join();
    }
}`,
      run: 'code',
      out: `in main
in worker`,
      sol: 'Primero {{run()}} ejecuta la lambda en el hilo main. Después {{start()}} crea el hilo "worker". Como run() no arrancó el hilo, start() todavía se puede llamar.'
    },
    {
      t: 'complete',
      title: 'Esperar varias llamadas y sumar',
      prompt: 'Tenés {{List<String> ids}} y un método lento {{int stock(String id)}}. Consultá todos en paralelo con CompletableFuture y devolvé la suma. Para {{["a", "bb", "ccc"]}} con {{stock = id.length() * 10}}, el resultado es 60.',
      code: J`static int totalStock(List<String> ids, ExecutorService executor) {
    // TODO
}`,
      run: 'sol',
      solCode: J`import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class Main {
    static int stock(String id) {
        try { Thread.sleep(50); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        return id.length() * 10;
    }

    static int totalStock(List<String> ids, ExecutorService executor) {
        List<CompletableFuture<Integer>> futures = ids.stream()
            .map(id -> CompletableFuture.supplyAsync(() -> stock(id), executor))
            .toList(); // collect first so all tasks start before we wait
        return futures.stream().mapToInt(CompletableFuture::join).sum();
    }

    public static void main(String[] args) {
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            System.out.println(totalStock(List.of("a", "bb", "ccc"), executor));
        }
    }
}`,
      out: '60',
      sol: 'Clave: primero crear <b>todos</b> los futures ({{toList()}}) y recién después hacer {{join}}. Si hacés {{map(supplyAsync).map(join)}} en un solo stream, como es lazy, cada tarea se lanza y se espera antes de la siguiente: queda secuencial.'
    }
  ]
});
