using PatoLadrao.Api.Data;
using PatoLadrao.Api.Domain;

namespace PatoLadrao.Api.Features.Eventos;

// Vertical Slice: o endpoint, o contrato e o tratamento desta funcionalidade ficam juntos.
public static class RegistrarEvento
{
    public sealed record Request(string? Tipo, int DuracaoMs);

    public sealed record Response(Guid Id, string Tipo, int DuracaoMs, DateTimeOffset OcorridoEm);

    public static IEndpointRouteBuilder MapRegistrarEvento(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/eventos", Handle)
            .WithName("RegistrarEvento")
            .RequireRateLimiting("por-ip");
        return app;
    }

    private static async Task<IResult> Handle(
        Request request,
        PatoDbContext db,
        TimeProvider relogio,
        ILogger<Request> logger,
        CancellationToken ct)
    {
        // Validação de formato fica na borda HTTP...
        if (!Enum.TryParse<TipoEvento>(request.Tipo, ignoreCase: true, out var tipo) || !Enum.IsDefined(tipo))
        {
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["tipo"] = ["Use Roubo, Resgate ou Fuga."],
            });
        }

        EventoPato evento;
        try
        {
            // ...e a regra de negócio fica no domínio.
            evento = EventoPato.Registrar(tipo, request.DuracaoMs, relogio);
        }
        catch (DomainException ex)
        {
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["duracaoMs"] = [ex.Message] });
        }

        db.Eventos.Add(evento);
        await db.SaveChangesAsync(ct);

        // Log estruturado: os campos ficam pesquisáveis (não é só texto).
        logger.LogInformation("Evento {Tipo} registrado em {DuracaoMs} ms", evento.Tipo, evento.DuracaoMs);

        var resposta = new Response(evento.Id, evento.Tipo.ToString(), evento.DuracaoMs, evento.OcorridoEm);
        return Results.Created($"/api/eventos/{evento.Id}", resposta);
    }
}
