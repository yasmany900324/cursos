// Módulo 11: Explicar tu código en inglés
window.COURSE = window.COURSE || { modules: [] };
COURSE.modules.push({
  id: 'ingles',
  title: 'Explicar tu razonamiento en inglés',
  short: 'Inglés técnico',
  intro: 'En entrevistas, revisiones de código y equipos internacionales vas a tener que explicar tu código hablando en inglés. No hace falta un inglés perfecto: hace falta una estructura clara y el vocabulario técnico bien pronunciado. Tocá "Escuchar" para oír cada frase.',
  lessons: [
    {
      id: 'estructura',
      title: 'Una estructura para cualquier respuesta',
      body: `
<p>Cuando te pregunten algo o tengas que explicar código, seguí siempre los mismos cinco pasos. Te da tiempo para pensar y suena profesional:</p>
<ol>
<li><b>Restate:</b> repetí el problema con tus palabras. <i>"So the goal is to..."</i></li>
<li><b>Approach:</b> la idea en una frase. <i>"My approach is to..."</i></li>
<li><b>Walk through:</b> recorré el código o el ejemplo. <i>"First..., then..., finally..."</i></li>
<li><b>Complexity and trade-offs:</b> <i>"This runs in O(n) time and O(1) extra space. The trade-off is..."</i></li>
<li><b>Edge cases and tests:</b> <i>"I would test an empty list, duplicates and very large values."</i></li>
</ol>
<p>Si te quedás en blanco: <i>"Let me think about that for a second."</i> Si no sabés algo: <i>"I'm not completely sure, but my understanding is..."</i>. Es mucho mejor que inventar.</p>
<p>Consejos para el video: hablá un poco más lento que en español, frases cortas, y nombrá las cosas por su nombre técnico (hash map, prepared statement, transaction).</p>`,
      code: [],
      en: [
        ['So the goal is to return the second largest distinct value, or throw an exception if there is none.', 'Entonces el objetivo es devolver el segundo mayor valor distinto, o lanzar una excepción si no existe.'],
        ['My approach is to scan the array once while keeping track of the two largest values.', 'Mi enfoque es recorrer el array una vez guardando los dos valores más grandes.'],
        ['This runs in linear time and constant extra space.', 'Esto corre en tiempo lineal y espacio extra constante.'],
        ['The trade-off is readability versus performance.', 'El trade-off es legibilidad contra rendimiento.'],
        ['Let me think about that for a second.', 'Dejame pensarlo un segundo.'],
        ['I\u2019m not completely sure, but my understanding is that...', 'No estoy del todo seguro, pero entiendo que...'],
        ['Could you clarify whether the input can contain null values?', '¿Podrías aclarar si la entrada puede tener valores null?']
      ]
    },
    {
      id: 'frases',
      title: 'Frases para revisar y justificar código',
      body: `
<p>Estas frases sirven tanto para hablar como para escribir justificaciones. Escuchalas y repetilas en voz alta.</p>`,
      code: [],
      en: [
        ['This method has a bug when the list is empty: it throws an exception instead of returning zero.', 'Este método tiene un bug cuando la lista está vacía: lanza una excepción en vez de devolver cero.'],
        ['The code does not compile because the checked exception is not handled inside the lambda.', 'El código no compila porque la excepción checked no se maneja dentro de la lambda.'],
        ['I would extract this logic into a separate service to keep the controller thin.', 'Extraería esta lógica a un servicio aparte para que el controlador quede liviano.'],
        ['This is not thread-safe, because the read and the write are two separate operations.', 'Esto no es thread-safe, porque la lectura y la escritura son dos operaciones separadas.'],
        ['I would replace the field injection with constructor injection.', 'Reemplazaría la inyección por campo con inyección por constructor.'],
        ['This query causes the N plus one problem; a fetch join would load everything at once.', 'Esta consulta causa el problema N+1; un fetch join cargaría todo de una vez.'],
        ['The response is correct, but it is more verbose than necessary.', 'La respuesta es correcta, pero es más larga de lo necesario.'],
        ['Both solutions work, but I prefer the second one because it is easier to test.', 'Las dos soluciones funcionan, pero prefiero la segunda porque es más fácil de testear.']
      ]
    },
    {
      id: 'pronunciacion',
      title: 'Pronunciación de términos técnicos',
      body: `
<p>Errores típicos de hispanohablantes con palabras que vas a decir sí o sí. Tocá "Escuchar" en cada una.</p>
<table class="stack"><thead><tr><th>Término</th><th>Suena aproximadamente</th><th>Ojo con</th></tr></thead><tbody>
<tr><td>queue</td><td>"kiú"</td><td>no "kúe"</td></tr>
<tr><td>cache</td><td>"kash"</td><td>no "káche"</td></tr>
<tr><td>null</td><td>"nal"</td><td>no "nul"</td></tr>
<tr><td>enum</td><td>"í-nam"</td><td>no "enúm"</td></tr>
<tr><td>char</td><td>"char" (como "charla")</td><td>también se dice "car"</td></tr>
<tr><td>width / height</td><td>"uidz" / "jait"</td><td>la "h" de height suena como j suave</td></tr>
<tr><td>SQL</td><td>"es-kiu-el" o "síquel"</td><td>las dos se aceptan</td></tr>
<tr><td>JSON</td><td>"yéi-son"</td><td></td></tr>
<tr><td>Hibernate</td><td>"jái-ber-neit"</td><td></td></tr>
<tr><td>thread</td><td>"zred"</td><td>la "th" con la lengua entre los dientes</td></tr>
<tr><td>throw / throws</td><td>"zrou" / "zrouz"</td><td></td></tr>
<tr><td>O(n log n)</td><td>"o of en log en"</td><td>se lee "big O of n log n"</td></tr>
</tbody></table>`,
      code: [],
      en: [
        ['queue', 'cola'],
        ['cache', 'caché'],
        ['null pointer exception', 'NullPointerException'],
        ['enum', 'enumeración'],
        ['thread-safe', 'seguro entre hilos'],
        ['Hibernate', 'Hibernate'],
        ['big O of n log n', 'O(n log n)'],
        ['It throws an illegal argument exception.', 'Lanza una IllegalArgumentException.']
      ]
    }
  ],
  quiz: [
    {
      q: 'No sabés la respuesta a una pregunta técnica. ¿Qué es mejor decir?',
      o: ['Inventar algo con seguridad', '"I\'m not completely sure, but my understanding is..." y razonar en voz alta', 'Quedarse callado', 'Cambiar de tema'],
      a: 1,
      e: 'Mostrar el razonamiento vale más que adivinar. Evaluadores humanos y automáticos castigan las afirmaciones falsas.'
    },
    {
      q: '¿Cómo se lee {{O(n log n)}} en inglés?',
      o: ['"o en log en"', '"big O of n log n"', '"order n per log"', '"n logarithm o"'],
      a: 1,
      e: 'También se escucha "O of n log n". Para O(1): "constant time"; O(n): "linear time".'
    },
    {
      q: '¿Cuál es el orden recomendado para explicar una solución?',
      o: ['Código → complejidad → problema', 'Restate → approach → walk through → complexity → edge cases', 'Edge cases → código', 'Solo el código'],
      a: 1,
      e: 'Empezar repitiendo el problema confirma que entendiste y te da unos segundos para ordenar las ideas.'
    },
    {
      q: '¿Qué frase es más precisa para una justificación?',
      o: ['"The code is bad."', '"It doesn\'t work well."', '"It throws a NullPointerException when the email is null, because it calls trim() before checking."', '"Maybe there is a problem."'],
      a: 2,
      e: 'Concreto: qué pasa, con qué entrada y por qué.'
    }
  ],
  ex: [
    {
      t: 'english',
      title: 'Práctica 1: interfaz vs clase abstracta',
      prompt: '<i>"What is the difference between an interface and an abstract class, and when would you use each?"</i> Respondé en voz alta (45–60 s) y después compará.',
      sol: '<p class="en">"An interface defines a contract: what a type can do. A class can implement many interfaces, and since Java 8 interfaces can have default methods, but they cannot hold instance state. An abstract class can have fields, constructors and partially implemented behavior, but a class can only extend one. I usually start with an interface, because it keeps the design flexible and easy to mock in tests. I add an abstract class when several implementations share real state or logic, for example a base class that implements the interface and handles common validation."</p>'
    },
    {
      t: 'english',
      title: 'Práctica 2: el problema N+1',
      prompt: '<i>"What is the N+1 problem in JPA and how do you fix it?"</i>',
      sol: '<p class="en">"The N plus one problem happens when you load a list of entities with one query, and then access a lazy relationship for each of them, so Hibernate runs one extra query per entity. With a hundred orders, that is a hundred and one queries. I detect it by enabling SQL logging or with tests that count queries. To fix it, I use a fetch join in JPQL or an entity graph, so the related data is loaded in a single query. For read-only screens, projecting directly into a DTO is even better."</p>'
    },
    {
      t: 'english',
      title: 'Práctica 3: @Transactional',
      prompt: '<i>"How does @Transactional work in Spring, and when does it not work?"</i>',
      sol: '<p class="en">"Spring wraps the bean in a proxy. When another bean calls a transactional method, the proxy opens a transaction, runs the method, and commits, or rolls back if a runtime exception is thrown. By default, checked exceptions do not trigger a rollback unless I configure rollbackFor. It does not work with self-invocation, when a method calls another annotated method on the same object, because the call does not go through the proxy. It also has no effect on private methods."</p>'
    },
    {
      t: 'english',
      title: 'Práctica 4: thread safety',
      prompt: '<i>"How would you make a counter thread-safe in Java?"</i>',
      sol: '<p class="en">"The problem is that count plus plus is not atomic: it reads, adds and writes, so two threads can lose an update. For a single counter I would use an AtomicInteger or a LongAdder if there is a lot of contention. For counters per key I would use a ConcurrentHashMap with the merge method, which is atomic per key. A synchronized method also works, but it blocks other threads. Making the field volatile is not enough, because volatile only guarantees visibility, not atomicity."</p>'
    },
    {
      t: 'english',
      title: 'Práctica 5: diseñar un endpoint REST',
      prompt: '<i>"Walk me through how you would design an endpoint to create an order."</i>',
      sol: '<p class="en">"I would expose POST /api/orders that receives a request DTO with the customer id and the items, validated with Bean Validation. The controller only delegates to an order service. The service runs in a transaction: it checks stock, decreases it, and saves the order, so everything commits or rolls back together. If it succeeds, I return 201 Created with a Location header. Validation errors return 400, a missing product returns 404, and not enough stock returns 409, all as ProblemDetail responses from a controller advice. Since POST is not idempotent, I would accept an idempotency key header so clients can retry safely."</p>'
    },
    {
      t: 'english',
      title: 'Práctica 6: presentarte',
      prompt: '<i>"Tell me about your experience with Java."</i> Adaptá el modelo a tu experiencia real.',
      sol: '<p class="en">"I\'m a full stack developer and I\'ve been working professionally since 2016. On the back end I mainly work with Java and Spring Boot, building REST APIs, integrating with relational databases through JPA and JDBC, and connecting with external services. I care about clean design, testing with JUnit and Mockito, and writing code that other people can maintain. Lately I\'ve also been reviewing and improving AI-generated code, which is a good fit for this kind of work."</p><p>Es un modelo: cambiá los detalles para que todo lo que digas sea cierto sobre vos.</p>'
    }
  ]
});
