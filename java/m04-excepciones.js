// Módulo 4: Excepciones y recursos
window.COURSE = window.COURSE || { modules: [] };
COURSE.modules.push({
  id: 'excepciones',
  title: 'Excepciones y manejo de recursos',
  short: 'Excepciones',
  intro: 'Checked vs unchecked, try-with-resources, excepciones propias y los errores que un revisor de código detecta enseguida: tragarse excepciones, perder la causa, capturar Exception sin motivo.',
  lessons: [
    {
      id: 'jerarquia',
      title: 'Jerarquía: checked vs unchecked',
      body: `
<p>{{Throwable}} tiene dos ramas: {{Error}} (problemas de la JVM como {{OutOfMemoryError}}; no se capturan) y {{Exception}}. Dentro de Exception, {{RuntimeException}} y sus hijas son <b>unchecked</b>; el resto son <b>checked</b>.</p>
<ul>
<li><b>Checked</b> ({{IOException}}, {{SQLException}}, {{InterruptedException}}): el compilador obliga a capturarlas o declararlas con {{throws}}. Representan fallas externas recuperables.</li>
<li><b>Unchecked</b> ({{NullPointerException}}, {{IllegalArgumentException}}, {{IllegalStateException}}, {{IndexOutOfBoundsException}}): suelen ser errores de programación o de validación.</li>
<li>Los {{catch}} van del más específico al más general. Un {{catch (IOException e)}} después de {{catch (Exception e)}} no compila (inalcanzable).</li>
<li>Multi-catch: {{catch (IOException | SQLException e)}}.</li>
<li>{{finally}} se ejecuta siempre (salvo {{System.exit}} o que muera la JVM). Nunca pongas {{return}} en finally: pisa el valor y oculta excepciones.</li>
</ul>`,
      code: [
        {
          title: 'finally y el valor de retorno',
          run: true,
          code: J`public class Main {
    static int f() {
        int x = 1;
        try {
            return x;          // the value 1 is saved here
        } finally {
            x = 99;            // does not change the returned value
            System.out.println("finally runs");
        }
    }

    @SuppressWarnings("finally")
    static int g() {
        try {
            throw new RuntimeException("lost!");
        } finally {
            return 2;          // BAD: swallows the exception
        }
    }

    public static void main(String[] args) {
        System.out.println(f());
        System.out.println(g());
    }
}`,
          out: `finally runs
1
2`
        }
      ],
      en: [
        ['Checked exceptions must be either caught or declared in the method signature.', 'Las excepciones checked se deben capturar o declarar en la firma del método.'],
        ['Returning from a finally block is a bad practice because it hides the original exception.', 'Hacer return dentro de finally es mala práctica porque oculta la excepción original.']
      ]
    },
    {
      id: 'recursos',
      title: 'try-with-resources',
      body: `
<p>Todo lo que implementa {{AutoCloseable}} (streams de archivos, {{Connection}}, {{PreparedStatement}}, {{ResultSet}}, {{HttpClient}} desde Java 21) se abre en el paréntesis del {{try}} y se cierra solo, aunque haya excepción.</p>
<ul>
<li>Los recursos se cierran en <b>orden inverso</b> al que se abrieron.</li>
<li>Si el cuerpo lanza una excepción y {{close()}} también, la del cuerpo es la principal y la del close queda en {{getSuppressed()}}. Con el viejo try/finally la del close pisaba a la importante.</li>
<li>Desde Java 9 podés usar una variable efectivamente final ya declarada: {{try (reader) { ... }}}.</li>
</ul>`,
      code: [
        {
          title: 'Orden de cierre y excepciones suprimidas',
          run: true,
          code: J`public class Main {
    static class Resource implements AutoCloseable {
        private final String name;
        private final boolean failOnClose;
        Resource(String name, boolean failOnClose) {
            this.name = name;
            this.failOnClose = failOnClose;
            System.out.println("open " + name);
        }
        @Override public void close() {
            System.out.println("close " + name);
            if (failOnClose) throw new IllegalStateException("close failed: " + name);
        }
    }

    public static void main(String[] args) {
        try (Resource a = new Resource("A", false); Resource b = new Resource("B", true)) {
            System.out.println("body");
            throw new RuntimeException("body failed");
        } catch (RuntimeException e) {
            System.out.println("caught: " + e.getMessage());
            for (Throwable s : e.getSuppressed()) {
                System.out.println("suppressed: " + s.getMessage());
            }
        }
    }
}`,
          out: `open A
open B
body
close B
close A
caught: body failed
suppressed: close failed: B`
        }
      ],
      en: [
        ['try-with-resources guarantees the connection is closed even if an exception is thrown.', 'try-with-resources garantiza que la conexión se cierre aunque se lance una excepción.'],
        ['Resources are closed in reverse order of declaration.', 'Los recursos se cierran en orden inverso a su declaración.']
      ]
    },
    {
      id: 'buenas',
      title: 'Excepciones propias y buenas prácticas',
      body: `
<ul>
<li><b>No tragues excepciones:</b> un {{catch (Exception e) {}}} vacío esconde fallas. Como mínimo, loguear con contexto y relanzar o manejar.</li>
<li><b>Conservá la causa:</b> {{throw new OrderException("Could not save order " + id, e);}}. Sin la {{e}} se pierde el stack trace original.</li>
<li>Capturá lo específico, en la capa que puede hacer algo útil. Capturar {{Exception}} en todos lados es un olor de código.</li>
<li>Excepciones propias: extendé {{RuntimeException}} para errores de negocio que no se pueden recuperar en el punto de llamada (lo habitual en Spring), o {{Exception}} si querés obligar a manejarlas.</li>
<li>No uses excepciones para el flujo normal (por ejemplo para salir de un loop).</li>
<li>{{InterruptedException}}: si la capturás y no la relanzás, restaurá el flag con {{Thread.currentThread().interrupt()}}.</li>
<li>Validá temprano ("fail fast"): {{Objects.requireNonNull(order, "order must not be null")}}.</li>
</ul>`,
      code: [
        {
          title: 'Excepción de negocio con causa',
          run: true,
          code: J`import java.util.Objects;

public class Main {
    static class PaymentException extends RuntimeException {
        PaymentException(String message, Throwable cause) { super(message, cause); }
    }

    static class GatewayClient {
        void charge(String orderId, long amount) throws java.io.IOException {
            throw new java.io.IOException("connection timed out");
        }
    }

    static void pay(GatewayClient client, String orderId, long amount) {
        Objects.requireNonNull(orderId, "orderId must not be null");
        try {
            client.charge(orderId, amount);
        } catch (java.io.IOException e) {
            throw new PaymentException("Payment failed for order " + orderId, e); // keep the cause
        }
    }

    public static void main(String[] args) {
        try {
            pay(new GatewayClient(), "A-17", 500);
        } catch (PaymentException e) {
            System.out.println(e.getMessage());
            System.out.println("cause: " + e.getCause().getMessage());
        }
        try {
            pay(new GatewayClient(), null, 500);
        } catch (NullPointerException e) {
            System.out.println(e.getMessage());
        }
    }
}`,
          out: `Payment failed for order A-17
cause: connection timed out
orderId must not be null`
        }
      ],
      en: [
        ['I wrap the low-level exception in a domain exception and keep the original as the cause.', 'Envuelvo la excepción de bajo nivel en una de dominio y conservo la original como causa.'],
        ['Swallowing the exception here would hide the failure from the caller.', 'Tragarse la excepción acá le ocultaría la falla a quien llama.']
      ]
    }
  ],
  quiz: [
    {
      q: '¿Cuál de estas es una excepción <b>checked</b>?',
      o: ['{{NullPointerException}}', '{{IllegalArgumentException}}', '{{IOException}}', '{{ArithmeticException}}'],
      a: 2,
      e: 'IOException extiende Exception sin pasar por RuntimeException, así que es checked. Las otras tres son RuntimeException.'
    },
    {
      q: '¿Qué devuelve {{m()}}?',
      code: J`static int m() {
    try { return 1; }
    finally { return 2; }
}`,
      o: ['1', '2', 'No compila', 'Lanza excepción'],
      a: 1,
      e: 'El return del finally pisa al del try. Compila (con warning), pero es una mala práctica.'
    },
    {
      q: 'En {{try (A a = new A(); B b = new B()) { ... }}}, ¿en qué orden se cierran?',
      o: ['A y después B', 'B y después A', 'En paralelo', 'Depende del GC'],
      a: 1,
      e: 'Orden inverso a la apertura: B depende posiblemente de A, así que se cierra primero.'
    },
    {
      q: '¿Qué pasa con este código?',
      code: J`try {
    readFile();
} catch (Exception e) {
    log(e);
} catch (IOException e) {
    retry();
}`,
      o: ['Compila; el segundo catch nunca se usa', 'Error de compilación: el segundo catch es inalcanzable', 'Compila y usa el más específico', 'Error en ejecución'],
      a: 1,
      e: 'IOException ya está cubierta por Exception, así que el compilador marca el bloque como inalcanzable. Hay que invertir el orden.'
    },
    {
      q: 'El cuerpo de un try-with-resources lanza X y luego {{close()}} lanza Y. ¿Qué recibe el catch?',
      o: ['Y, con X perdida', 'X, con Y en {{getSuppressed()}}', 'Y, con X como causa', 'Las dos por separado'],
      a: 1,
      e: 'La excepción principal es la del cuerpo; la del cierre se adjunta como suprimida.'
    },
    {
      q: '¿Cuál es el principal problema de {{catch (SQLException e) { throw new RuntimeException("DB error"); }}}?',
      o: ['RuntimeException no se puede lanzar desde un catch', 'Se pierde la causa original y su stack trace', 'Debería ser checked', 'Ninguno'],
      a: 1,
      e: 'Falta pasar {{e}} como causa: {{new RuntimeException("DB error", e)}}. Sin ella, depurar en producción es muy difícil.'
    }
  ],
  ex: [
    {
      t: 'output',
      title: 'try, catch y finally',
      prompt: '¿Qué imprime?',
      code: J`public class Main {
    static String run(int n) {
        StringBuilder sb = new StringBuilder();
        try {
            sb.append("t");
            if (n == 0) throw new IllegalArgumentException();
            sb.append("o");
        } catch (IllegalArgumentException e) {
            sb.append("c");
        } finally {
            sb.append("f");
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        System.out.println(run(1) + " " + run(0));
    }
}`,
      run: 'code',
      out: 'tof tcf',
      sol: 'Con n=1 no hay excepción: try completo + finally. Con n=0 el try corta antes de "o", pasa por el catch y después por finally.'
    },
    {
      t: 'bug',
      title: 'Recurso que nunca se cierra',
      prompt: 'Si {{readLine()}} falla, el reader queda abierto. Reescribilo con try-with-resources y sin tragar la excepción.',
      code: J`static String firstLine(Reader source) {
    try {
        BufferedReader reader = new BufferedReader(source);
        String line = reader.readLine();
        reader.close();
        return line;
    } catch (IOException e) {
        return null;
    }
}`,
      run: 'sol',
      solCode: J`import java.io.BufferedReader;
import java.io.IOException;
import java.io.Reader;
import java.io.StringReader;
import java.io.UncheckedIOException;

public class Main {
    static String firstLine(Reader source) {
        try (BufferedReader reader = new BufferedReader(source)) {
            return reader.readLine();
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read first line", e);
        }
    }

    public static void main(String[] args) {
        System.out.println(firstLine(new StringReader("hello" + System.lineSeparator() + "world")));
    }
}`,
      out: 'hello',
      sol: 'try-with-resources cierra el reader en cualquier caso. Devolver {{null}} en el catch escondía el error; {{UncheckedIOException}} (o tu excepción propia) lo hace visible y conserva la causa.'
    },
    {
      t: 'complete',
      title: 'Transferencia con excepción checked propia',
      prompt: 'Creá {{InsufficientFundsException}} (checked) con el faltante como dato, y {{transfer(Account from, Account to, long amount)}} que la lance cuando no alcanza el saldo. Las dos cuentas no deben cambiar si falla.',
      code: J`class InsufficientFundsException extends Exception {
    // TODO
}

static void transfer(Account from, Account to, long amount) throws InsufficientFundsException {
    // TODO
}`,
      run: 'sol',
      solCode: J`public class Main {
    static class InsufficientFundsException extends Exception {
        private final long missing;
        InsufficientFundsException(long missing) {
            super("Insufficient funds, missing " + missing);
            this.missing = missing;
        }
        long getMissing() { return missing; }
    }

    static class Account {
        private long balance;
        Account(long balance) { this.balance = balance; }
        long balance() { return balance; }
    }

    static void transfer(Account from, Account to, long amount) throws InsufficientFundsException {
        if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
        if (from.balance < amount) throw new InsufficientFundsException(amount - from.balance);
        from.balance -= amount;
        to.balance += amount;
    }

    public static void main(String[] args) {
        Account a = new Account(100), b = new Account(0);
        try {
            transfer(a, b, 30);
            transfer(a, b, 100);
        } catch (InsufficientFundsException e) {
            System.out.println(e.getMessage() + " (" + e.getMissing() + ")");
        }
        System.out.println(a.balance() + " " + b.balance());
    }
}`,
      out: `Insufficient funds, missing 30 (30)
70 30`,
      sol: 'Validás todo <b>antes</b> de modificar estado, así la operación es "todo o nada". En una app real con base de datos, eso lo garantiza la transacción (módulo JPA).'
    }
  ]
});
