using Microsoft.EntityFrameworkCore;
using PatoLadrao.Api.Data;
using PatoLadrao.Api.Domain;

namespace PatoLadrao.Api.Features.Estatisticas;

public static class ObterEstatisticas
{
    public sealed record Response(int Roubos, int Resgates, int Fugas, int? RouboMaisRapidoMs);

    public static IEndpointRouteBuilder MapObterEstatisticas(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/estatisticas", Handle).WithName("ObterEstatisticas");
        return app;
    }

    private static async Task<IResult> Handle(PatoDbContext db, CancellationToken ct)
    {
        // Leitura: AsNoTracking + projeção. O banco faz a contagem; só os números voltam.
        var totais = await db.Eventos
            .AsNoTracking()
            .GroupBy(e => e.Tipo)
            .Select(g => new { Tipo = g.Key, Total = g.Count() })
            .ToDictionaryAsync(x => x.Tipo, x => x.Total, ct);

        var rouboMaisRapido = await db.Eventos
            .AsNoTracking()
            .Where(e => e.Tipo == TipoEvento.Roubo)
            .MinAsync(e => (int?)e.DuracaoMs, ct);

        return Results.Ok(new Response(
            totais.GetValueOrDefault(TipoEvento.Roubo),
            totais.GetValueOrDefault(TipoEvento.Resgate),
            totais.GetValueOrDefault(TipoEvento.Fuga),
            rouboMaisRapido));
    }
}
