using System.Net;
using System.Net.Http.Json;
using PatoLadrao.Api.Features.Estatisticas;

namespace PatoLadrao.Api.Tests.Integracao;

public class EventosApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task Registrar_eventos_atualiza_as_estatisticas()
    {
        var antes = await _client.GetFromJsonAsync<ObterEstatisticas.Response>("/api/estatisticas");

        (await _client.PostAsJsonAsync("/api/eventos", new { tipo = "Roubo", duracaoMs = 1800 })).EnsureSuccessStatusCode();
        (await _client.PostAsJsonAsync("/api/eventos", new { tipo = "Roubo", duracaoMs = 900 })).EnsureSuccessStatusCode();
        (await _client.PostAsJsonAsync("/api/eventos", new { tipo = "resgate", duracaoMs = 1200 })).EnsureSuccessStatusCode();

        var depois = await _client.GetFromJsonAsync<ObterEstatisticas.Response>("/api/estatisticas");

        Assert.NotNull(antes);
        Assert.NotNull(depois);
        Assert.Equal(antes.Roubos + 2, depois.Roubos);
        Assert.Equal(antes.Resgates + 1, depois.Resgates);
        Assert.True(depois.RouboMaisRapidoMs <= 900);
    }

    [Fact]
    public async Task Registrar_evento_valido_retorna_201_com_location()
    {
        var resposta = await _client.PostAsJsonAsync("/api/eventos", new { tipo = "Fuga", duracaoMs = 7000 });

        Assert.Equal(HttpStatusCode.Created, resposta.StatusCode);
        Assert.NotNull(resposta.Headers.Location);
    }

    [Theory]
    [InlineData("Voo", 100)]
    [InlineData("Roubo", -5)]
    public async Task Registrar_evento_invalido_retorna_400(string tipo, int duracaoMs)
    {
        var resposta = await _client.PostAsJsonAsync("/api/eventos", new { tipo, duracaoMs });

        Assert.Equal(HttpStatusCode.BadRequest, resposta.StatusCode);
    }

    [Fact]
    public async Task Health_check_responde_saudavel()
    {
        var resposta = await _client.GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, resposta.StatusCode);
    }
}
