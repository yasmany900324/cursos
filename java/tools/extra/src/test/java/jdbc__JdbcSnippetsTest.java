package vjdbc;

import static org.assertj.core.api.Assertions.assertThat;

import org.h2.jdbcx.JdbcDataSource;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

class JdbcSnippetsTest {
    @Test
    void daoAndTemplateWork() throws Exception {
        JdbcDataSource ds = new JdbcDataSource();
        ds.setURL("jdbc:h2:mem:course;DB_CLOSE_DELAY=-1");
        JdbcTemplate jdbc = new JdbcTemplate(ds);
        jdbc.execute("CREATE TABLE customers (id IDENTITY PRIMARY KEY, name VARCHAR(50), email VARCHAR(80), city VARCHAR(50))");
        CustomerJdbcRepository repo = new CustomerJdbcRepository(jdbc);
        assertThat(repo.insert("Ana", "ana@mail.com", "Montevideo")).isEqualTo(1);
        repo.insert("Leo", "leo@mail.com", "Salto");
        repo.insert("Bea", "bea@mail.com", "Montevideo");
        assertThat(repo.namesByCity("Montevideo")).containsExactly("Ana", "Bea");

        CustomerDao dao = new CustomerDao(ds);
        assertThat(dao.findNameByEmail("leo@mail.com")).contains("Leo");
        assertThat(dao.findNameByEmail("x' OR '1'='1")).isEmpty(); // injection attempt is just data
    }
}
