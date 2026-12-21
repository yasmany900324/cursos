package vgateway;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

class GatewaySnippetsTest {
    @Test
    void contextStartsAndPicksTheRightGateways() {
        try (var ctx = new AnnotationConfigApplicationContext("vgateway")) {
            assertThat(ctx.getBean(CheckoutService.class).pay(100)).isEqualTo("mercadopago:100");
            assertThat(ctx.getBean(InternationalCheckoutService.class).pay(100)).isEqualTo("stripe:100");
        }
    }
}
