using Microsoft.EntityFrameworkCore;
using PatoLadrao.Api.Domain;

namespace PatoLadrao.Api.Data;

public sealed class PatoDbContext(DbContextOptions<PatoDbContext> options) : DbContext(options)
{
    public DbSet<EventoPato> Eventos => Set<EventoPato>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<EventoPato>(evento =>
        {
            evento.ToTable("Eventos");
            evento.HasKey(e => e.Id);
            evento.Property(e => e.Id).ValueGeneratedNever();
            evento.Property(e => e.Tipo).HasConversion<string>().HasMaxLength(20);
            evento.Property(e => e.OcorridoEm);
            evento.HasIndex(e => e.Tipo); // as estatísticas agrupam por tipo
        });
    }
}
