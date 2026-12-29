using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Testcontainers.MsSql;

namespace PatoLadrao.Api.Tests.Integracao;

/// <summary>
/// Sobe a API inteira em memória, apontando para um SQL Server de verdade num container Docker.
/// Nada do sistema é mockado: rota, validação, EF Core, migrações e banco rodam como em produção.
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly MsSqlContainer _sqlServer = new MsSqlBuilder()
        .WithImage("mcr.microsoft.com/mssql/server:2022-latest")
        .Build();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Default", _sqlServer.GetConnectionString());
    }

    public Task InitializeAsync() => _sqlServer.StartAsync();

    Task IAsyncLifetime.DisposeAsync() => _sqlServer.DisposeAsync().AsTask();
}
