package com.team.blog.support;

import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

/**
 * 통합 테스트 베이스: 실제 PostgreSQL + Redis(Testcontainers, H2 금지 — constitution VIII, R-35).
 *
 * <p>컨테이너는 static 싱글턴으로 한 번만 띄우고 모든 테스트 클래스가 재사용한다(같은 설정이면 Spring 컨텍스트도 재사용). 이미지 태그는
 * docker-compose.yml과 같게 둔다. 각 테스트 전에 {@code flyway_schema_history}·{@code shedlock}을 뺀 모든 테이블을 비우고
 * Redis를 FLUSHALL 하고(시간 초과면 몇 번 더 시도) 회로 차단기를 닫는다.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestSupportConfiguration.class)
public abstract class IntegrationTestBase {

    public static final String POSTGRES_IMAGE = "postgres:18-alpine";
    public static final String REDIS_IMAGE = "redis:7-alpine";

    @ServiceConnection
    static final PostgreSQLContainer POSTGRES =
            new PostgreSQLContainer(
                            DockerImageName.parse(POSTGRES_IMAGE)
                                    .asCompatibleSubstituteFor("postgres"))
                    .withDatabaseName("blog")
                    .withUsername("blog")
                    .withPassword("blog");

    /**
     * 시험용 Redis는 디스크에 쓰지 않는다. 기본 설정은 RDB 저장 시점이 있어 FLUSHALL이 RDB 파일을 동기로 쓰는데, 느린 CI 러너에서는 이것이 앱의 명령
     * 시간 제한(500ms)을 넘겨 각 시험 앞 초기화가 "Redis command timed out"으로 가끔 실패했다(2026-12-11 CI 기록 확인).
     */
    @ServiceConnection(name = "redis")
    @SuppressWarnings("resource")
    static final GenericContainer<?> REDIS =
            new GenericContainer<>(DockerImageName.parse(REDIS_IMAGE))
                    .withExposedPorts(6379)
                    .withCommand("redis-server", "--save", "", "--appendonly", "no");

    static {
        POSTGRES.start();
        REDIS.start();
    }

    private static final List<String> KEPT_TABLES = List.of("flyway_schema_history", "shedlock");

    @Autowired protected MockMvc mockMvc;

    @Autowired protected JdbcTemplate jdbc;

    @Autowired protected StringRedisTemplate redis;

    @Autowired protected CapturingMailSender mailSender;

    /** 002 Redis 회로 차단기. 앞선 테스트의 장애 재현이 회로를 열어 둔 채 다음 테스트로 넘어가지 않게 매번 닫는다. */
    @Autowired(required = false)
    private CircuitBreakerRegistry circuitBreakers;

    public static PostgreSQLContainer postgres() {
        return POSTGRES;
    }

    public static GenericContainer<?> redisContainer() {
        return REDIS;
    }

    /**
     * 011 공용 이벤트 실행기. 앞선 테스트가 남긴 커밋 뒤 비동기 작업(알림 저장 등)이 아직 행을 쓰는 중에 TRUNCATE하면 교착이 나므로, 비울 때까지 기다린 뒤
     * 지운다.
     */
    @Autowired(required = false)
    @Qualifier("eventExecutor")
    private ThreadPoolTaskExecutor eventExecutor;

    @BeforeEach
    void resetDatabaseAndRedis() {
        RedisOutage.ensureRunning();
        awaitEventExecutorIdle();
        List<String> tables =
                jdbc.queryForList(
                        "SELECT tablename FROM pg_tables WHERE schemaname = 'public'",
                        String.class);
        String targets =
                tables.stream()
                        .filter(t -> !KEPT_TABLES.contains(t))
                        .map(t -> "\"" + t + "\"")
                        .reduce((a, b) -> a + ", " + b)
                        .orElse(null);
        if (targets != null) {
            jdbc.execute("TRUNCATE TABLE " + targets + " RESTART IDENTITY CASCADE");
        }
        flushRedis();
        mailSender.clear();
        if (circuitBreakers != null) {
            circuitBreakers.getAllCircuitBreakers().forEach(CircuitBreaker::reset);
        }
    }

    /**
     * 시험 앞 초기화의 FLUSHALL. 시험 대상이 아니라 준비 단계라서, 러너가 잠깐 느려 명령 시간 제한(500ms)에 걸리면 몇 번 더 시도한다. 앞선 시험의 장애
     * 재현(docker pause) 직후 연결이 다시 붙는 동안의 시간 초과도 여기서 넘긴다.
     */
    private void flushRedis() {
        int attempts = 0;
        while (true) {
            try {
                redis.execute(
                        (org.springframework.data.redis.core.RedisCallback<Void>)
                                connection -> {
                                    connection.serverCommands().flushAll();
                                    return null;
                                });
                return;
            } catch (org.springframework.dao.QueryTimeoutException
                    | org.springframework.data.redis.RedisConnectionFailureException e) {
                if (++attempts >= 5) {
                    throw e;
                }
                try {
                    Thread.sleep(200L * attempts);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    throw e;
                }
            }
        }
    }

    private void awaitEventExecutorIdle() {
        if (eventExecutor == null) {
            return;
        }
        java.util.concurrent.ThreadPoolExecutor pool = eventExecutor.getThreadPoolExecutor();
        long deadline = System.nanoTime() + java.time.Duration.ofSeconds(10).toNanos();
        while (!(pool.getQueue().isEmpty() && pool.getActiveCount() == 0)
                && System.nanoTime() < deadline) {
            try {
                Thread.sleep(10);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return;
            }
        }
    }

    /** 이 테스트에서 쓸 회원 픽스처. */
    protected MemberFixtures members() {
        return new MemberFixtures(jdbc);
    }
}
