namespace PatoLadrao.Api.Domain;

public enum TipoEvento
{
    Roubo,   // o pato levou o cursor para fora da tela
    Resgate, // a pessoa sacudiu o mouse e se soltou
    Fuga,    // a pessoa fugiu do pato até ele desistir
}

public sealed class DomainException(string mensagem) : Exception(mensagem) { }

/// <summary>
/// Domínio rico: a entidade nasce válida e ninguém altera o estado dela por fora
/// (não há setters públicos). A regra fica aqui, e não no endpoint.
/// </summary>
public sealed class EventoPato
{
    public static readonly TimeSpan DuracaoMaxima = TimeSpan.FromMinutes(10);

    public Guid Id { get; private set; }
    public TipoEvento Tipo { get; private set; }
    public int DuracaoMs { get; private set; }
    public DateTimeOffset OcorridoEm { get; private set; }

    private EventoPato() { } // usado pelo EF Core

    public static EventoPato Registrar(TipoEvento tipo, int duracaoMs, TimeProvider relogio)
    {
        if (!Enum.IsDefined(tipo))
            throw new DomainException("Tipo de evento desconhecido.");

        if (duracaoMs < 0 || duracaoMs > DuracaoMaxima.TotalMilliseconds)
            throw new DomainException($"A duração deve estar entre 0 e {DuracaoMaxima.TotalMilliseconds} ms.");

        return new EventoPato
        {
            Id = Guid.CreateVersion7(), // ordenável por tempo: bom para índices
            Tipo = tipo,
            DuracaoMs = duracaoMs,
            OcorridoEm = relogio.GetUtcNow(),
        };
    }
}
