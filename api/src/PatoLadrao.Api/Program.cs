using System.Threading.RateLimiting;
using Microsoft.EntityFrameworkCore;
using PatoLadrao.Api.Data;
using PatoLadrao.Api.Features.Estatisticas;
using PatoLadrao.Api.Features.Eventos;

var builder = WebApplication.CreateBuilder(args);

// ---------- Serviços (injeção de dependência) ----------

// Scoped (padrão do AddDbContext): um DbContext por requisição, porque ele não é thread-safe.
// A connection string é lida na hora de criar o contexto, o que permite trocá-la nos testes.
builder.Services.AddDbContext<PatoDbContext>((sp, options) =>
{
    var connectionString = sp.GetRequiredService<IConfiguration>().GetConnectionString("Default")
        ?? throw new InvalidOperationException("Connection string 'Default' não configurada.");

    // O Azure SQL gratuito pausa quando fica sem uso; a primeira conexão pode falhar e precisar de nova tentativa.
    options.UseSqlServer(connectionString, sql => sql.EnableRetryOnFailure(maxRetryCount: 6));
});

// Singleton: o relógio do sistema. Nos testes, dá para trocar por um relógio fixo.
builder.Services.AddSingleton(TimeProvider.System);

builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();
builder.Services.AddHealthChecks().AddDbContextCheck<PatoDbContext>();

// CORS: só o front autorizado pode chamar a API pelo navegador.
var origens = builder.Configuration.GetSection("Cors:Origens").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
    options.AddDefaultPolicy(policy => policy.WithOrigins(origens).AllowAnyHeader().WithMethods("GET", "POST")));

// Rate limiting: evita que alguém encha o banco de eventos falsos (OWASP: design inseguro).
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("por-ip", contexto => RateLimitPartition.GetFixedWindowLimiter(
        contexto.Connection.RemoteIpAddress?.ToString() ?? "desconhecido",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 30, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();

// ---------- Pipeline de middlewares (a ordem importa) ----------

app.UseExceptionHandler(); // erros viram ProblemDetails, sem expor detalhes internos
app.UseStatusCodePages();
app.UseCors();
app.UseRateLimiter();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi(); // documento OpenAPI só em desenvolvimento
}

app.MapHealthChecks("/health");
app.MapRegistrarEvento();
app.MapObterEstatisticas();

// Aplica as migrações ao subir. Simples para estudo; em produção, o ideal é rodar no pipeline.
await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider.GetRequiredService<PatoDbContext>();
    await db.Database.MigrateAsync();
}

app.Run();

// Torna a classe Program visível para o WebApplicationFactory nos testes de integração.
public partial class Program { }
