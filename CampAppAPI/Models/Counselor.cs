namespace CampAppAPI.Models;

public class Counselor
{
    public int Id { get; set; }
    public string FullName { get; set; }
    public string Phone { get; set; }
    public string Position { get; set; }  // <-- ДОБАВИТЬ ЕСЛИ НЕТ
    public int? SquadId { get; set; }
    public Squad Squad { get; set; }
}