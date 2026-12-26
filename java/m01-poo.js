// Módulo 1: Programación orientada a objetos
window.COURSE = window.COURSE || { modules: [] };
COURSE.modules.push({
  id: 'poo',
  title: 'Programación orientada a objetos',
  short: 'POO',
  intro: 'En una entrevista te van a pedir los cuatro pilares, y casi todos los recitan de memoria. Acá vas a verlos en código real, para que sepas explicar por qué importan. Y después SOLID, que es cómo se usan bien en el día a día.',
  // Bloques en que se muestran las lecciones (los ids y el orden de lessons no cambian)
  groups: [
    { title: 'Los cuatro pilares', intro: 'La programación orientada a objetos se apoya en <b>cuatro pilares</b>: encapsulación, herencia, polimorfismo y abstracción. En la primera lección vemos la encapsulación. En la segunda, herencia y polimorfismo. En la tercera, la abstracción, con interfaces y clases abstractas. Y en la cuarta, los principios SOLID, que no son un pilar: son una guía para usar bien los cuatro.', lessons: ['encapsulacion', 'herencia', 'interfaces'] },
    { title: 'Principios SOLID', lessons: ['solid'] }
  ],
  lessons: [
    {
      id: 'encapsulacion',
      title: 'Encapsulación e invariantes',
      body: `
<p>Encapsular es <b>esconder el estado</b> de un objeto y exponer solo operaciones que mantengan sus reglas (invariantes). Un campo {{public}} deja que cualquier otra clase del programa le ponga un saldo negativo; un método {{withdraw()}} puede impedirlo.</p>
<p><b>Ojo:</b> encapsular no es seguridad contra gente de afuera, como un usuario o un atacante. Son reglas que el propio código y el compilador hacen cumplir, para protegerte de errores de otras clases, de otros programadores o de vos mismo más adelante. Los datos sensibles se protegen con autenticación, permisos y validaciones en el servidor, no con {{private}}.</p>
<ul>
<li>Campos {{private}}, y {{final}} cuando no cambian después del constructor.</li>
<li>Validar en el constructor y en cada método que cambia estado. Lanzar {{IllegalArgumentException}} si el argumento es inválido, {{IllegalStateException}} si el objeto no está en un estado que permita la operación.</li>
<li>No exponer colecciones internas mutables: devolvé una copia o una vista inmodificable ({{List.copyOf}}, {{Collections.unmodifiableList}}).</li>
<li>Los getters no son obligatorios: exponé comportamiento ({{account.withdraw(50)}}), no datos ({{account.setBalance(...)}}).</li>
</ul>
<p>Modificadores de acceso, de más abierto a más cerrado: {{public}} → {{protected}} (paquete + subclases) → <i>package-private</i> (sin modificador, solo el paquete) → {{private}}.</p>`,
      code: [
        {
          title: 'Cuenta bancaria que protege su saldo',
          run: true,
          code: J`public class Main {
    public static void main(String[] args) {
        BankAccount account = new BankAccount("UY-001", 100);
        account.deposit(50);
        try {
            account.withdraw(500);
        } catch (IllegalStateException e) {
            System.out.println("Error: " + e.getMessage());
        }
        System.out.println("Balance: " + account.getBalance());
    }
}

class BankAccount {
    private final String id;
    private long balance; // in cents or units, never double for money

    BankAccount(String id, long initialBalance) {
        if (id == null || id.isBlank()) throw new IllegalArgumentException("id is required");
        if (initialBalance < 0) throw new IllegalArgumentException("negative balance");
        this.id = id;
        this.balance = initialBalance;
    }

    void deposit(long amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
        balance += amount;
    }

    void withdraw(long amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
        if (amount > balance) throw new IllegalStateException("Insufficient funds");
        balance -= amount;
    }

    long getBalance() { return balance; }
}`,
          out: `Error: Insufficient funds
Balance: 150`
        }
      ],
      en: [
        ['The class enforces its invariants in the constructor.', 'La clase hace cumplir sus invariantes en el constructor.'],
        ['I keep the field private so callers can only change it through methods that validate the input.', 'Dejo el campo privado para que solo se pueda cambiar con métodos que validan la entrada.'],
        ['Returning the internal list would break encapsulation, so I return an unmodifiable copy.', 'Devolver la lista interna rompería la encapsulación, así que devuelvo una copia inmodificable.']
      ]
    },
    {
      id: 'herencia',
      title: 'Herencia y polimorfismo',
      body: `
<p><b>Herencia</b> ({{extends}}) modela una relación "es un". <b>Polimorfismo</b> significa que una variable de tipo {{Shape}} puede apuntar a un {{Circle}} o a un {{Square}}, y la JVM elige en <b>tiempo de ejecución</b> qué versión del método sobrescrito ejecutar (<i>dynamic dispatch</i>).</p>
<p>Dos conceptos que se confunden y aparecen mucho en entrevistas:</p>
<ul>
<li><b>Override</b> (sobrescritura): misma firma en la subclase. Se resuelve en ejecución según el tipo real del objeto. Usá siempre {{@Override}} para que el compilador te avise si te equivocaste de firma.</li>
<li><b>Overload</b> (sobrecarga): mismo nombre, distintos parámetros. Se resuelve en <b>compilación</b> según el tipo <i>declarado</i> de la variable.</li>
</ul>
<p>Otras reglas: los <b>campos</b> y los métodos {{static}} no son polimórficos (se ocultan, no se sobrescriben). Al sobrescribir no podés reducir la visibilidad ni lanzar excepciones checked más amplias. Un método {{final}} no se puede sobrescribir y una clase {{final}} no se puede extender. El constructor de la subclase llama primero a {{super(...)}}.</p>
<p><b>Composición antes que herencia:</b> si la relación es "tiene un" o solo querés reutilizar código, usá un campo del otro tipo. La herencia acopla fuerte: un cambio en la clase padre puede romper a todas las hijas.</p>`,
      code: [
        {
          title: 'Polimorfismo con una clase abstracta',
          run: true,
          code: J`import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Shape> shapes = List.of(new Rectangle(2, 3), new Square(4), new Triangle(2, 3));
        double total = 0;
        for (Shape s : shapes) {
            System.out.println(s.name() + " -> " + s.area());
            total += s.area();
        }
        System.out.println("Total: " + total);
    }
}

abstract class Shape {
    abstract double area();

    String name() { return getClass().getSimpleName(); }
}

class Rectangle extends Shape {
    private final double width, height;
    Rectangle(double width, double height) { this.width = width; this.height = height; }
    @Override double area() { return width * height; }
}

class Square extends Rectangle {
    Square(double side) { super(side, side); }
}

class Triangle extends Shape {
    private final double base, height;
    Triangle(double base, double height) { this.base = base; this.height = height; }
    @Override double area() { return base * height / 2; }
}`,
          out: `Rectangle -> 6.0
Square -> 16.0
Triangle -> 3.0
Total: 25.0`
        },
        {
          title: 'Overload se decide en compilación, override en ejecución',
          run: true,
          code: J`public class Main {
    static void describe(Animal a) { System.out.println("Animal: " + a.sound()); }
    static void describe(Dog d)    { System.out.println("Dog: " + d.sound()); }

    public static void main(String[] args) {
        Animal a = new Dog();
        Dog d = new Dog();
        describe(a); // declared type Animal -> describe(Animal), but sound() is Dog's
        describe(d);
    }
}

class Animal { String sound() { return "..."; } }
class Dog extends Animal { @Override String sound() { return "Woof"; } }`,
          out: `Animal: Woof
Dog: Woof`
        }
      ],
      en: [
        ['Overloading is resolved at compile time based on the declared type; overriding is resolved at runtime based on the actual object.', 'La sobrecarga se resuelve en compilación según el tipo declarado; la sobrescritura en ejecución según el objeto real.'],
        ['I would favor composition over inheritance here because the relationship is "has a", not "is a".', 'Acá preferiría composición en vez de herencia porque la relación es "tiene un", no "es un".']
      ]
    },
    {
      id: 'interfaces',
      title: 'Interfaces vs clases abstractas',
      body: `
<p>Desde Java 8 las interfaces pueden tener métodos {{default}} y {{static}}, y desde Java 9 métodos {{private}}. Aun así hay diferencias claras:</p>
<table class="stack"><thead><tr><th>Aspecto</th><th>Interfaz</th><th>Clase abstracta</th></tr></thead><tbody>
<tr><td>Herencia múltiple</td><td>Una clase implementa varias</td><td>Solo se extiende una</td></tr>
<tr><td>Estado</td><td>Solo constantes ({{public static final}})</td><td>Campos de instancia</td></tr>
<tr><td>Constructor</td><td>No tiene</td><td>Sí (lo llaman las subclases)</td></tr>
<tr><td>Uso típico</td><td>Un contrato o capacidad ({{Comparable}}, {{Runnable}})</td><td>Código y estado compartido entre clases muy parecidas</td></tr>
</tbody></table>
<p>Regla práctica: <b>empezá por una interfaz</b>. Si varias implementaciones repiten estado o lógica, agregá una clase abstracta que implemente la interfaz (por ejemplo {{AbstractList}} implementa {{List}}).</p>
<p>Si una clase implementa dos interfaces con el mismo método {{default}}, el compilador obliga a sobrescribirlo y elegir con {{InterfaceA.super.method()}}.</p>
<p>Una <b>interfaz funcional</b> tiene un solo método abstracto y se puede implementar con una lambda ({{@FunctionalInterface}}).</p>`,
      code: [
        {
          title: 'Contrato con método default',
          run: true,
          code: J`import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<PaymentMethod> methods = List.of(new CreditCard(), new BankTransfer());
        for (PaymentMethod m : methods) {
            System.out.println(m.getClass().getSimpleName() + ": fee=" + m.fee(1000) + " " + m.currency());
        }
    }
}

interface PaymentMethod {
    long fee(long amount);

    default String currency() { return "USD"; } // shared behavior, no state
}

class CreditCard implements PaymentMethod {
    @Override public long fee(long amount) { return amount * 3 / 100; }
}

class BankTransfer implements PaymentMethod {
    @Override public long fee(long amount) { return 10; }
    @Override public String currency() { return "UYU"; }
}`,
          out: `CreditCard: fee=30 USD
BankTransfer: fee=10 UYU`
        }
      ],
      en: [
        ['An interface defines a contract, while an abstract class shares state and implementation.', 'Una interfaz define un contrato; una clase abstracta comparte estado e implementación.'],
        ['A class can implement multiple interfaces but extend only one class.', 'Una clase puede implementar varias interfaces pero extender una sola clase.']
      ]
    },
    {
      id: 'solid',
      title: 'Principios SOLID',
      body: `
<ul>
<li><b>S — Single Responsibility:</b> una clase tiene un solo motivo para cambiar. Un {{ReportService}} que calcula, arma un PDF y guarda en la base tiene tres.</li>
<li><b>O — Open/Closed:</b> abierta a extensión, cerrada a modificación. En vez de un {{switch}} que crece con cada tipo de descuento, una interfaz {{DiscountPolicy}} con una clase por tipo (patrón <i>Strategy</i>).</li>
<li><b>L — Liskov Substitution:</b> una subclase tiene que poder usarse donde se espera la clase padre sin romper nada. El ejemplo clásico: {{Square extends Rectangle}} con {{setWidth}} que también cambia el alto rompe el código que asume que ancho y alto son independientes.</li>
<li><b>I — Interface Segregation:</b> mejor varias interfaces chicas que una enorme que obliga a implementar métodos que no se usan (y que terminan lanzando {{UnsupportedOperationException}}).</li>
<li><b>D — Dependency Inversion:</b> depender de abstracciones, no de implementaciones concretas. La dependencia entra por el constructor. Es exactamente lo que hace Spring con la inyección de dependencias.</li>
</ul>`,
      code: [
        {
          title: 'Open/Closed + Dependency Inversion con Strategy',
          run: true,
          code: J`public class Main {
    public static void main(String[] args) {
        OrderService regular = new OrderService(new NoDiscount());
        OrderService blackFriday = new OrderService(new PercentageDiscount(20));
        System.out.println(regular.total(1000));
        System.out.println(blackFriday.total(1000));
    }
}

interface DiscountPolicy {
    long apply(long amount);
}

class NoDiscount implements DiscountPolicy {
    public long apply(long amount) { return amount; }
}

class PercentageDiscount implements DiscountPolicy {
    private final int percent;
    PercentageDiscount(int percent) {
        if (percent < 0 || percent > 100) throw new IllegalArgumentException("percent out of range");
        this.percent = percent;
    }
    public long apply(long amount) { return amount - amount * percent / 100; }
}

class OrderService {
    private final DiscountPolicy discountPolicy; // depends on the abstraction

    OrderService(DiscountPolicy discountPolicy) { // injected through the constructor
        this.discountPolicy = discountPolicy;
    }

    long total(long amount) { return discountPolicy.apply(amount); }
}`,
          out: `1000
800`
        }
      ],
      en: [
        ['This class violates the single responsibility principle because it handles both business logic and persistence.', 'Esta clase viola el principio de responsabilidad única porque maneja lógica de negocio y persistencia.'],
        ['Injecting the policy through the constructor makes the service easy to test with a fake implementation.', 'Inyectar la política por el constructor hace que el servicio sea fácil de testear con una implementación falsa.']
      ]
    }
  ],
  quiz: [
    {
      q: '¿Qué imprime este código?',
      code: J`class Animal { String sound() { return "..."; } }
class Dog extends Animal { String sound() { return "Woof"; } }

static void describe(Animal a) { System.out.println("Animal: " + a.sound()); }
static void describe(Dog d)    { System.out.println("Dog: " + d.sound()); }

Animal a = new Dog();
describe(a);`,
      o: ['{{Dog: Woof}}', '{{Animal: Woof}}', '{{Animal: ...}}', 'No compila: la llamada es ambigua'],
      a: 1,
      e: 'La sobrecarga se elige en compilación con el tipo declarado ({{Animal}}), así que se llama a {{describe(Animal)}}. Dentro, {{sound()}} es un override y se resuelve en ejecución con el objeto real ({{Dog}}).'
    },
    {
      q: '¿Cuál de estas afirmaciones sobre interfaces y clases abstractas es correcta en Java 17+?',
      o: ['Una interfaz puede tener campos de instancia privados', 'Una clase abstracta puede tener constructor y campos de instancia; una interfaz no', 'Una clase puede extender dos clases abstractas', 'Los métodos default de una interfaz no se pueden sobrescribir'],
      a: 1,
      e: 'Las interfaces solo tienen constantes, no estado de instancia ni constructores. Una clase extiende una sola clase. Los métodos default sí se pueden sobrescribir.'
    },
    {
      q: 'Una clase {{InvoiceService}} calcula impuestos, genera el PDF de la factura y la guarda en la base de datos. ¿Qué principio viola más claramente?',
      o: ['Liskov Substitution', 'Single Responsibility', 'Interface Segregation', 'Ninguno, es una clase de servicio normal'],
      a: 1,
      e: 'Tiene tres motivos para cambiar (reglas fiscales, formato del PDF, persistencia). Lo correcto es separarlo en colaboradores con una responsabilidad cada uno.'
    },
    {
      q: '{{Square extends Rectangle}}, y en {{Square}} tanto {{setWidth}} como {{setHeight}} cambian los dos lados. Un método que recibe un {{Rectangle}}, hace {{setWidth(5)}} y {{setHeight(4)}} y espera área 20, obtiene 16. ¿Qué principio se rompe?',
      o: ['Open/Closed', 'Dependency Inversion', 'Liskov Substitution', 'Single Responsibility'],
      a: 2,
      e: 'La subclase no se puede usar en lugar de la clase padre sin cambiar el comportamiento esperado. Eso es una violación de Liskov.'
    },
    {
      q: 'La clase padre tiene {{public void save()}}. En la subclase escribís {{@Override void save()}} (sin modificador). ¿Qué pasa?',
      o: ['Compila y el método queda package-private', 'Error de compilación: no se puede reducir la visibilidad', 'Compila, pero el override se ignora', 'Error en ejecución'],
      a: 1,
      e: 'Al sobrescribir no podés reducir la visibilidad. Sí podés ampliarla (por ejemplo de protected a public).'
    },
    {
      q: '¿Qué significa {{final}} aplicado a una clase?',
      o: ['Que sus campos son constantes', 'Que no se puede instanciar', 'Que no se puede extender', 'Que sus métodos son estáticos'],
      a: 2,
      e: '{{final class}} impide la herencia ({{String}} es final). {{final}} en un campo impide reasignarlo y en un método impide sobrescribirlo.'
    },
    {
      q: '¿Desde dónde se puede acceder a un miembro {{protected}}?',
      o: ['Solo desde la misma clase', 'Desde el mismo paquete y desde subclases (aunque estén en otro paquete)', 'Solo desde subclases', 'Desde cualquier lugar'],
      a: 1,
      e: '{{protected}} = visibilidad de paquete + acceso desde subclases.'
    }
  ],
  ex: [
    {
      t: 'output',
      title: 'Campos que no son polimórficos',
      prompt: '¿Qué imprime este programa? Pensalo antes de ver la respuesta.',
      code: J`public class Main {
    public static void main(String[] args) {
        Parent p = new Child();
        System.out.println(p.name + " " + p.getName());
    }
}

class Parent {
    String name = "parent";
    String getName() { return name; }
}

class Child extends Parent {
    String name = "child";
    @Override String getName() { return name; }
}`,
      run: 'code',
      out: 'parent child',
      sol: 'Los <b>campos</b> se resuelven con el tipo declarado ({{Parent}}), así que {{p.name}} es "parent". El <b>método</b> se resuelve con el tipo real ({{Child}}) y devuelve el campo de Child. Por eso no conviene ocultar campos en subclases.'
    },
    {
      t: 'bug',
      title: 'La encapsulación se rompe por el getter',
      prompt: 'Cualquiera que llame a {{getPlayers()}} puede vaciar el equipo. Corregí la clase para que el equipo controle su lista.',
      code: J`import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Team team = new Team();
        team.addPlayer("Ana");
        team.addPlayer("Luis");
        team.getPlayers().clear(); // should not be possible
        System.out.println(team.size());
    }
}

class Team {
    private final List<String> players = new ArrayList<>();

    void addPlayer(String name) { players.add(name); }
    List<String> getPlayers() { return players; }
    int size() { return players.size(); }
}`,
      run: 'sol',
      solCode: J`import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Team team = new Team();
        team.addPlayer("Ana");
        team.addPlayer("Luis");
        try {
            team.getPlayers().clear();
        } catch (UnsupportedOperationException e) {
            System.out.println("Cannot modify from outside");
        }
        System.out.println(team.size());
    }
}

class Team {
    private final List<String> players = new ArrayList<>();

    void addPlayer(String name) {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("name is required");
        players.add(name);
    }

    List<String> getPlayers() { return List.copyOf(players); } // unmodifiable snapshot
    int size() { return players.size(); }
}`,
      out: `Cannot modify from outside
2`,
      sol: 'El getter devolvía la referencia a la lista interna. {{List.copyOf}} devuelve una copia inmodificable, así que {{clear()}} lanza {{UnsupportedOperationException}} y el equipo sigue con 2 jugadores. Otra opción es {{Collections.unmodifiableList(players)}}, que es una vista (refleja cambios posteriores).'
    },
    {
      t: 'complete',
      title: 'Agregar un descuento sin tocar el servicio',
      prompt: 'Con la interfaz {{DiscountPolicy}} de la lección SOLID, escribí {{FixedAmountDiscount}}: resta un monto fijo, pero el total nunca puede quedar negativo. {{new FixedAmountDiscount(300).apply(1000)}} debe dar 700 y {{apply(200)}} debe dar 0.',
      code: J`class FixedAmountDiscount implements DiscountPolicy {
    // TODO
}`,
      run: 'sol',
      solCode: J`public class Main {
    public static void main(String[] args) {
        DiscountPolicy policy = new FixedAmountDiscount(300);
        System.out.println(policy.apply(1000));
        System.out.println(policy.apply(200));
    }
}

interface DiscountPolicy {
    long apply(long amount);
}

class FixedAmountDiscount implements DiscountPolicy {
    private final long discount;

    FixedAmountDiscount(long discount) {
        if (discount < 0) throw new IllegalArgumentException("discount must be >= 0");
        this.discount = discount;
    }

    @Override
    public long apply(long amount) {
        return Math.max(0, amount - discount);
    }
}`,
      out: `700
0`,
      sol: 'Agregaste un comportamiento nuevo con una clase nueva, sin modificar {{OrderService}}: eso es Open/Closed. Fijate en la validación del constructor y en {{Math.max}} para el caso borde.'
    },
    {
      t: 'english',
      title: 'Explicalo en inglés',
      prompt: 'Grabate (o decilo en voz alta) explicando en inglés, en 30–45 segundos: <i>¿por qué en el ejemplo de descuentos usamos una interfaz inyectada por constructor en vez de un switch dentro de OrderService?</i>',
      sol: '<p class="en">"Instead of a switch statement that grows every time we add a new discount type, I defined a <b>DiscountPolicy</b> interface and one class per rule. The service depends on the interface, and the concrete policy is passed in through the constructor. This follows the open/closed principle, because I can add a new discount without modifying the service, and the dependency inversion principle. It also makes the service easy to unit test, since I can pass a simple fake policy."</p>'
    }
  ]
});
