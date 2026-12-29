using PatoLadrao.Api.Domain;

namespace PatoLadrao.Api.Tests.Domain;

// Testes unitários do domínio: sem banco, sem HTTP e sem mock.
// É a vantagem de a regra morar na entidade.
public class EventoPatoTests
{
    private sealed class RelogioFixo(DateTimeOffset agora) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => agora;
    }

    private static readonly DateTimeOffset Agora = new(2026, 12, 11, 22, 0, 0, TimeSpan.Zero);

    [Fact]
    public void Registrar_com_dados_validos_preenche_o_evento()
    {
        var evento = EventoPato.Registrar(TipoEvento.Roubo, 2400, new RelogioFixo(Agora));

        Assert.NotEqual(Guid.Empty, evento.Id);
        Assert.Equal(TipoEvento.Roubo, evento.Tipo);
        Assert.Equal(2400, evento.DuracaoMs);
        Assert.Equal(Agora, evento.OcorridoEm);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(600_001)]
    public void Registrar_com_duracao_fora_do_limite_lanca_excecao(int duracaoMs)
    {
        var ex = Assert.Throws<DomainException>(
            () => EventoPato.Registrar(TipoEvento.Resgate, duracaoMs, new RelogioFixo(Agora)));

        Assert.Contains("duração", ex.Message);
    }

    [Fact]
    public void Registrar_com_tipo_desconhecido_lanca_excecao()
    {
        Assert.Throws<DomainException>(
            () => EventoPato.Registrar((TipoEvento)99, 100, new RelogioFixo(Agora)));
    }
}
