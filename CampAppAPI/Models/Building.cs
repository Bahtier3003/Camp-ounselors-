using System.ComponentModel.DataAnnotations;

namespace CampAppAPI.Models;

public class Building
{
    [Key]
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
}