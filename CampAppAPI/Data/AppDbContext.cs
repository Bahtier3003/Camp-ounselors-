using CampAppAPI.Models;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Reflection.Emit;

namespace CampAppAPI.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users { get; set; }
    public DbSet<Counselor> Counselors { get; set; }
    public DbSet<Squad> Squads { get; set; }
    public DbSet<Building> Buildings { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Building>().HasData(
            new Building { Id = 1, Name = "Солнечная" },
            new Building { Id = 2, Name = "Морская" },
            new Building { Id = 3, Name = "Жемчужная" },
            new Building { Id = 4, Name = "Звездная" },
            new Building { Id = 5, Name = "Изумрудная" }
        );
    }
}