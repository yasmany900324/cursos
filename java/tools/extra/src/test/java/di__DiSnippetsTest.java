package vdi;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

class DiSnippetsTest {
    @Test
    void primaryAndQualifierAreResolved() {
        try (var ctx = new AnnotationConfigApplicationContext()) {
            ctx.scan("vdi");
            // replace the clock with a fixed one at 23:00 UTC
            ctx.registerBean("clock", Clock.class, () -> Clock.fixed(Instant.parse("2026-12-21T23:00:00Z"), ZoneOffset.UTC));
            ctx.setAllowBeanDefinitionOverriding(true);
            ctx.refresh();
            assertThat(ctx.getBean(AlertService.class).alert("ana", "hi")).isEqualTo("SMS to ana: hi");
            assertThat(ctx.getBean(NotificationSender.class).send("ana", "hi")).isEqualTo("EMAIL to ana: hi");
        }
    }
}
